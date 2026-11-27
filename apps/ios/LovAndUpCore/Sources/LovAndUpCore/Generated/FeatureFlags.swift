// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff

import Foundation

public enum LovAndUpContract {
    public static let version = "2.0.0"
    public static let hash = "de70c454bcb505ff"
    public static let brandName = "lov&Up"
    public static let stateVersion = 1
}

public enum FeatureFlags {
    public static let enableTrouple: Bool = false
}

/// Politique centralisée de compression photo locale (synchronisée depuis @lovandup/core).
public enum MediaPolicy {
    public static let maxDimensionPx: Int = 960
    public static let fallbackDimensionPx: Int = 720
    public static let targetMaxBytes: Int = 180000
    public static let hardMaxBytes: Int = 350000
    public static let initialQuality: Double = 0.8
    public static let minQuality: Double = 0.44
}

public enum TabId: String, Codable, CaseIterable, Sendable, Identifiable {
    case games
    case moments
    case today
    case coach
    case partners

    public var id: String { rawValue }
}

public struct CanonicalTabSpec: Equatable, Sendable, Identifiable {
    public let id: TabId
    public let label: String
    public let sfSymbol: String
    public let isCenterHero: Bool
    public let enabled: Bool

    public init(id: TabId, label: String, sfSymbol: String, isCenterHero: Bool, enabled: Bool) {
        self.id = id
        self.label = label
        self.sfSymbol = sfSymbol
        self.isCenterHero = isCenterHero
        self.enabled = enabled
    }
}

public enum CanonicalNavigation {
    public static let defaultTab: TabId = .today
    public static let tabs: [CanonicalTabSpec] = [
    CanonicalTabSpec(id: .games, label: "Douceur", sfSymbol: "sparkles", isCenterHero: false, enabled: true),
    CanonicalTabSpec(id: .moments, label: "Moments", sfSymbol: "calendar.badge.clock", isCenterHero: false, enabled: true),
    CanonicalTabSpec(id: .today, label: "Cockpit", sfSymbol: "heart.text.square.fill", isCenterHero: true, enabled: true),
    CanonicalTabSpec(id: .coach, label: "Coach", sfSymbol: "hands.and.sparkles.fill", isCenterHero: false, enabled: true),
    CanonicalTabSpec(id: .partners, label: "Offrir", sfSymbol: "gift.fill", isCenterHero: false, enabled: true)
    ]
}
