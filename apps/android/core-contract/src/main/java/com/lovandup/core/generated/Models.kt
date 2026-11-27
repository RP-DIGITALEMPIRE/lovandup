// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff
package com.lovandup.core.generated

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class MemberId {
    @SerialName("alex") ALEX,
    @SerialName("sam") SAM,
    @SerialName("charlie") CHARLIE;

    fun wireValue(): String = name.lowercase()
}

@Serializable
enum class RelationMode {
    @SerialName("couple") COUPLE,
    @SerialName("trouple") TROUPLE,
}

@Serializable
enum class LoveLanguage(val label: String) {
    @SerialName("mots") MOTS("Mots valorisants"),
    @SerialName("temps") TEMPS("Moments de qualité"),
    @SerialName("cadeaux") CADEAUX("Petits présents"),
    @SerialName("services") SERVICES("Services rendus"),
    @SerialName("toucher") TOUCHER("Contact physique"),
}

@Serializable
enum class EmotionalColor(val label: String) {
    @SerialName("accable") ACCABLE("Accablé"),
    @SerialName("triste") TRISTE("Triste"),
    @SerialName("irritable") IRRITABLE("Irritable"),
    @SerialName("stresse") STRESSE("Stressé"),
    @SerialName("neutre") NEUTRE("Neutre"),
    @SerialName("serein") SEREIN("Serein"),
    @SerialName("reconnaissant") RECONNAISSANT("Reconnaissant"),
    @SerialName("joyeux") JOYEUX("Joyeux"),
    @SerialName("euphorique") EUPHORIQUE("Euphorique"),
}

@Serializable
enum class IntentionalNeed(val label: String) {
    @SerialName("reconfort") RECONFORT("Réconfort / Écoute"),
    @SerialName("tendresse") TENDRESSE("Tendresse / Contact"),
    @SerialName("legerete") LEGERETE("Légèreté / Fun"),
    @SerialName("calme") CALME("Calme / Espace"),
    @SerialName("savoure") SAVOURE("Rien, je savoure"),
}

@Serializable
data class Member(
    val id: MemberId,
    val name: String,
    val emoji: String,
    val color: String,
    val loveLanguage: LoveLanguage = LoveLanguage.TEMPS,
    val kiffs: List<String> = emptyList(),
    val email: String? = null,
    val birthDate: String? = null,
    val bio: String? = null,
    val joinedAt: String? = null,
)

@Serializable
data class MoodCheckin(
    val somatic: Int,
    val cognitive: Int,
    val emotional: EmotionalColor,
    val relational: Int,
    val need: IntentionalNeed,
)

@Serializable
data class MoodEntry(
    val date: String,
    val memberId: MemberId,
    val personal: Int,
    val relation: Int,
    val tag: String,
    val checkin: MoodCheckin? = null,
)

@Serializable
data class EventLocation(
    val place: String? = null,
    val city: String? = null,
    val country: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
)

@Serializable
data class StoryEvent(
    val id: String,
    val title: String,
    val date: String,
    val category: String,
    val description: String,
    val image: String? = null,
    val location: EventLocation? = null,
)

@Serializable
data class CustomEventCategory(
    val name: String,
    val color: String,
)

@Serializable
enum class TruthDareChallengeStatus {
    @SerialName("pending_answer") PENDING_ANSWER,
    @SerialName("pending_validation") PENDING_VALIDATION,
    @SerialName("validated") VALIDATED,
    @SerialName("refused") REFUSED,
}

@Serializable
data class TruthDareChallenge(
    val id: String,
    val type: String,
    val prompt: String,
    val fromId: MemberId,
    val toId: MemberId,
    val createdAt: String,
    val status: TruthDareChallengeStatus,
    val responseText: String? = null,
    val proofImage: String? = null,
    val answeredAt: String? = null,
    val validatedAt: String? = null,
    val points: Int,
    val awardedPoints: Int? = null,
)

@Serializable
enum class CouponCategory {
    @SerialName("mignon") MIGNON,
    @SerialName("sortie") SORTIE,
    @SerialName("coquin") COQUIN,
}

@Serializable
enum class OfferedCouponStatus {
    @SerialName("pending") PENDING,
    @SerialName("accepted") ACCEPTED,
    @SerialName("refused") REFUSED,
    @SerialName("used") USED,
}

@Serializable
data class OfferedCoupon(
    val id: String,
    val templateId: String,
    val category: CouponCategory,
    val hotLevel: Int? = null,
    val title: String,
    val description: String,
    val points: Int,
    val fromId: MemberId,
    val toId: MemberId,
    val proposedDate: String,
    val acceptedDate: String? = null,
    val dateChangedByPartner: Boolean? = null,
    val note: String? = null,
    val status: OfferedCouponStatus,
    val createdAt: String,
    val respondedAt: String? = null,
    val usedAt: String? = null,
)

