// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff

import Foundation

public enum ThemeId: String, Codable, CaseIterable, Sendable, Identifiable {
    case editorial
    case solaire
    case pop
    case nuit

    public var id: String { rawValue }
}

public struct RGBToken: Equatable, Sendable {
    public let r: Double
    public let g: Double
    public let b: Double
    public let hex: String

    public init(r: Double, g: Double, b: Double, hex: String) {
        self.r = r
        self.g = g
        self.b = b
        self.hex = hex
    }
}

public struct ThemeTokens: Equatable, Sendable, Identifiable {
    public let id: ThemeId
    public let label: String
    public let subtitle: String
    public let isDark: Bool
    public let paper: RGBToken
    public let surface: RGBToken
    public let line: RGBToken
    public let ink: RGBToken
    public let muted: RGBToken
    public let primary: RGBToken
    public let success: RGBToken
    public let accent: RGBToken
}

public enum LovAndUpThemeRegistry {
    public static let defaultTheme: ThemeId = .editorial

    public static func tokens(for theme: ThemeId) -> ThemeTokens {
        switch theme {
        case .editorial:
            return ThemeTokens(
                id: .editorial,
                label: "Liquid Glass · Sauge",
                subtitle: "Lumineux · Verre dépoli, sauge & pêche douce",
                isDark: false,
                paper: RGBToken(r: 0.9529, g: 0.9647, b: 0.9608, hex: "#F3F6F5"),
                surface: RGBToken(r: 1.0000, g: 1.0000, b: 1.0000, hex: "#FFFFFF"),
                line: RGBToken(r: 0.8392, g: 0.8706, b: 0.8549, hex: "#D6DEDA"),
                ink: RGBToken(r: 0.0941, g: 0.1333, b: 0.1176, hex: "#18221E"),
                muted: RGBToken(r: 0.3765, g: 0.4235, b: 0.4039, hex: "#606C67"),
                primary: RGBToken(r: 0.1647, g: 0.3373, b: 0.2824, hex: "#2A5648"),
                success: RGBToken(r: 0.2588, g: 0.5176, b: 0.4078, hex: "#428468"),
                accent: RGBToken(r: 0.8549, g: 0.5020, b: 0.3529, hex: "#DA805A")
            )
        case .solaire:
            return ThemeTokens(
                id: .solaire,
                label: "Liquid Glass · Solaire",
                subtitle: "Chaleureux · Verre clair, corail & sable",
                isDark: false,
                paper: RGBToken(r: 0.9804, g: 0.9647, b: 0.9490, hex: "#FAF6F2"),
                surface: RGBToken(r: 1.0000, g: 1.0000, b: 1.0000, hex: "#FFFFFF"),
                line: RGBToken(r: 0.9098, g: 0.8706, b: 0.8314, hex: "#E8DED4"),
                ink: RGBToken(r: 0.1608, g: 0.1255, b: 0.1059, hex: "#29201B"),
                muted: RGBToken(r: 0.4549, g: 0.3922, b: 0.3529, hex: "#74645A"),
                primary: RGBToken(r: 0.8549, g: 0.4000, b: 0.3059, hex: "#DA664E"),
                success: RGBToken(r: 0.3608, g: 0.5569, b: 0.4784, hex: "#5C8E7A"),
                accent: RGBToken(r: 0.9412, g: 0.6353, b: 0.3765, hex: "#F0A260")
            )
        case .pop:
            return ThemeTokens(
                id: .pop,
                label: "Liquid Glass · Rosé",
                subtitle: "Frais · Verre lavande, framboise & menthe",
                isDark: false,
                paper: RGBToken(r: 0.9686, g: 0.9608, b: 0.9882, hex: "#F7F5FC"),
                surface: RGBToken(r: 1.0000, g: 1.0000, b: 1.0000, hex: "#FFFFFF"),
                line: RGBToken(r: 0.8667, g: 0.8431, b: 0.9216, hex: "#DDD7EB"),
                ink: RGBToken(r: 0.1294, g: 0.1059, b: 0.1804, hex: "#211B2E"),
                muted: RGBToken(r: 0.4235, g: 0.3922, b: 0.4941, hex: "#6C647E"),
                primary: RGBToken(r: 0.8706, g: 0.2824, b: 0.4471, hex: "#DE4872"),
                success: RGBToken(r: 0.1490, g: 0.5882, b: 0.5333, hex: "#269688"),
                accent: RGBToken(r: 0.9490, g: 0.7294, b: 0.2824, hex: "#F2BA48")
            )
        case .nuit:
            return ThemeTokens(
                id: .nuit,
                label: "Liquid Glass · Nocturne",
                subtitle: "Intime · Verre fumé sombre, ambre & or doux",
                isDark: true,
                paper: RGBToken(r: 0.0706, g: 0.0863, b: 0.0941, hex: "#121618"),
                surface: RGBToken(r: 0.1098, g: 0.1333, b: 0.1451, hex: "#1C2225"),
                line: RGBToken(r: 0.1882, g: 0.2235, b: 0.2392, hex: "#30393D"),
                ink: RGBToken(r: 0.9490, g: 0.9608, b: 0.9569, hex: "#F2F5F4"),
                muted: RGBToken(r: 0.6118, g: 0.6549, b: 0.6392, hex: "#9CA7A3"),
                primary: RGBToken(r: 0.9176, g: 0.5569, b: 0.4314, hex: "#EA8E6E"),
                success: RGBToken(r: 0.4627, g: 0.7137, b: 0.6196, hex: "#76B69E"),
                accent: RGBToken(r: 0.9490, g: 0.7529, b: 0.4627, hex: "#F2C076")
            )
        }
    }

    public static var all: [ThemeTokens] {
        ThemeId.allCases.map { tokens(for: $0) }
    }
}
