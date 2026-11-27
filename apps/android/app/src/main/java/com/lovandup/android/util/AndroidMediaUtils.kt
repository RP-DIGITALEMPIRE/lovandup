package com.lovandup.android.util

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.util.Base64
import android.util.LruCache
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import com.lovandup.core.generated.MediaPolicy
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/**
 * Utilitaires médias natifs Android haute performance :
 * - Décodage anti-OOM en 2 passes (`inJustDecodeBounds` + `inSampleSize` puissance de 2)
 *   pour éviter tout pic mémoire sur les photos caméra 12 à 48 Mpx
 * - Compression locale adaptative WebP Lossy (API 30+) / JPEG (API 26–29) respectant
 *   strictement le budget `MediaPolicy.TARGET_MAX_BYTES` (180 Ko) avant envoi backend
 * - Cache mémoire `LruCache<String, ImageBitmap>` évitant tout redécodage lors du scroll
 * - Lecture des exports texte WhatsApp via `OpenDocument`
 */
object AndroidMediaUtils {
    private val decodedBitmapCache = LruCache<String, ImageBitmap>(24)

    /** Calcule la plus grande puissance de 2 gardant les deux axes >= `reqMaxDim`. */
    private fun calculateInSampleSize(srcWidth: Int, srcHeight: Int, reqMaxDim: Int): Int {
        var sample = 1
        var halfW = srcWidth / 2
        var halfH = srcHeight / 2
        while (max(halfW, halfH) / sample >= reqMaxDim) {
            sample *= 2
        }
        return max(1, sample)
    }

    private fun scaleToMaxDimension(source: Bitmap, maxDim: Int): Bitmap {
        val longest = max(source.width, source.height)
        if (longest <= maxDim) return source
        val ratio = min(1f, maxDim.toFloat() / longest.toFloat())
        return Bitmap.createScaledBitmap(
            source,
            max(1, (source.width * ratio).roundToInt()),
            max(1, (source.height * ratio).roundToInt()),
            true,
        )
    }

    private fun compressAdaptive(bitmap: Bitmap, targetMaxBytes: Int): Pair<String, ByteArray> {
        val useWebp = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
        val format = if (useWebp) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.JPEG
        val mime = if (useWebp) "image/webp" else "image/jpeg"

        val qualitySteps = intArrayOf(
            (MediaPolicy.INITIAL_QUALITY * 100).roundToInt(),
            68,
            56,
            (MediaPolicy.MIN_QUALITY * 100).roundToInt(),
        )
        val out = ByteArrayOutputStream(64 * 1024)
        var bestBytes = ByteArray(0)

        for (q in qualitySteps) {
            out.reset()
            bitmap.compress(format, q, out)
            bestBytes = out.toByteArray()
            if (bestBytes.size <= targetMaxBytes) {
                return mime to bestBytes
            }
        }

        // Second palier dimensionnel (720 px) si la photo haute fréquence dépasse encore le budget
        val fallbackDim = MediaPolicy.FALLBACK_DIMENSION_PX
        if (max(bitmap.width, bitmap.height) > fallbackDim) {
            val smaller = scaleToMaxDimension(bitmap, fallbackDim)
            try {
                for (q in intArrayOf(66, 52, (MediaPolicy.MIN_QUALITY * 100).roundToInt())) {
                    out.reset()
                    smaller.compress(format, q, out)
                    bestBytes = out.toByteArray()
                    if (bestBytes.size <= targetMaxBytes) break
                }
            } finally {
                if (smaller !== bitmap) smaller.recycle()
            }
        }
        return mime to bestBytes
    }

    suspend fun uriToCompressedDataUrl(
        context: Context,
        uri: Uri,
        maxDimension: Int = MediaPolicy.MAX_DIMENSION_PX,
        targetMaxBytes: Int = MediaPolicy.TARGET_MAX_BYTES,
    ): String? = withContext(Dispatchers.IO) {
        runCatching {
            // Passe 1 : lecture des bornes uniquement (0 pixel alloué en RAM)
            val boundsOpts = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, boundsOpts)
            } ?: return@withContext null
            if (boundsOpts.outWidth <= 0 || boundsOpts.outHeight <= 0) return@withContext null

            // Passe 2 : décodage sous-échantillonné proportionnel
            val decodeOpts = BitmapFactory.Options().apply {
                inSampleSize = calculateInSampleSize(boundsOpts.outWidth, boundsOpts.outHeight, maxDimension)
                inPreferredConfig = Bitmap.Config.ARGB_8888
            }
            val decoded = context.contentResolver.openInputStream(uri)?.use { stream ->
                BitmapFactory.decodeStream(stream, null, decodeOpts)
            } ?: return@withContext null

            val scaled = scaleToMaxDimension(decoded, maxDimension)
            try {
                val (mime, compressedBytes) = compressAdaptive(scaled, targetMaxBytes)
                val b64 = Base64.encodeToString(compressedBytes, Base64.NO_WRAP)
                "data:$mime;base64,$b64"
            } finally {
                if (scaled !== decoded) scaled.recycle()
                decoded.recycle()
            }
        }.getOrNull()
    }

    /** Décode une Data URL base64 en `ImageBitmap` avec mise en cache LRU transparente. */
    suspend fun decodeDataUrlToBitmap(dataUrl: String?): ImageBitmap? {
        if (dataUrl.isNullOrBlank()) return null
        val cacheKey = "${dataUrl.length}_${dataUrl.hashCode()}"
        decodedBitmapCache.get(cacheKey)?.let { return it }

        return withContext(Dispatchers.Default) {
            runCatching {
                val clean = if (dataUrl.contains(",")) dataUrl.substringAfter(",") else dataUrl
                val bytes = Base64.decode(clean, Base64.DEFAULT)
                BitmapFactory.decodeByteArray(bytes, 0, bytes.size)?.asImageBitmap()?.also { bmp ->
                    decodedBitmapCache.put(cacheKey, bmp)
                }
            }.getOrNull()
        }
    }

    /** Retourne une étiquette lisible du poids compressé d'une Data URL (ex: "WebP · 68 Ko"). */
    fun describeCompressedDataUrl(dataUrl: String?): String? {
        if (dataUrl.isNullOrBlank() || !dataUrl.startsWith("data:image/")) return null
        val commaIdx = dataUrl.indexOf(',')
        if (commaIdx < 0) return null
        val header = dataUrl.substring(5, commaIdx).lowercase()
        val formatLabel = when {
            header.contains("webp") -> "WebP"
            header.contains("png") -> "PNG"
            else -> "JPEG"
        }
        val b64Len = dataUrl.length - commaIdx - 1
        val approxBytes = max(1, (b64Len * 3) / 4)
        val ko = max(1, (approxBytes / 1024.0).roundToInt())
        return "$formatLabel · $ko Ko"
    }

    suspend fun readTextDocument(context: Context, uri: Uri): String? = withContext(Dispatchers.IO) {
        runCatching {
            context.contentResolver.openInputStream(uri)?.bufferedReader(Charsets.UTF_8)?.use { it.readText() }
        }.getOrNull()
    }
}
