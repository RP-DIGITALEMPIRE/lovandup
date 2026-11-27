import SwiftUI
import LovAndUpCore
#if canImport(UIKit)
import UIKit
#endif

/// ViewModel racine iOS (`@Observable`, `@MainActor`) orchestrant :
/// - Restauration automatique de session JWT via Keychain (`me()`)
/// - Reconnexion résiliente au flux SSE temps réel (`LovAndUpSSEClient`)
/// - Ensemble complet des opérations des 5 domaines lov&Up en parité stricte avec Web et Android
@MainActor
@Observable
final class AppSessionViewModel {
    private var client: LovAndUpAPIClient
    private let sseClient = LovAndUpSSEClient()
    private let tokenStore: SessionTokenStore
    private var sseTask: Task<Void, Never>?
    private var toastTask: Task<Void, Never>?

    var apiBaseURLString: String
    var isRestoringSession = true
    var isRealtimeConnected = false
    var user: ApiUserSession?
    var snapshot: SpaceSnapshot?
    var selectedTab: TabId = CanonicalNavigation.defaultTab
    var activeTheme: ThemeId
    var isLoading = false
    var errorMessage: String?
    var toastMessage: String?

    // Offrir — état catalogue & tirage
    var couponCatalogItems: [CouponTemplate] = []
    var couponCatalogTotal = 0
    var drawnCoupon: CouponTemplate?
    var isLoadingCatalog = false

    // Coach — analyseur WhatsApp serveur
    var chatAnalysis: AdvisorAnalysis?
    var isAnalyzingChat = false

    var tokens: ThemeTokens {
        LovAndUpThemeRegistry.tokens(for: activeTheme)
    }

    init(tokenStore: SessionTokenStore = KeychainSessionStore()) {
        self.tokenStore = tokenStore
        let defaultURL = ProcessInfo.processInfo.environment["LOVANDUP_API_URL"] ?? "http://127.0.0.1:4000"
        let resolvedURL = tokenStore.loadApiBaseURL() ?? defaultURL
        self.apiBaseURLString = resolvedURL
        self.activeTheme = tokenStore.loadTheme()
        self.client = LovAndUpAPIClient(baseURL: URL(string: resolvedURL) ?? URL(string: "http://127.0.0.1:4000")!)
        Task { await restoreSession() }
    }

    var activeMember: Member? {
        guard let user, let snapshot else { return nil }
        return snapshot.space.members[user.memberId.rawValue]
    }

    var partnerMember: Member? {
        guard let user, let snapshot else { return nil }
        return snapshot.space.joinedMemberIds
            .filter { $0 != user.memberId }
            .compactMap { snapshot.space.members[$0.rawValue] }
            .first
    }

