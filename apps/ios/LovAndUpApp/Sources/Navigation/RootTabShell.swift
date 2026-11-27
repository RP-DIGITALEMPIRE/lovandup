// @lovandup-feature:shell
import SwiftUI
import LovAndUpCore

/// Coquille de navigation 100 % native Apple iOS adaptative (iPhone SE 375pt -> Pro Max 440pt -> Paysage) :
/// - Un `NavigationStack` indépendant par onglet (préserve la pile de navigation + swipe-back bord gauche)
/// - Re-tap sur l'onglet actif ramène automatiquement à la racine de cet onglet (standard Apple HIG)
/// - Dock concave Apple Liquid Glass ancré via `.safeAreaInset(edge: .bottom)` (s'adapte exactement
///   aux iPhones avec ou sans barre Home et à toutes les largeurs d'écran)
/// - Actions de création placées dans la barre de navigation supérieure (standard iOS, sans FAB Android)
struct RootTabShell: View {
    @Bindable var session: AppSessionViewModel
    @Environment(\.screenMetrics) private var metrics

    @State private var isProfileOpen = false
    @State private var showNewChallenge = false
    @State private var showNewEvent = false
    @State private var showNewDispute = false

    // Piles de navigation indépendantes par onglet (préserve l'état au changement d'onglet + re-tap pop-to-root)
    @State private var douceurPath = NavigationPath()
    @State private var momentsPath = NavigationPath()
    @State private var cockpitPath = NavigationPath()
    @State private var coachPath = NavigationPath()
    @State private var offrirPath = NavigationPath()

    var body: some View {
        let tokens = session.tokens

        ZStack(alignment: .top) {
            LiquidGlassCanvasBackground(tokens: tokens)

            Group {
                switch session.selectedTab {
                case .games:
                    NavigationStack(path: $douceurPath) {
                        DouceurView(session: session, showCreateSheet: $showNewChallenge)
                            .toolbar { topToolbar(tokens: tokens, addAction: { showNewChallenge = true }) }
                    }
                case .moments:
                    NavigationStack(path: $momentsPath) {
                        MomentsView(session: session, showCreateSheet: $showNewEvent)
                            .toolbar { topToolbar(tokens: tokens, addAction: { showNewEvent = true }) }
                    }
                case .today:
                    NavigationStack(path: $cockpitPath) {
                        CockpitView(session: session)
                            .toolbar { topToolbar(tokens: tokens, addAction: nil) }
                    }
                case .coach:
                    NavigationStack(path: $coachPath) {
                        CoachView(session: session, showCreateDispute: $showNewDispute)
                            .toolbar { topToolbar(tokens: tokens, addAction: { showNewDispute = true }) }
                    }
                case .partners:
                    NavigationStack(path: $offrirPath) {
                        OffrirView(session: session)
                            .toolbar { topToolbar(tokens: tokens, addAction: nil) }
                    }
                }
            }
            .safeAreaInset(edge: .bottom, spacing: 0) {
                floatingConcaveGlassDock(tokens: tokens)
                    .frame(maxWidth: min(metrics.maxReadableWidth, 460))
                    .padding(.horizontal, metrics.tier == .compactSE ? 10 : 14)
                    .padding(.top, 14)
                    .padding(.bottom, 6)
            }

            // Notification flottante style Dynamic Island en verre dépoli
            if let toast = session.toastMessage {
                DynamicIslandToast(message: toast, tokens: tokens) {
                    withAnimation { session.toastMessage = nil }
                }
                .padding(.top, 8)
                .padding(.horizontal, 20)
                .zIndex(50)
            }
        }
        .sheet(isPresented: $isProfileOpen) {
            ProfileSheetView(session: session)
                .presentationDetents([.large])
                .presentationCornerRadius(32)
        }
    }

