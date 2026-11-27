import SwiftUI

/// Classe de taille d'écran iOS couvrant tous les modèles d'iPhone (SE / mini 375pt -> Pro Max 440pt -> Paysage / iPad).
enum IOSScreenTier: Equatable {
    case compactSE    // < 385 pt (iPhone SE, 12/13 mini)
    case standard     // 385 ..< 420 pt (iPhone 14/15/16, 15/16 Pro)
    case proMax       // >= 420 pt (iPhone Plus, Pro Max, Paysage, iPad)
}

/// Métriques adaptatives injectées dans tout l'arbre SwiftUI pour garantir
/// une ergonomie Apple impeccable sur toutes les tailles de téléphone et en Dynamic Type.
struct AdaptiveScreenMetrics: Equatable {
    let width: CGFloat
    let height: CGFloat
    let isLandscape: Bool
    let isAccessibilityText: Bool

    var tier: IOSScreenTier {
        if width < 385 { return .compactSE }
        if width < 420 { return .standard }
        return .proMax
    }

    var horizontalPadding: CGFloat {
        switch tier {
        case .compactSE: return 12
        case .standard: return 16
        case .proMax: return 20
        }
    }

    var cardPadding: CGFloat {
        tier == .compactSE ? 14 : 18
    }

    var cardCornerRadius: CGFloat {
        tier == .compactSE ? 20 : 24
    }

    var heroTitleSize: CGFloat {
        switch tier {
        case .compactSE: return 24
        case .standard: return 27
        case .proMax: return 30
        }
    }

    var dockHeight: CGFloat {
        tier == .compactSE ? 58 : 64
    }

    var centerOrbSize: CGFloat {
        switch tier {
        case .compactSE: return 48
        case .standard: return 54
        case .proMax: return 56
        }
    }

    var centerSlotWidth: CGFloat {
        switch tier {
        case .compactSE: return 68
        case .standard: return 78
        case .proMax: return 84
        }
    }

    /// Largeur maximale lisible en paysage ou sur iPad afin d'éviter l'étirement excessif des cartes.
    var maxReadableWidth: CGFloat {
        isLandscape || width > 560 ? 540 : .infinity
    }

    /// Passe automatiquement les grilles 2 colonnes en pile verticale sur très petit écran ou gros texte accessibilité.
    var shouldStackTwoColumn: Bool {
        width < 365 || isAccessibilityText
    }

    static let fallback = AdaptiveScreenMetrics(width: 393, height: 852, isLandscape: false, isAccessibilityText: false)
}

private struct ScreenMetricsKey: EnvironmentKey {
    static let defaultValue: AdaptiveScreenMetrics = .fallback
}

extension EnvironmentValues {
    var screenMetrics: AdaptiveScreenMetrics {
        get { self[ScreenMetricsKey.self] }
        set { self[ScreenMetricsKey.self] = newValue }
    }
}

/// Conteneur adaptatif centré qui applique les marges et la largeur maximale optimale selon l'iPhone.
struct AdaptiveScrollContainer<Content: View>: View {
    @Environment(\.screenMetrics) private var metrics
    let spacing: CGFloat
    @ViewBuilder let content: () -> Content

    init(spacing: CGFloat = 16, @ViewBuilder content: @escaping () -> Content) {
        self.spacing = spacing
        self.content = content
    }

    var body: some View {
        ScrollView {
            // LazyVStack virtualise automatiquement les cartes hors écran sur les 5 onglets
            LazyVStack(alignment: .leading, spacing: spacing) {
                content()
            }
            .frame(maxWidth: metrics.maxReadableWidth, alignment: .leading)
            .frame(maxWidth: .infinity)
            .padding(.horizontal, metrics.horizontalPadding)
            .padding(.top, 8)
            .padding(.bottom, 20)
        }
        .scrollDismissesKeyboard(.interactively)
    }
}

/// Disposition 2 colonnes qui bascule automatiquement en colonne unique sur iPhone SE étroit ou Dynamic Type XXL.
struct AdaptiveTwoColumn<First: View, Second: View>: View {
    @Environment(\.screenMetrics) private var metrics
    let spacing: CGFloat
    @ViewBuilder let first: () -> First
    @ViewBuilder let second: () -> Second

    init(spacing: CGFloat = 12, @ViewBuilder first: @escaping () -> First, @ViewBuilder second: @escaping () -> Second) {
        self.spacing = spacing
        self.first = first
        self.second = second
    }

    var body: some View {
        if metrics.shouldStackTwoColumn {
            VStack(spacing: spacing) {
                first()
                second()
            }
        } else {
            HStack(alignment: .top, spacing: spacing) {
                first().frame(maxWidth: .infinity)
                second().frame(maxWidth: .infinity)
            }
        }
    }
}