    func updateApiBaseURL(_ raw: String) async {
        let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: trimmed) else {
            errorMessage = "URL serveur invalide."
            return
        }
        apiBaseURLString = trimmed
        tokenStore.saveApiBaseURL(trimmed)
        let currentToken = await client.currentToken()
        let nextClient = LovAndUpAPIClient(baseURL: url)
        await nextClient.setToken(currentToken)
        self.client = nextClient
        showToast("Serveur API mis à jour")
        if let spaceId = snapshot?.space.id {
            startRealtimeSync(spaceId: spaceId)
        }
    }

    func restoreSession() async {
        guard let savedToken = tokenStore.loadToken(), !savedToken.isEmpty else {
            isRestoringSession = false
            return
        }
        await client.setToken(savedToken)
        do {
            let res = try await client.me()
            applySession(user: res.user, snapshot: res.snapshot)
        } catch {
            tokenStore.clear()
            await client.setToken(nil)
        }
        isRestoringSession = false
    }

    func showToast(_ message: String) {
        toastTask?.cancel()
        withAnimation(.spring(response: 0.32, dampingFraction: 0.78)) {
            toastMessage = message
        }
        toastTask = Task {
            try? await Task.sleep(for: .seconds(2.6))
            if !Task.isCancelled {
                withAnimation(.easeOut(duration: 0.22)) {
                    toastMessage = nil
                }
            }
        }
    }

    // MARK: - Auth & Invitation

    func login(email: String, password: String) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        do {
            let res = try await client.login(email: email.trimmingCharacters(in: .whitespacesAndNewlines), password: password)
            tokenStore.save(token: res.token)
            applySession(user: res.user, snapshot: res.snapshot)
            triggerHaptic(.medium)
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func register(
        email: String,
        password: String,
        name: String,
        emoji: String = "compass",
        loveLanguage: LoveLanguage = .temps,
        inviteCode: String? = nil
    ) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        do {
            let res = try await client.register(
                email: email.trimmingCharacters(in: .whitespacesAndNewlines),
                password: password,
                name: name.trimmingCharacters(in: .whitespacesAndNewlines),
                emoji: emoji,
                loveLanguage: loveLanguage,
                inviteCode: inviteCode
            )
            tokenStore.save(token: res.token)
            applySession(user: res.user, snapshot: res.snapshot)
            triggerHaptic(.medium)
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func checkInvite(code: String) async throws -> InviteCheckResponse {
        try await client.checkInvite(code: code)
    }

    func requestPasswordReset(email: String) async throws -> PasswordResetRequestResponse {
        try await client.requestPasswordReset(email: email.trimmingCharacters(in: .whitespacesAndNewlines))
    }

    func confirmPasswordReset(email: String, code: String, newPassword: String) async throws {
        _ = try await client.confirmPasswordReset(
            email: email.trimmingCharacters(in: .whitespacesAndNewlines),
            code: code.trimmingCharacters(in: .whitespacesAndNewlines),
            newPassword: newPassword
        )
    }

    func logout() {
        sseTask?.cancel()
        sseTask = nil
        isRealtimeConnected = false
        tokenStore.clear()
        Task { await client.setToken(nil) }
        user = nil
        snapshot = nil
        chatAnalysis = nil
        selectedTab = CanonicalNavigation.defaultTab
    }

    // MARK: - Profil, Thème & Statut couple

    func selectTheme(_ theme: ThemeId) async {
        activeTheme = theme
        tokenStore.saveTheme(theme)
        triggerHaptic(.light)
        guard let spaceId = snapshot?.space.id else { return }
        _ = try? await client.updateTheme(spaceId: spaceId, theme: theme)
    }

    func updateMemberProfile(name: String, bio: String, emoji: String, loveLanguage: LoveLanguage, kiffs: [String]) async {
        guard let spaceId = snapshot?.space.id, let memberId = user?.memberId else { return }
        do {
            _ = try await client.updateMember(
                spaceId: spaceId,
                memberId: memberId,
                name: name.trimmingCharacters(in: .whitespacesAndNewlines),
                bio: bio.trimmingCharacters(in: .whitespacesAndNewlines),
                emoji: emoji,
                loveLanguage: loveLanguage,
                kiffs: kiffs
            )
            await refreshSnapshot()
            showToast("Profil mis à jour")
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func proposeCoupleStatus(statusKey: String, customLabel: String?) async {
        guard let space = snapshot?.space, let myId = user?.memberId else { return }
        let next = CoupleStatusState(
            confirmed: space.coupleStatus?.confirmed,
            pending: PendingCoupleStatus(
                status: statusKey,
                customLabel: customLabel?.isEmpty == true ? nil : customLabel,
                proposedBy: myId,
                proposedAt: IOSDateHelper.todayISO(),
                approvedBy: [myId]
            )
        )
        await persistCoupleStatus(spaceId: space.id, status: next, message: "Statut proposé à ton partenaire")
    }

    func approvePendingCoupleStatus() async {
        guard let space = snapshot?.space, let myId = user?.memberId, let pending = space.coupleStatus?.pending else { return }
        var approved = pending.approvedBy
        if !approved.contains(myId) { approved.append(myId) }
        let allApproved = space.joinedMemberIds.allSatisfy { approved.contains($0) }
        let next: CoupleStatusState
        if allApproved {
            next = CoupleStatusState(
                confirmed: ConfirmedCoupleStatus(
                    status: pending.status,
                    customLabel: pending.customLabel,
                    confirmedAt: IOSDateHelper.todayISO(),
                    proposedBy: pending.proposedBy,
                    approvedBy: approved
                ),
                pending: nil
            )
        } else {
            next = CoupleStatusState(
                confirmed: space.coupleStatus?.confirmed,
                pending: PendingCoupleStatus(
                    status: pending.status,
                    customLabel: pending.customLabel,
                    proposedBy: pending.proposedBy,
                    proposedAt: pending.proposedAt,
                    approvedBy: approved
                )
            )
        }
        await persistCoupleStatus(spaceId: space.id, status: next, message: "Statut du couple confirmé")
    }

    func cancelPendingCoupleStatus() async {
        guard let space = snapshot?.space else { return }
        let next = CoupleStatusState(confirmed: space.coupleStatus?.confirmed, pending: nil)
        await persistCoupleStatus(spaceId: space.id, status: next, message: "Proposition annulée")
    }

    private func persistCoupleStatus(spaceId: String, status: CoupleStatusState, message: String) async {
        do {
            _ = try await client.updateCoupleStatus(spaceId: spaceId, coupleStatus: status)
            await refreshSnapshot()
            showToast(message)
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    // MARK: - Cockpit (Météo 5 axes)

    func saveTodayMood(checkin: MoodCheckin) async {
        guard let user, let snapshot else { return }
        do {
            _ = try await client.upsertMood(
                spaceId: snapshot.space.id,
                date: IOSDateHelper.todayISO(),
                memberId: user.memberId,
                checkin: checkin
            )
            await refreshSnapshot()
            showToast("Météo du jour enregistrée")
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    // MARK: - Moments (Storyline & Catégories)

    func createEvent(title: String, date: String, category: String, description: String, image: String?, location: EventLocation?) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.createEvent(
                spaceId: spaceId,
                title: title,
                date: date,
                category: category,
                description: description,
                image: image,
                location: location
            )
            await refreshSnapshot()
            showToast("Souvenir ajouté à votre Storyline")
            triggerHaptic(.medium)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func updateEvent(eventId: String, title: String, date: String, category: String, description: String, image: String?, location: EventLocation?) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.updateEvent(
                spaceId: spaceId,
                eventId: eventId,
                title: title,
                date: date,
                category: category,
                description: description,
                image: image,
                location: location
            )
            await refreshSnapshot()
            showToast("Souvenir mis à jour")
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func deleteEvent(eventId: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.deleteEvent(spaceId: spaceId, eventId: eventId)
            await refreshSnapshot()
            showToast("Souvenir supprimé")
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func createCustomCategory(name: String, color: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.createCustomCategory(spaceId: spaceId, name: name, color: color)
            await refreshSnapshot()
            showToast("Catégorie créée")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    // MARK: - Douceur (Action ou Mot doux)

    func createChallenge(type: String, prompt: String, points: Int) async {
        guard let spaceId = snapshot?.space.id, let toId = partnerMember?.id else { return }
        do {
            _ = try await client.createChallenge(spaceId: spaceId, type: type, prompt: prompt, toId: toId, points: points)
            await refreshSnapshot()
            showToast("Demande Douceur envoyée")
            triggerHaptic(.medium)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func answerChallenge(id: String, responseText: String?, proofImage: String?) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.answerChallenge(spaceId: spaceId, challengeId: id, responseText: responseText, proofImage: proofImage)
            await refreshSnapshot()
            showToast("Réponse envoyée pour validation")
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func validateChallenge(id: String, awardedPoints: Int) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.validateChallenge(spaceId: spaceId, challengeId: id, awardedPoints: awardedPoints)
            await refreshSnapshot()
            showToast("Validé · +\(awardedPoints) pts attribués")
            triggerHaptic(.medium)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func requestChallengeComplement(id: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.requestChallengeComplement(spaceId: spaceId, challengeId: id)
            await refreshSnapshot()
            showToast("Complément demandé")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func refuseChallenge(id: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.refuseChallenge(spaceId: spaceId, challengeId: id)
            await refreshSnapshot()
            showToast("Réponse refusée (0 pt)")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func deleteChallenge(id: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.deleteChallenge(spaceId: spaceId, challengeId: id)
            await refreshSnapshot()
            showToast("Demande supprimée")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    // MARK: - Offrir (1 500 coupons)

    func loadCouponCatalog(category: CouponCategory, hotLevel: Int?, search: String) async {
        isLoadingCatalog = true
        defer { isLoadingCatalog = false }
        do {
            let res = try await client.fetchCouponCatalog(
                category: category,
                hotLevel: category == .coquin ? hotLevel : nil,
                search: search.isEmpty ? nil : search,
                limit: 40
            )
            couponCatalogItems = res.items
            couponCatalogTotal = res.total
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func drawRandomCoupon(category: CouponCategory, hotLevel: Int?) async {
        do {
            let res = try await client.fetchCouponCatalog(
                category: category,
                hotLevel: category == .coquin ? hotLevel : nil,
                random: true
            )
            drawnCoupon = res.items.first
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func offerCoupon(templateId: String, proposedDate: String, note: String?) async {
        guard let spaceId = snapshot?.space.id, let toId = partnerMember?.id else { return }
        do {
            _ = try await client.offerCoupon(spaceId: spaceId, templateId: templateId, toId: toId, proposedDate: proposedDate, note: note)
            await refreshSnapshot()
            showToast("Coupon offert pour le \(IOSDateHelper.formatShort(proposedDate))")
            triggerHaptic(.medium)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func respondCoupon(id: String, action: String, newDate: String? = nil) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.respondCoupon(spaceId: spaceId, couponId: id, action: action, newDate: newDate)
            await refreshSnapshot()
            showToast(action == "refuse" ? "Coupon refusé" : "Coupon accepté")
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func markCouponUsed(id: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.markCouponUsed(spaceId: spaceId, couponId: id)
            await refreshSnapshot()
            showToast("Coupon marqué comme utilisé")
            triggerHaptic(.medium)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func deleteCoupon(id: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.deleteCoupon(spaceId: spaceId, couponId: id)
            await refreshSnapshot()
            showToast("Coupon supprimé")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    // MARK: - Coach (Tensions 5 statuts & Analyseur WhatsApp)

    func createDispute(reason: String, tension: Int, description: String, location: String?) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.createDispute(spaceId: spaceId, reason: reason, tension: tension, description: description, location: location)
            await refreshSnapshot()
            showToast("Sujet posé · en attente de ton partenaire")
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func addPartnerDisputeVision(id: String, vision: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.addPartnerDisputeVision(spaceId: spaceId, disputeId: id, vision: vision)
            await refreshSnapshot()
            showToast("Vision enregistrée")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func openDispute(id: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.openDispute(spaceId: spaceId, disputeId: id)
            await refreshSnapshot()
            showToast("Tension ouverte pour résolution")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func validateDisputeRepair(id: String, gestures: [String], note: String, understanding: String?) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.validateDisputeRepair(spaceId: spaceId, disputeId: id, gestures: gestures, note: note, understanding: understanding)
            await refreshSnapshot()
            showToast("Réparation validée")
            triggerHaptic(.medium)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func abandonDispute(id: String) async {
        guard let spaceId = snapshot?.space.id else { return }
        do {
            _ = try await client.abandonDispute(spaceId: spaceId, disputeId: id)
            await refreshSnapshot()
            showToast("Sujet archivé comme abandonné")
        } catch {
            showToast(error.localizedDescription)
        }
    }

    func analyzeWhatsAppChat(_ rawText: String) async {
        guard !rawText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            showToast("Colle ou importe une conversation d'abord")
            return
        }
        isAnalyzingChat = true
        defer { isAnalyzingChat = false }
        do {
            chatAnalysis = try await client.analyzeChat(rawText: rawText)
            triggerHaptic(.light)
        } catch {
            showToast(error.localizedDescription)
        }
    }

    // MARK: - Snapshot & Temps réel SSE résilient

    func refreshSnapshot() async {
        guard let spaceId = user?.spaceId else { return }
        if let updated = try? await client.fetchSnapshot(spaceId: spaceId) {
            self.snapshot = updated
            self.activeTheme = updated.theme
            tokenStore.saveTheme(updated.theme)
        }
    }

    private func applySession(user: ApiUserSession, snapshot: SpaceSnapshot) {
        self.user = user
        self.snapshot = snapshot
        self.activeTheme = snapshot.theme
        tokenStore.saveTheme(snapshot.theme)
        startRealtimeSync(spaceId: snapshot.space.id)
    }

    private func startRealtimeSync(spaceId: String) {
        sseTask?.cancel()
        sseTask = Task {
            var retrySeconds: UInt64 = 2
            while !Task.isCancelled {
                if let url = await client.streamURL(spaceId: spaceId) {
                    do {
                        for try await event in sseClient.events(from: url) {
                            retrySeconds = 2
                            isRealtimeConnected = true
                            if event.type == "space.updated" {
                                await refreshSnapshot()
                            }
                        }
                    } catch {
                        // Reconnexion automatique avec backoff exponentiel
                    }
                }
                isRealtimeConnected = false
                try? await Task.sleep(for: .seconds(retrySeconds))
                retrySeconds = min(20, retrySeconds * 2)
            }
        }
    }

    #if canImport(UIKit)
    func triggerHaptic(_ style: UIImpactFeedbackGenerator.FeedbackStyle) {
        UIImpactFeedbackGenerator(style: style).impactOccurred()
    }
    #else
    enum FallbackHaptic { case light, medium }
    func triggerHaptic(_ style: FallbackHaptic) {}
    #endif
}

@main
struct LovAndUpApp: App {
    @State private var session = AppSessionViewModel()
    @Environment(\.dynamicTypeSize) private var dynamicTypeSize

    var body: some Scene {
        WindowGroup {
            GeometryReader { proxy in
                let metrics = AdaptiveScreenMetrics(
                    width: proxy.size.width,
                    height: proxy.size.height,
                    isLandscape: proxy.size.width > proxy.size.height,
                    isAccessibilityText: dynamicTypeSize.isAccessibilitySize
                )

                Group {
                    if session.isRestoringSession {
                        ZStack {
                            LiquidGlassCanvasBackground(tokens: session.tokens)
                            ProgressView()
                                .tint(Color(token: session.tokens.primary))
                        }
                    } else if session.user != nil, session.snapshot != nil {
                        RootTabShell(session: session)
                    } else {
                        AuthFlowView(session: session)
                    }
                }
                .environment(\.screenMetrics, metrics)
                .preferredColorScheme(session.tokens.isDark ? .dark : .light)
            }
        }
    }
}
