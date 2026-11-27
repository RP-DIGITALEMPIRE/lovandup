package com.lovandup.android

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.lovandup.android.data.SessionPreferences
import com.lovandup.android.util.DateFormatters
import com.lovandup.core.generated.AdvisorAnalysis
import com.lovandup.core.generated.ApiUserSession
import com.lovandup.core.generated.CanonicalNavigation
import com.lovandup.core.generated.ConfirmedCoupleStatus
import com.lovandup.core.generated.CoupleStatusState
import com.lovandup.core.generated.CouponCategory
import com.lovandup.core.generated.CouponTemplate
import com.lovandup.core.generated.EventLocation
import com.lovandup.core.generated.InviteCheckResponse
import com.lovandup.core.generated.LovAndUpApiClient
import com.lovandup.core.generated.LoveLanguage
import com.lovandup.core.generated.Member
import com.lovandup.core.generated.MoodCheckin
import com.lovandup.core.generated.PasswordResetRequestResponse
import com.lovandup.core.generated.PendingCoupleStatus
import com.lovandup.core.generated.SpaceSnapshot
import com.lovandup.core.generated.TabId
import com.lovandup.core.generated.ThemeId
import com.lovandup.core.realtime.LovAndUpSseClient
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

data class AndroidUiState(
    val apiBaseUrl: String = BuildConfig.API_BASE_URL,
    val isRestoringSession: Boolean = true,
    val isRealtimeConnected: Boolean = false,
    val isRefreshing: Boolean = false,
    val user: ApiUserSession? = null,
    val snapshot: SpaceSnapshot? = null,
    val selectedTab: TabId = CanonicalNavigation.defaultTab,
    val activeTheme: ThemeId = ThemeId.EDITORIAL,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val snackbarMessage: String? = null,
    // Offrir — état du catalogue & tirage
    val couponCatalogItems: List<CouponTemplate> = emptyList(),
    val couponCatalogTotal: Int = 0,
    val drawnCoupon: CouponTemplate? = null,
    val isLoadingCatalog: Boolean = false,
    // Coach — analyseur WhatsApp serveur
    val chatAnalysis: AdvisorAnalysis? = null,
    val isAnalyzingChat: Boolean = false,
) {
    val activeMember: Member?
        get() = user?.let { snapshot?.space?.members?.get(it.memberId.wireValue()) }

    val partnerMember: Member?
        get() {
            val myId = user?.memberId ?: return null
            val snap = snapshot ?: return null
            val partnerId = snap.space.joinedMemberIds.firstOrNull { it != myId } ?: return null
            return snap.space.members[partnerId.wireValue()]
        }
}

/**
 * ViewModel racine Android orchestrant :
 * - Persistance de session JWT (`SessionPreferences`) et reconnexion automatique
 * - Reconnexion résiliente au flux temps réel SSE (`LovAndUpSseClient`)
 * - Ensemble complet des opérations des 5 domaines lov&Up (Cockpit, Moments, Douceur, Offrir, Coach)
 */
class AppSessionViewModel(application: Application) : AndroidViewModel(application) {
    private val prefs = SessionPreferences(application)
    private var client = LovAndUpApiClient(prefs.loadApiBaseUrl())
    private var sseClient = LovAndUpSseClient(client.json)
    private var sseJob: Job? = null

    private val _uiState = MutableStateFlow(
        AndroidUiState(
            apiBaseUrl = prefs.loadApiBaseUrl(),
            activeTheme = prefs.loadTheme(),
        ),
    )
    val uiState: StateFlow<AndroidUiState> = _uiState.asStateFlow()

    init {
        restoreSession()
    }

    fun setApiBaseUrl(newUrl: String) {
        val clean = newUrl.trim().trimEnd('/')
        if (clean.isBlank()) return
        prefs.saveApiBaseUrl(clean)
        val oldToken = client.bearerToken
        client = LovAndUpApiClient(clean).apply { bearerToken = oldToken }
        sseClient = LovAndUpSseClient(client.json)
        _uiState.update { it.copy(apiBaseUrl = clean, snackbarMessage = "Serveur API mis à jour") }
        _uiState.value.snapshot?.space?.id?.let { startRealtimeSync(it) }
    }

