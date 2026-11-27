package com.lovandup.android.ui.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Bedtime
import androidx.compose.material.icons.rounded.Diamond
import androidx.compose.material.icons.rounded.Eco
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.FilterVintage
import androidx.compose.material.icons.rounded.FlutterDash
import androidx.compose.material.icons.rounded.Landscape
import androidx.compose.material.icons.rounded.LensBlur
import androidx.compose.material.icons.rounded.Water
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.lovandup.android.util.AndroidMediaUtils
import com.lovandup.android.util.DateFormatters

/** Identifiants d'avatars flat-design canoniques (strictement alignés sur @lovandup/core). */
val AVATAR_OPTIONS: List<Pair<String, String>> = listOf(
    "leaf" to "Feuille",
    "sun" to "Soleil",
    "moon" to "Lune",
    "bloom" to "Fleur",
    "wave" to "Vague",
    "compass" to "Boussole",
    "feather" to "Plume",
    "heart" to "Cœur",
    "mountain" to "Montagne",
    "bird" to "Oiseau",
    "gem" to "Gemme",
    "orb" to "Astre",
)

/** Statuts officiels du couple (alignés sur packages/core/src/data/coupleStatus.ts). */
val COUPLE_STATUS_OPTIONS: List<Pair<String, String>> = listOf(
    "rencontre" to "On se découvre",
    "en_couple" to "En couple",
    "sous_le_meme_toit" to "Sous le même toit",
    "fiances" to "Fiancés",
    "pacses" to "Pacsés",
    "maries" to "Mariés",
    "parents" to "Parents",
    "distance" to "À distance",
    "libre" to "Relation libre",
)

/** Catégories natives de souvenirs (alignées sur packages/core/src/data/storyCategories.ts). */
val NATIVE_EVENT_CATEGORIES: List<Pair<String, Long>> = listOf(
    "Première fois" to 0xFFD97A54L,
    "Anniversaire" to 0xFFC85D82L,
    "Voyage" to 0xFF4E6E8EL,
    "Étape clé" to 0xFF2C4A3EL,
    "Petit bonheur" to 0xFF5B8A72L,
)

val CUSTOM_CATEGORY_COLORS: List<String> = listOf(
    "#2A5648", "#DA805A", "#4E6E8E", "#7C6FD6", "#C85D82", "#C88A4B", "#269688", "#64748B",
)

val DISPUTE_REASONS: List<Pair<String, String>> = listOf(
    "Communication" to "Malentendu, ton, écoute",
    "Décision" to "Choix commun, priorité",
    "Quotidien" to "Organisation, tâches, rythme",
    "Jalousie" to "Confiance, insécurité",
    "Argent" to "Budget, dépenses, projets",
    "Fatigue" to "Charge mentale, stress",
    "Autre" to "Autre sujet à poser",
)

val DISPUTE_LOCATIONS: List<String> = listOf(
    "À la maison",
    "En voiture",
    "Au restaurant",
    "Par message / tél.",
    "Chez des proches",
    "En voyage",
)

val REPAIR_GESTURES: List<String> = listOf(
    "Un câlin",
    "Une excuse sincère",
    "Une reconnaissance",
    "Une écoute attentive",
    "Un geste d'attention",
    "Un compromis concret",
)

fun avatarIcon(id: String?): ImageVector = when (id) {
    "leaf" -> Icons.Rounded.Eco
    "sun" -> Icons.Rounded.WbSunny
    "moon" -> Icons.Rounded.Bedtime
    "bloom" -> Icons.Rounded.FilterVintage
    "wave" -> Icons.Rounded.Water
    "compass" -> Icons.Rounded.Explore
    "feather" -> Icons.Rounded.AutoAwesome
    "heart" -> Icons.Rounded.Favorite
    "mountain" -> Icons.Rounded.Landscape
    "bird" -> Icons.Rounded.FlutterDash
    "gem" -> Icons.Rounded.Diamond
    else -> Icons.Rounded.LensBlur
}

fun parseHexColor(hex: String?, fallback: Color = Color(0xFF2A5648)): Color {
    if (hex.isNullOrBlank()) return fallback
    return runCatching {
        val clean = hex.removePrefix("#")
        val value = clean.toLong(16)
        if (clean.length == 6) Color(0xFF000000L or value) else Color(value)
    }.getOrDefault(fallback)
}

fun coupleStatusLabel(key: String?, customLabel: String? = null): String {
    if (!customLabel.isNullOrBlank()) return customLabel
    return COUPLE_STATUS_OPTIONS.firstOrNull { it.first == key }?.second ?: "En couple"
}

@Composable
fun MemberAvatarBadge(
    avatarId: String?,
    colorHex: String?,
    size: Dp = 40.dp,
    modifier: Modifier = Modifier,
) {
    val tint = parseHexColor(colorHex, MaterialTheme.colorScheme.primary)
    Box(
        modifier = modifier
            .size(size)
            .clip(CircleShape)
            .background(tint.copy(alpha = 0.16f)),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = avatarIcon(avatarId),
            contentDescription = null,
            tint = tint,
            modifier = Modifier.size(size * 0.54f),
        )
    }
}

@Composable
fun StatusPill(
    label: String,
    containerColor: Color,
    contentColor: Color,
    modifier: Modifier = Modifier,
) {
    Surface(
        color = containerColor,
        contentColor = contentColor,
        shape = RoundedCornerShape(999.dp),
        modifier = modifier,
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

@Composable
fun EmptyStateCard(
    icon: ImageVector,
    title: String,
    subtitle: String,
    action: (@Composable () -> Unit)? = null,
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = MaterialTheme.shapes.large,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(48.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            }
            Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center)
            Text(
                subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
            if (action != null) {
                Spacer(Modifier.height(4.dp))
                action()
            }
        }
    }
}

@Composable
fun Base64PhotoImage(
    dataUrl: String?,
    contentDescription: String?,
    modifier: Modifier = Modifier,
) {
    var bitmap by remember(dataUrl) { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(dataUrl) {
        bitmap = AndroidMediaUtils.decodeDataUrlToBitmap(dataUrl)
    }
    bitmap?.let { img ->
        Image(
            bitmap = img,
            contentDescription = contentDescription,
            contentScale = ContentScale.Crop,
            modifier = modifier.clip(RoundedCornerShape(16.dp)),
        )
    }
}

/** Sélecteur de date natif Material 3 renvoyant une date ISO `YYYY-MM-DD`. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LovAndUpDatePickerDialog(
    initialIsoDate: String,
    onConfirm: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    val pickerState = rememberDatePickerState(
        initialSelectedDateMillis = DateFormatters.isoToUtcMillis(initialIsoDate) ?: System.currentTimeMillis(),
    )
    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(
                onClick = {
                    val millis = pickerState.selectedDateMillis
                    if (millis != null) {
                        onConfirm(DateFormatters.utcMillisToIso(millis))
                    } else {
                        onDismiss()
                    }
                },
            ) {
                Text("Valider")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Annuler")
            }
        },
    ) {
        DatePicker(state = pickerState)
    }
}

@Composable
fun SectionEyebrow(
    eyebrow: String,
    title: String,
    trailing: (@Composable () -> Unit)? = null,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.Bottom,
    ) {
        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(
                text = eyebrow.uppercase(),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.SemiBold,
            )
            Text(
                text = title,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.SemiBold,
            )
        }
        trailing?.invoke()
    }
}
