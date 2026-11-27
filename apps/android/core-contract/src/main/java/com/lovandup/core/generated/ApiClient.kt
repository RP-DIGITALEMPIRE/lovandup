// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff
package com.lovandup.core.generated

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.GZIPInputStream

class LovAndUpApiException(val statusCode: Int, message: String) : Exception(message)

class LovAndUpApiClient(private val baseUrl: String) {
    private val cleanBase = baseUrl.trimEnd('/')
    @Volatile
    var bearerToken: String? = null

    val json: Json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        encodeDefaults = true
    }

    fun streamUrl(spaceId: String): String? {
        val token = bearerToken ?: return null
        return "$cleanBase/api/v1/spaces/$spaceId/stream?token=$token"
    }

    private suspend inline fun <reified T> request(
        method: String,
        path: String,
        bodyJson: String? = null,
    ): T = withContext(Dispatchers.IO) {
        val conn = (URL("$cleanBase$path").openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 10_000
            readTimeout = 15_000
            setRequestProperty("Accept", "application/json")
            setRequestProperty("Accept-Encoding", "gzip")
            bearerToken?.let { setRequestProperty("Authorization", "Bearer $it") }
            if (bodyJson != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
                OutputStreamWriter(outputStream, Charsets.UTF_8).use { it.write(bodyJson) }
            }
        }
        try {
            val status = conn.responseCode
            val rawStream = if (status in 200..299) conn.inputStream else conn.errorStream
            val decodedStream = if (rawStream != null && conn.contentEncoding.equals("gzip", ignoreCase = true)) {
                GZIPInputStream(rawStream)
            } else {
                rawStream
            }
            val text = decodedStream?.let {
                BufferedReader(InputStreamReader(it, Charsets.UTF_8)).use { r -> r.readText() }
            } ?: "{}"
            if (status !in 200..299) {
                val errMsg = runCatching {
                    (json.parseToJsonElement(text) as? JsonObject)?.get("error")?.toString()?.trim('"')
                }.getOrNull() ?: "Erreur serveur ($status)"
                throw LovAndUpApiException(status, errMsg)
            }
            json.decodeFromString<T>(text)
        } finally {
            conn.disconnect()
        }
    }

    suspend fun login(email: String, password: String): AuthResponse {
        val body = buildJsonObject {
            put("email", JsonPrimitive(email))
            put("password", JsonPrimitive(password))
        }.toString()
        val res: AuthResponse = request("POST", "/api/v1/auth/login", body)
        bearerToken = res.token
        return res
    }

    suspend fun register(
        email: String,
        password: String,
        name: String,
        emoji: String = "compass",
        color: String = "#2A5648",
        loveLanguage: LoveLanguage = LoveLanguage.TEMPS,
        inviteCode: String? = null,
    ): AuthResponse {
        val body = buildJsonObject {
            put("email", JsonPrimitive(email))
            put("password", JsonPrimitive(password))
            put("name", JsonPrimitive(name))
            put("emoji", JsonPrimitive(emoji))
            put("color", JsonPrimitive(color))
            put("loveLanguage", JsonPrimitive(loveLanguage.name.lowercase()))
            put("kiffs", buildJsonArray {})
            if (!inviteCode.isNullOrBlank()) {
                put("inviteCode", JsonPrimitive(inviteCode.trim()))
            }
        }.toString()
        val res: AuthResponse = request("POST", "/api/v1/auth/register", body)
        bearerToken = res.token
        return res
    }

    suspend fun requestPasswordReset(email: String): PasswordResetRequestResponse {
        val body = buildJsonObject { put("email", JsonPrimitive(email)) }.toString()
        return request("POST", "/api/v1/auth/password-reset/request", body)
    }

    suspend fun confirmPasswordReset(email: String, code: String, newPassword: String): BasicOkResponse {
        val body = buildJsonObject {
            put("email", JsonPrimitive(email))
            put("code", JsonPrimitive(code))
            put("newPassword", JsonPrimitive(newPassword))
        }.toString()
        return request("POST", "/api/v1/auth/password-reset/confirm", body)
    }

    suspend fun fetchSnapshot(spaceId: String): SpaceSnapshot {
        return request("GET", "/api/v1/spaces/$spaceId/snapshot")
    }

    suspend fun upsertMood(spaceId: String, date: String, memberId: MemberId, checkin: MoodCheckin): MoodEntry {
        val body = buildJsonObject {
            put("date", JsonPrimitive(date))
            put("memberId", JsonPrimitive(memberId.wireValue()))
            put("checkin", json.parseToJsonElement(json.encodeToString(checkin)))
        }.toString()
        return request("PUT", "/api/v1/spaces/$spaceId/moods", body)
    }

    suspend fun updateTheme(spaceId: String, theme: ThemeId): BasicOkResponse {
        val body = buildJsonObject { put("theme", JsonPrimitive(theme.wireValue)) }.toString()
        return request("PUT", "/api/v1/spaces/$spaceId/theme", body)
    }

    suspend fun me(): MeResponse = request("GET", "/api/v1/auth/me")

    suspend fun checkInvite(code: String): InviteCheckResponse {
        val encoded = java.net.URLEncoder.encode(code.trim().uppercase(), "UTF-8")
        return request("GET", "/api/v1/spaces/invite/$encoded")
    }

    suspend fun updateMember(
        spaceId: String,
        memberId: MemberId,
        name: String? = null,
        bio: String? = null,
        emoji: String? = null,
        color: String? = null,
        loveLanguage: LoveLanguage? = null,
        kiffs: List<String>? = null,
    ): Member {
        val body = buildJsonObject {
            name?.let { put("name", JsonPrimitive(it)) }
            bio?.let { put("bio", JsonPrimitive(it)) }
            emoji?.let { put("emoji", JsonPrimitive(it)) }
            color?.let { put("color", JsonPrimitive(it)) }
            loveLanguage?.let { put("loveLanguage", JsonPrimitive(it.name.lowercase())) }
            kiffs?.let { list -> put("kiffs", buildJsonArray { list.forEach { add(JsonPrimitive(it)) } }) }
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/members/${memberId.wireValue()}", body)
    }

    suspend fun updateCoupleStatus(spaceId: String, coupleStatus: CoupleStatusState): SpaceRecord {
        val body = buildJsonObject {
            put("coupleStatus", json.parseToJsonElement(json.encodeToString(coupleStatus)))
        }.toString()
        return request("PUT", "/api/v1/spaces/$spaceId/couple-status", body)
    }

    // ── Moments (Storyline & Catégories personnalisées) ──────────────────────

    suspend fun createEvent(
        spaceId: String,
        title: String,
        date: String,
        category: String,
        description: String,
        image: String? = null,
        location: EventLocation? = null,
    ): StoryEvent {
        val body = buildJsonObject {
            put("title", JsonPrimitive(title))
            put("date", JsonPrimitive(date))
            put("category", JsonPrimitive(category))
            put("description", JsonPrimitive(description))
            image?.let { put("image", JsonPrimitive(it)) }
            location?.let { put("location", json.parseToJsonElement(json.encodeToString(it))) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/events", body)
    }

    suspend fun updateEvent(
        spaceId: String,
        eventId: String,
        title: String? = null,
        date: String? = null,
        category: String? = null,
        description: String? = null,
        image: String? = null,
        location: EventLocation? = null,
    ): StoryEvent {
        val body = buildJsonObject {
            title?.let { put("title", JsonPrimitive(it)) }
            date?.let { put("date", JsonPrimitive(it)) }
            category?.let { put("category", JsonPrimitive(it)) }
            description?.let { put("description", JsonPrimitive(it)) }
            image?.let { put("image", JsonPrimitive(it)) }
            location?.let { put("location", json.parseToJsonElement(json.encodeToString(it))) }
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/events/$eventId", body)
    }

    suspend fun deleteEvent(spaceId: String, eventId: String): BasicOkResponse {
        return request("DELETE", "/api/v1/spaces/$spaceId/events/$eventId")
    }

    suspend fun createCustomCategory(spaceId: String, name: String, color: String): CustomEventCategory {
        val body = buildJsonObject {
            put("name", JsonPrimitive(name))
            put("color", JsonPrimitive(color))
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/custom-categories", body)
    }

    // ── Douceur (Action ou Mot doux) ─────────────────────────────────────────

    suspend fun createChallenge(
        spaceId: String,
        type: String,
        prompt: String,
        toId: MemberId,
        points: Int,
    ): TruthDareChallenge {
        val body = buildJsonObject {
            put("type", JsonPrimitive(type))
            put("prompt", JsonPrimitive(prompt))
            put("toId", JsonPrimitive(toId.wireValue()))
            put("points", JsonPrimitive(points))
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/challenges", body)
    }

    suspend fun answerChallenge(
        spaceId: String,
        challengeId: String,
        responseText: String? = null,
        proofImage: String? = null,
    ): TruthDareChallenge {
        val body = buildJsonObject {
            responseText?.let { put("responseText", JsonPrimitive(it)) }
            proofImage?.let { put("proofImage", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/answer", body)
    }

    suspend fun validateChallenge(spaceId: String, challengeId: String, awardedPoints: Int): TruthDareChallenge {
        val body = buildJsonObject { put("awardedPoints", JsonPrimitive(awardedPoints)) }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/validate", body)
    }

    suspend fun requestChallengeComplement(spaceId: String, challengeId: String): TruthDareChallenge {
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/complement", "{}")
    }

    suspend fun refuseChallenge(spaceId: String, challengeId: String): TruthDareChallenge {
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/refuse", "{}")
    }

    suspend fun deleteChallenge(spaceId: String, challengeId: String): BasicOkResponse {
        return request("DELETE", "/api/v1/spaces/$spaceId/challenges/$challengeId")
    }

    // ── Offrir (Catalogue 1 500 coupons & Workflow partenaires) ──────────────

    suspend fun fetchCouponCatalog(
        category: CouponCategory? = null,
        hotLevel: Int? = null,
        search: String? = null,
        random: Boolean = false,
        limit: Int = 30,
        offset: Int = 0,
    ): CouponCatalogResponse {
        val params = mutableListOf<String>()
        category?.let { params.add("category=${it.name.lowercase()}") }
        hotLevel?.let { params.add("hotLevel=$it") }
        if (!search.isNullOrBlank()) {
            params.add("search=${java.net.URLEncoder.encode(search.trim(), "UTF-8")}")
        }
        if (random) params.add("random=1")
        params.add("limit=$limit")
        params.add("offset=$offset")
        return request("GET", "/api/v1/catalogs/coupons?${params.joinToString("&")}")
    }

    suspend fun offerCoupon(
        spaceId: String,
        templateId: String,
        toId: MemberId,
        proposedDate: String,
        note: String? = null,
    ): OfferedCoupon {
        val body = buildJsonObject {
            put("templateId", JsonPrimitive(templateId))
            put("toId", JsonPrimitive(toId.wireValue()))
            put("proposedDate", JsonPrimitive(proposedDate))
            note?.takeIf { it.isNotBlank() }?.let { put("note", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/coupons", body)
    }

    suspend fun respondCoupon(
        spaceId: String,
        couponId: String,
        action: String,
        newDate: String? = null,
    ): OfferedCoupon {
        val body = buildJsonObject {
            put("action", JsonPrimitive(action))
            newDate?.let { put("newDate", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/coupons/$couponId/respond", body)
    }

    suspend fun markCouponUsed(spaceId: String, couponId: String): OfferedCoupon {
        return request("POST", "/api/v1/spaces/$spaceId/coupons/$couponId/use", "{}")
    }

    suspend fun deleteCoupon(spaceId: String, couponId: String): BasicOkResponse {
        return request("DELETE", "/api/v1/spaces/$spaceId/coupons/$couponId")
    }

    // ── Coach (Tensions 5 statuts & Analyseur WhatsApp serveur) ──────────────

    suspend fun createDispute(
        spaceId: String,
        reason: String,
        tension: Int,
        description: String,
        location: String? = null,
    ): Dispute {
        val body = buildJsonObject {
            put("reason", JsonPrimitive(reason))
            put("tension", JsonPrimitive(tension))
            put("description", JsonPrimitive(description))
            location?.takeIf { it.isNotBlank() }?.let { put("location", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/disputes", body)
    }

    suspend fun addPartnerDisputeVision(spaceId: String, disputeId: String, vision: String): Dispute {
        val body = buildJsonObject {
            put("op", JsonPrimitive("partner_vision"))
            put("vision", JsonPrimitive(vision))
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun openDispute(spaceId: String, disputeId: String): Dispute {
        val body = buildJsonObject { put("op", JsonPrimitive("open")) }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun validateDisputeRepair(
        spaceId: String,
        disputeId: String,
        gestures: List<String>,
        note: String,
        understanding: String? = null,
    ): Dispute {
        val body = buildJsonObject {
            put("op", JsonPrimitive("validate_repair"))
            put("gestures", buildJsonArray { gestures.forEach { add(JsonPrimitive(it)) } })
            put("note", JsonPrimitive(note))
            understanding?.takeIf { it.isNotBlank() }?.let { put("understanding", JsonPrimitive(it)) }
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun abandonDispute(spaceId: String, disputeId: String): Dispute {
        val body = buildJsonObject { put("op", JsonPrimitive("abandon")) }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun analyzeChat(rawText: String): AdvisorAnalysis {
        val body = buildJsonObject { put("rawText", JsonPrimitive(rawText)) }.toString()
        return request("POST", "/api/v1/coach/analyze-chat", body)
    }
}