    private fun restoreSession() {
        val savedToken = prefs.loadToken()
        if (savedToken.isNullOrBlank()) {
            _uiState.update { it.copy(isRestoringSession = false) }
            return
        }
        client.bearerToken = savedToken
        viewModelScope.launch {
            runCatching { client.me() }
                .onSuccess { res ->
                    val theme = ThemeId.fromWire(res.snapshot.theme)
                    prefs.saveTheme(theme)
                    _uiState.update {
                        it.copy(
                            isRestoringSession = false,
                            user = res.user,
                            snapshot = res.snapshot,
                            activeTheme = theme,
                        )
                    }
                    startRealtimeSync(res.snapshot.space.id)
                }
                .onFailure {
                    prefs.saveToken(null)
                    client.bearerToken = null
                    _uiState.update { it.copy(isRestoringSession = false) }
                }
        }
    }

    fun selectTab(tab: TabId) {
        _uiState.update { it.copy(selectedTab = tab) }
    }

    fun showSnackbar(message: String) {
        _uiState.update { it.copy(snackbarMessage = message) }
    }

    fun clearSnackbar() {
        _uiState.update { it.copy(snackbarMessage = null) }
    }

    fun clearError() {
        _uiState.update { it.copy(errorMessage = null) }
    }

    // ── Authentification & Invitation ────────────────────────────────────────

