package com.lovandup.core.realtime

import com.lovandup.core.generated.RealtimeSpaceEvent
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.isActive
import kotlinx.serialization.json.Json
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL

/**
 * Client temps réel SSE natif Kotlin (Coroutines Flow) synchronisant l'app Android
 * avec les actions effectuées depuis iOS et l'application Web.
 */
class LovAndUpSseClient(
    private val json: Json = Json { ignoreUnknownKeys = true; isLenient = true },
) {
    fun observe(streamUrl: String): Flow<RealtimeSpaceEvent> = flow {
        val conn = (URL(streamUrl).openConnection() as HttpURLConnection).apply {
            requestMethod = "GET"
            setRequestProperty("Accept", "text/event-stream")
            connectTimeout = 10_000
            readTimeout = 0
        }
        try {
            BufferedReader(InputStreamReader(conn.inputStream, Charsets.UTF_8)).use { reader ->
                while (currentCoroutineContext().isActive) {
                    val line = reader.readLine() ?: break
                    if (line.startsWith("data: ")) {
                        val payload = line.removePrefix("data: ").trim()
                        runCatching { json.decodeFromString<RealtimeSpaceEvent>(payload) }
                            .getOrNull()
                            ?.let { emit(it) }
                    }
                }
            }
        } finally {
            conn.disconnect()
        }
    }.flowOn(Dispatchers.IO)
}