    @ToolbarContentBuilder
    private func topToolbar(tokens: ThemeTokens, addAction: (() -> Void)?) -> some ToolbarContent {
        ToolbarItem(placement: .topBarLeading) {
            HStack(spacing: 6) {
                Text(LovAndUpContract.brandName)
                    .font(.system(size: metrics.tier == .compactSE ? 19 : 22, weight: .semibold, design: .rounded))
                    .foregroundStyle(Color(token: tokens.ink))
                Circle()
                    .fill(session.isRealtimeConnected ? Color(token: tokens.success) : Color(token: tokens.muted, opacity: 0.5))
                    .frame(width: 7, height: 7)
            }
        }

        ToolbarItemGroup(placement: .topBarTrailing) {
            if let addAction {
                Button {
                    addAction()
                    session.triggerHaptic(.light)
                } label: {
                    Image(systemName: "plus")
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(.white)
                        .frame(width: 30, height: 30)
                        .background(Color(token: tokens.primary), in: Circle())
                }
            }

            Button {
                isProfileOpen = true
                session.triggerHaptic(.light)
            } label: {
                HStack(spacing: 5) {
                    MemberAvatarBadge(avatarId: session.activeMember?.emoji, colorHex: session.activeMember?.color, size: 22)
                    if metrics.tier != .compactSE {
                        Text(session.activeMember?.name ?? "Profil")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.ink))
                            .lineLimit(1)
                            .frame(maxWidth: 74)
                    }
                }
                .padding(.leading, 4)
                .padding(.trailing, metrics.tier == .compactSE ? 4 : 10)
                .padding(.vertical, 4)
                .background(.ultraThinMaterial, in: Capsule())
                .overlay(Capsule().strokeBorder(Color.white.opacity(tokens.isDark ? 0.2 : 0.7), lineWidth: 1))
            }
        }
    }

    private func selectOrPopTab(_ tab: TabId) {
        if session.selectedTab == tab {
            // Re-tap sur l'onglet actif -> retour fluide à la racine (standard Apple HIG)
            switch tab {
            case .games: douceurPath = NavigationPath()
            case .moments: momentsPath = NavigationPath()
            case .today: cockpitPath = NavigationPath()
            case .coach: coachPath = NavigationPath()
            case .partners: offrirPath = NavigationPath()
            }
            session.triggerHaptic(.light)
        } else {
            withAnimation(.spring(response: 0.32, dampingFraction: 0.78)) {
                session.selectedTab = tab
            }
            session.triggerHaptic(tab == .today ? .medium : .light)
        }
    }

    private func badgeCount(for tab: TabId) -> Int {
        guard let snap = session.snapshot, let myId = session.user?.memberId else { return 0 }
        switch tab {
        case .coach:
            return snap.disputes.filter { $0.status.isActive }.count
        case .games:
            return snap.truthDareChallenges.filter {
                ($0.toId == myId && $0.status == .pendingAnswer) ||
                ($0.fromId == myId && $0.status == .pendingValidation)
            }.count
        case .partners:
            return snap.offeredCoupons.filter { $0.toId == myId && $0.status == .pending }.count
        default:
            return 0
        }
    }

    @ViewBuilder
    private func floatingConcaveGlassDock(tokens: ThemeTokens) -> some View {
        let sideTabs = CanonicalNavigation.tabs.filter { !$0.isCenterHero }
        let leftTabs = Array(sideTabs.prefix(2))
        let rightTabs = Array(sideTabs.suffix(2))
        let centerActive = session.selectedTab == .today
        let dockShape = ConcaveDockShape(
            cornerRadius: metrics.tier == .compactSE ? 22 : 26,
            cradleWidth: metrics.centerSlotWidth + 10,
            cradleDepth: metrics.tier == .compactSE ? 26 : 31
        )

        ZStack(alignment: .top) {
            dockShape
                .fill(.ultraThinMaterial)
                .overlay(dockShape.fill(Color(token: tokens.surface, opacity: tokens.isDark ? 0.38 : 0.55)))
                .overlay(
                    dockShape.stroke(
                        LinearGradient(
                            colors: [
                                Color.white.opacity(tokens.isDark ? 0.25 : 0.90),
                                Color.white.opacity(tokens.isDark ? 0.06 : 0.25),
                            ],
                            startPoint: .top,
                            endPoint: .bottom
                        ),
                        lineWidth: 1.15
                    )
                )
                .shadow(color: Color.black.opacity(tokens.isDark ? 0.42 : 0.12), radius: 20, x: 0, y: 10)
                .frame(height: metrics.dockHeight)

            // Médaillon central Cockpit niché dans le berceau concave
            Button {
                selectOrPopTab(.today)
            } label: {
                Image(systemName: "heart.text.square.fill")
                    .font(.system(size: metrics.tier == .compactSE ? 20 : 23, weight: .semibold))
                    .foregroundStyle(centerActive ? .white : Color(token: tokens.ink))
                    .frame(width: metrics.centerOrbSize, height: metrics.centerOrbSize)
                    .background(
                        Circle()
                            .fill(centerActive ? Color(token: tokens.primary) : Color(token: tokens.surface))
                            .shadow(
                                color: Color(token: tokens.primary, opacity: centerActive ? 0.48 : 0.14),
                                radius: 14,
                                x: 0,
                                y: 6
                            )
                    )
                    .overlay(Circle().strokeBorder(Color.white.opacity(0.55), lineWidth: 1.2))
                    .scaleEffect(centerActive ? 1.04 : 1.0)
            }
            .buttonStyle(.plain)
            .offset(y: -(metrics.centerOrbSize * 0.40))

            HStack(spacing: 0) {
                ForEach(leftTabs) { tab in
                    dockItem(tab, tokens: tokens)
                }

                Button {
                    selectOrPopTab(.today)
                } label: {
                    VStack {
                        Spacer()
                        Text("Cockpit")
                            .font(.system(size: metrics.tier == .compactSE ? 9.5 : 10, weight: centerActive ? .semibold : .medium))
                            .foregroundStyle(centerActive ? Color(token: tokens.primary) : Color(token: tokens.muted))
                            .lineLimit(1)
                            .minimumScaleFactor(0.8)
                    }
                    .frame(width: metrics.centerSlotWidth, height: metrics.dockHeight - 8)
                }
                .buttonStyle(.plain)

                ForEach(rightTabs) { tab in
                    dockItem(tab, tokens: tokens)
                }
            }
            .padding(.horizontal, 6)
            .frame(height: metrics.dockHeight)
        }
    }

    private func dockItem(_ tab: CanonicalTabSpec, tokens: ThemeTokens) -> some View {
        let active = session.selectedTab == tab.id
        let badge = badgeCount(for: tab.id)

        return Button {
            selectOrPopTab(tab.id)
        } label: {
            ZStack(alignment: .topTrailing) {
                VStack(spacing: 3) {
                    Image(systemName: tab.sfSymbol)
                        .font(.system(size: metrics.tier == .compactSE ? 15 : 17, weight: active ? .semibold : .regular))
                        .frame(width: metrics.tier == .compactSE ? 34 : 40, height: 26)
                        .background(Capsule().fill(active ? Color(token: tokens.primary, opacity: 0.15) : .clear))
                    Text(tab.label)
                        .font(.system(size: metrics.tier == .compactSE ? 9.5 : 10, weight: active ? .semibold : .medium))
                        .lineLimit(1)
                        .minimumScaleFactor(0.8)
                }
                .foregroundStyle(active ? Color(token: tokens.primary) : Color(token: tokens.muted))
                .frame(maxWidth: .infinity)

                if badge > 0 {
                    Text("\(badge)")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 5)
                        .padding(.vertical, 2)
                        .background(Color(token: tokens.primary), in: Capsule())
                        .offset(x: -4, y: -2)
                }
            }
        }
        .buttonStyle(.plain)
    }
}