@Serializable
enum class DisputeStatus {
    @SerialName("draft_1") DRAFT_1,
    @SerialName("draft_2") DRAFT_2,
    @SerialName("open") OPEN,
    @SerialName("resolved") RESOLVED,
    @SerialName("abandoned") ABANDONED;

    val isActive: Boolean
        get() = this == DRAFT_1 || this == DRAFT_2 || this == OPEN
}

@Serializable
data class CouponTemplate(
    val id: String,
    val category: CouponCategory,
    val hotLevel: Int? = null,
    val title: String,
    val description: String,
    val points: Int,
)

@Serializable
data class CouponCatalogResponse(
    val total: Int,
    val items: List<CouponTemplate> = emptyList(),
)

@Serializable
data class ReceivedRepairValidation(
    val gestures: List<String> = emptyList(),
    val note: String = "",
    val validatedAt: String = "",
)

@Serializable
data class Dispute(
    val id: String,
    val date: String,
    val location: String? = null,
    val reason: String,
    val tension: Int,
    val description: String,
    val createdBy: MemberId,
    val partnerVersions: Map<String, String> = emptyMap(),
    val repairsReceived: Map<String, ReceivedRepairValidation> = emptyMap(),
    val status: DisputeStatus,
    val understanding: String = "",
    val resolvedAt: String? = null,
    val abandonedAt: String? = null,
    val abandonedBy: MemberId? = null,
)

@Serializable
data class ParticipantShare(
    val name: String,
    val count: Int,
    val wordCount: Int,
    val percentage: Int,
)

@Serializable
data class FrictionTopic(
    val id: String,
    val topic: String,
    val iconKey: String,
    val frequency: Int,
    val description: String,
)

@Serializable
data class NuggetQuote(
    val sender: String,
    val quote: String,
    val tag: String,
)

@Serializable
data class ActionAdvice(
    val title: String,
    val detail: String,
    val priority: String = "medium",
)

@Serializable
data class AdvisorAnalysisMeta(
    val totalMessages: Int,
    val cleanedItems: Int,
    val startDate: String? = null,
    val endDate: String? = null,
    val engine: String = "local",
)

@Serializable
data class AdvisorAnalysis(
    val meta: AdvisorAnalysisMeta,
    val shares: List<ParticipantShare> = emptyList(),
    val tone: String,
    val toneScore: Int,
    val toneDescription: String,
    val frictions: List<FrictionTopic> = emptyList(),
    val nuggets: List<NuggetQuote> = emptyList(),
    val actions: List<ActionAdvice> = emptyList(),
)

@Serializable
data class InviteCheckResponse(
    val status: String,
    val spaceId: String? = null,
    val spaceName: String? = null,
    val remaining: Int? = null,
    val capacity: Int? = null,
)

@Serializable
data class MeResponse(
    val user: ApiUserSession,
    val snapshot: SpaceSnapshot,
)

@Serializable
data class ConfirmedCoupleStatus(
    val status: String,
    val customLabel: String? = null,
    val confirmedAt: String,
    val proposedBy: MemberId,
    val approvedBy: List<MemberId> = emptyList(),
)

@Serializable
data class PendingCoupleStatus(
    val status: String,
    val customLabel: String? = null,
    val proposedBy: MemberId,
    val proposedAt: String,
    val approvedBy: List<MemberId> = emptyList(),
)

@Serializable
data class CoupleStatusState(
    val confirmed: ConfirmedCoupleStatus? = null,
    val pending: PendingCoupleStatus? = null,
)

@Serializable
data class SpaceRecord(
    val id: String,
    val inviteCode: String,
    val mode: RelationMode,
    val startDate: String,
    val createdAt: String,
    val joinedMemberIds: List<MemberId>,
    val members: Map<String, Member>,
    val coupleStatus: CoupleStatusState? = null,
)

@Serializable
data class SpaceSnapshot(
    val space: SpaceRecord,
    val theme: String = "editorial",
    val moods: List<MoodEntry> = emptyList(),
    val events: List<StoryEvent> = emptyList(),
    val customEventCategories: List<CustomEventCategory> = emptyList(),
    val disputes: List<Dispute> = emptyList(),
    val truthDareChallenges: List<TruthDareChallenge> = emptyList(),
    val offeredCoupons: List<OfferedCoupon> = emptyList(),
    val updatedAt: String = "",
)

@Serializable
data class ApiUserSession(
    val id: String,
    val email: String,
    val spaceId: String,
    val memberId: MemberId,
    val name: String,
    val emoji: String,
)

@Serializable
data class AuthResponse(
    val token: String,
    val user: ApiUserSession,
    val snapshot: SpaceSnapshot,
)

@Serializable
data class PasswordResetRequestResponse(
    val ok: Boolean,
    val accountName: String,
    val devCode: String? = null,
)

@Serializable
data class BasicOkResponse(
    val ok: Boolean,
)

@Serializable
data class RealtimeSpaceEvent(
    val type: String,
    val spaceId: String,
    val reason: String? = null,
    val updatedAt: String = "",
)