    fun login(email: String, password: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            runCatching { client.login(email.trim(), password) }
                .onSuccess { res ->
                    prefs.saveToken(res.token)
                    val theme = ThemeId.fromWire(res.snapshot.theme)
                    prefs.saveTheme(theme)
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            user = res.user,
                            snapshot = res.snapshot,
                            activeTheme = theme,
                        )
                    }
                    startRealtimeSync(res.snapshot.space.id)
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isLoading = false, errorMessage = err.message ?: "Connexion impossible") }
                }
        }
    }

    fun register(
        email: String,
        password: String,
        name: String,
        emoji: String = "compass",
        loveLanguage: LoveLanguage = LoveLanguage.TEMPS,
        inviteCode: String? = null,
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            runCatching {
                client.register(
                    email = email.trim(),
                    password = password,
                    name = name.trim(),
                    emoji = emoji,
                    loveLanguage = loveLanguage,
                    inviteCode = inviteCode?.takeIf { it.isNotBlank() },
                )
            }
                .onSuccess { res ->
                    prefs.saveToken(res.token)
                    val theme = ThemeId.fromWire(res.snapshot.theme)
                    prefs.saveTheme(theme)
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            user = res.user,
                            snapshot = res.snapshot,
                            activeTheme = theme,
                        )
                    }
                    startRealtimeSync(res.snapshot.space.id)
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isLoading = false, errorMessage = err.message ?: "Inscription impossible") }
                }
        }
    }

    suspend fun checkInviteCode(code: String): InviteCheckResponse = client.checkInvite(code)

    suspend fun requestPasswordReset(email: String): PasswordResetRequestResponse =
        client.requestPasswordReset(email.trim())

    suspend fun confirmPasswordReset(email: String, code: String, newPassword: String) {
        client.confirmPasswordReset(email.trim(), code.trim(), newPassword)
    }

    fun logout() {
        sseJob?.cancel()
        sseJob = null
        prefs.saveToken(null)
        client.bearerToken = null
        _uiState.value = AndroidUiState(
            apiBaseUrl = prefs.loadApiBaseUrl(),
            isRestoringSession = false,
            activeTheme = prefs.loadTheme(),
        )
    }

    // ── Profil, Thème & Statut du couple ─────────────────────────────────────

    fun selectTheme(theme: ThemeId) {
        prefs.saveTheme(theme)
        _uiState.update { it.copy(activeTheme = theme) }
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.updateTheme(spaceId, theme) }
        }
    }

    fun updateMemberProfile(
        name: String,
        bio: String,
        emoji: String,
        loveLanguage: LoveLanguage,
        kiffs: List<String>,
    ) {
        val current = _uiState.value
        val spaceId = current.snapshot?.space?.id ?: return
        val memberId = current.user?.memberId ?: return
        viewModelScope.launch {
            runCatching {
                client.updateMember(
                    spaceId = spaceId,
                    memberId = memberId,
                    name = name.trim(),
                    bio = bio.trim(),
                    emoji = emoji,
                    loveLanguage = loveLanguage,
                    kiffs = kiffs.map { it.trim() }.filter { it.isNotBlank() },
                )
            }.onSuccess {
                refreshSnapshot()
                showSnackbar("Profil mis à jour")
            }.onFailure { err ->
                showSnackbar(err.message ?: "Impossible de sauvegarder le profil")
            }
        }
    }

    fun proposeCoupleStatus(statusKey: String, customLabel: String? = null) {
        val current = _uiState.value
        val space = current.snapshot?.space ?: return
        val myId = current.user?.memberId ?: return
        val existing = space.coupleStatus
        val next = CoupleStatusState(
            confirmed = existing?.confirmed,
            pending = PendingCoupleStatus(
                status = statusKey,
                customLabel = customLabel?.takeIf { it.isNotBlank() },
                proposedBy = myId,
                proposedAt = DateFormatters.todayIso(),
                approvedBy = listOf(myId),
            ),
        )
        persistCoupleStatus(space.id, next, "Statut proposé à ton partenaire")
    }

    fun approvePendingCoupleStatus() {
        val current = _uiState.value
        val space = current.snapshot?.space ?: return
        val myId = current.user?.memberId ?: return
        val pending = space.coupleStatus?.pending ?: return
        val approved = (pending.approvedBy + myId).distinct()
        val allApproved = space.joinedMemberIds.all { it in approved }
        val next = if (allApproved) {
            CoupleStatusState(
                confirmed = ConfirmedCoupleStatus(
                    status = pending.status,
                    customLabel = pending.customLabel,
                    confirmedAt = DateFormatters.todayIso(),
                    proposedBy = pending.proposedBy,
                    approvedBy = approved,
                ),
                pending = null,
            )
        } else {
            CoupleStatusState(
                confirmed = space.coupleStatus?.confirmed,
                pending = pending.copy(approvedBy = approved),
            )
        }
        persistCoupleStatus(space.id, next, "Statut du couple confirmé")
    }

    fun cancelPendingCoupleStatus() {
        val current = _uiState.value
        val space = current.snapshot?.space ?: return
        val next = CoupleStatusState(confirmed = space.coupleStatus?.confirmed, pending = null)
        persistCoupleStatus(space.id, next, "Proposition annulée")
    }

    private fun persistCoupleStatus(spaceId: String, status: CoupleStatusState, successMsg: String) {
        viewModelScope.launch {
            runCatching { client.updateCoupleStatus(spaceId, status) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar(successMsg)
                }
                .onFailure { err -> showSnackbar(err.message ?: "Erreur statut couple") }
        }
    }

    // ── Cockpit (Météo 5 axes) ───────────────────────────────────────────────

    fun saveTodayMood(checkin: MoodCheckin) {
        val current = _uiState.value
        val user = current.user ?: return
        val spaceId = current.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.upsertMood(spaceId, DateFormatters.todayIso(), user.memberId, checkin) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Météo du jour enregistrée")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Erreur lors de l'enregistrement") }
        }
    }

    // ── Moments (Storyline & Catégories personnalisées) ──────────────────────

    fun createEvent(
        title: String,
        date: String,
        category: String,
        description: String,
        image: String? = null,
        location: EventLocation? = null,
    ) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.createEvent(spaceId, title.trim(), date, category, description.trim(), image, location) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Souvenir ajouté à votre Storyline")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Impossible d'ajouter le souvenir") }
        }
    }

    fun updateEvent(
        eventId: String,
        title: String,
        date: String,
        category: String,
        description: String,
        image: String? = null,
        location: EventLocation? = null,
    ) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.updateEvent(spaceId, eventId, title.trim(), date, category, description.trim(), image, location) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Souvenir mis à jour")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Modification impossible") }
        }
    }

    fun deleteEvent(eventId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.deleteEvent(spaceId, eventId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Souvenir supprimé")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Suppression impossible") }
        }
    }

    fun createCustomCategory(name: String, color: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.createCustomCategory(spaceId, name.trim(), color) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Catégorie « ${name.trim()} » créée")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Impossible de créer la catégorie") }
        }
    }

    // ── Douceur (Action ou Mot doux) ─────────────────────────────────────────

    fun createChallenge(type: String, prompt: String, points: Int) {
        val current = _uiState.value
        val spaceId = current.snapshot?.space?.id ?: return
        val toId = current.partnerMember?.id ?: return
        viewModelScope.launch {
            runCatching { client.createChallenge(spaceId, type, prompt.trim(), toId, points) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Demande Douceur envoyée")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Envoi impossible") }
        }
    }

    fun answerChallenge(challengeId: String, responseText: String?, proofImage: String?) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.answerChallenge(spaceId, challengeId, responseText, proofImage) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Réponse envoyée pour validation")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Envoi de la réponse impossible") }
        }
    }

    fun validateChallenge(challengeId: String, awardedPoints: Int) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.validateChallenge(spaceId, challengeId, awardedPoints) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Validé · +$awardedPoints pts attribués")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Validation impossible") }
        }
    }

    fun requestChallengeComplement(challengeId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.requestChallengeComplement(spaceId, challengeId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Complément demandé au partenaire")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Action impossible") }
        }
    }

    fun refuseChallenge(challengeId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.refuseChallenge(spaceId, challengeId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Réponse refusée (0 point)")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Refus impossible") }
        }
    }

    fun deleteChallenge(challengeId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.deleteChallenge(spaceId, challengeId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Demande supprimée")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Suppression impossible") }
        }
    }

    // ── Offrir (1 500 coupons & dates) ───────────────────────────────────────

    fun loadCouponCatalog(category: CouponCategory, hotLevel: Int? = null, search: String? = null) {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoadingCatalog = true) }
            runCatching {
                client.fetchCouponCatalog(
                    category = category,
                    hotLevel = if (category == CouponCategory.COQUIN) hotLevel else null,
                    search = search,
                    limit = 40,
                )
            }.onSuccess { res ->
                _uiState.update {
                    it.copy(
                        isLoadingCatalog = false,
                        couponCatalogItems = res.items,
                        couponCatalogTotal = res.total,
                    )
                }
            }.onFailure { err ->
                _uiState.update { it.copy(isLoadingCatalog = false) }
                showSnackbar(err.message ?: "Catalogue indisponible")
            }
        }
    }

    fun drawRandomCoupon(category: CouponCategory, hotLevel: Int? = null) {
        viewModelScope.launch {
            runCatching {
                client.fetchCouponCatalog(
                    category = category,
                    hotLevel = if (category == CouponCategory.COQUIN) hotLevel else null,
                    random = true,
                )
            }.onSuccess { res ->
                val drawn = res.items.firstOrNull()
                _uiState.update { it.copy(drawnCoupon = drawn) }
            }.onFailure { err -> showSnackbar(err.message ?: "Tirage impossible") }
        }
    }

    fun offerCoupon(templateId: String, proposedDate: String, note: String?) {
        val current = _uiState.value
        val spaceId = current.snapshot?.space?.id ?: return
        val toId = current.partnerMember?.id ?: return
        viewModelScope.launch {
            runCatching { client.offerCoupon(spaceId, templateId, toId, proposedDate, note) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Coupon offert pour le ${DateFormatters.formatShort(proposedDate)}")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Impossible d'offrir ce coupon") }
        }
    }

    fun respondCoupon(couponId: String, action: String, newDate: String? = null) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.respondCoupon(spaceId, couponId, action, newDate) }
                .onSuccess {
                    refreshSnapshot()
                    val msg = when (action) {
                        "accept" -> "Coupon accepté"
                        "accept_new_date" -> "Coupon accepté pour le ${DateFormatters.formatShort(newDate)}"
                        else -> "Coupon refusé"
                    }
                    showSnackbar(msg)
                }
                .onFailure { err -> showSnackbar(err.message ?: "Réponse impossible") }
        }
    }

    fun markCouponUsed(couponId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.markCouponUsed(spaceId, couponId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Coupon marqué comme utilisé")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Action impossible") }
        }
    }

    fun deleteCoupon(couponId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.deleteCoupon(spaceId, couponId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Coupon supprimé")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Suppression impossible") }
        }
    }

    // ── Coach (Tensions 5 statuts & Analyseur WhatsApp serveur) ──────────────

    fun createDispute(reason: String, tension: Int, description: String, location: String?) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.createDispute(spaceId, reason, tension, description.trim(), location) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Sujet posé · en attente de la vision partenaire")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Création impossible") }
        }
    }

    fun addPartnerDisputeVision(disputeId: String, vision: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.addPartnerDisputeVision(spaceId, disputeId, vision.trim()) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Ta vision a été enregistrée")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Enregistrement impossible") }
        }
    }

    fun openDispute(disputeId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.openDispute(spaceId, disputeId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Tension ouverte pour résolution")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Action impossible") }
        }
    }

    fun validateDisputeRepair(disputeId: String, gestures: List<String>, note: String, understanding: String?) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.validateDisputeRepair(spaceId, disputeId, gestures, note.trim(), understanding) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Réparation validée")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Validation impossible") }
        }
    }

    fun abandonDispute(disputeId: String) {
        val spaceId = _uiState.value.snapshot?.space?.id ?: return
        viewModelScope.launch {
            runCatching { client.abandonDispute(spaceId, disputeId) }
                .onSuccess {
                    refreshSnapshot()
                    showSnackbar("Sujet archivé comme abandonné")
                }
                .onFailure { err -> showSnackbar(err.message ?: "Action impossible") }
        }
    }

    fun analyzeWhatsAppChat(rawText: String) {
        if (rawText.isBlank()) {
            showSnackbar("Colle ou importe d'abord une conversation WhatsApp")
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(isAnalyzingChat = true) }
            runCatching { client.analyzeChat(rawText) }
                .onSuccess { analysis ->
                    _uiState.update { it.copy(isAnalyzingChat = false, chatAnalysis = analysis) }
                }
                .onFailure { err ->
                    _uiState.update { it.copy(isAnalyzingChat = false) }
                    showSnackbar(err.message ?: "Analyse impossible")
                }
        }
    }

    // ── Synchronisation Snapshot & Temps réel SSE résilient ──────────────────

    fun refreshSnapshot(showIndicator: Boolean = false) {
        val spaceId = _uiState.value.user?.spaceId ?: return
        viewModelScope.launch {
            if (showIndicator) _uiState.update { it.copy(isRefreshing = true) }
            runCatching { client.fetchSnapshot(spaceId) }
                .onSuccess { updated ->
                    val theme = ThemeId.fromWire(updated.theme)
                    prefs.saveTheme(theme)
                    _uiState.update {
                        it.copy(
                            isRefreshing = false,
                            snapshot = updated,
                            activeTheme = theme,
                        )
                    }
                }
                .onFailure {
                    _uiState.update { it.copy(isRefreshing = false) }
                }
        }
    }

    private fun startRealtimeSync(spaceId: String) {
        sseJob?.cancel()
        val url = client.streamUrl(spaceId) ?: return
        sseJob = viewModelScope.launch {
            var retryDelayMs = 2_000L
            while (isActive) {
                runCatching {
                    sseClient.observe(url).collect { event ->
                        retryDelayMs = 2_000L
                        if (!_uiState.value.isRealtimeConnected) {
                            _uiState.update { it.copy(isRealtimeConnected = true) }
                        }
                        if (event.type == "space.updated") {
                            refreshSnapshot()
                        }
                    }
                }
                _uiState.update { it.copy(isRealtimeConnected = false) }
                delay(retryDelayMs)
                retryDelayMs = (retryDelayMs * 2).coerceAtMost(20_000L)
            }
        }
    }
}
