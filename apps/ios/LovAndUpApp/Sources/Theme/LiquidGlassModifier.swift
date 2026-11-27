import SwiftUI
import LovAndUpCore

extension Color {
    /// Convertit un token RGB généré par `@lovandup/api-contract` en `SwiftUI.Color`.
    init(token: RGBToken, opacity: Double = 1.0) {
        self.init(.sRGB, red: token.r, green: token.g, blue: token.b, opacity: opacity)
    }

    /// Convertit une couleur hexadécimale (`#2A5648`) en `SwiftUI.Color`.
    init(hex: String, fallback: Color = .accentColor) {
        let clean = hex.trimmingCharacters(in: .whitespacesAndNewlines).replacingOccurrences(of: "#", with: "")
        guard clean.count == 6, let value = UInt64(clean, radix: 16) else {
            self = fallback
            return
        }
        let r = Double((value >> 16) & 0xFF) / 255.0
        let g = Double((value >> 8) & 0xFF) / 255.0
        let b = Double(value & 0xFF) / 255.0
        self.init(.sRGB, red: r, green: g, blue: b, opacity: 1.0)
    }
}

/// Surface Apple iOS Liquid Glass : verre dépoli haute densité, squircle continu et filet spéculaire.
struct LiquidGlassCardModifier: ViewModifier {
    let tokens: ThemeTokens
    var cornerRadius: CGFloat = 24

    func body(content: Content) -> some View {
        content
            .background(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .fill(.ultraThinMaterial)
                    .overlay(
                        RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                            .fill(Color(token: tokens.surface, opacity: tokens.isDark ? 0.36 : 0.48))
                    )
            )
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .strokeBorder(
                        LinearGradient(
                            colors: [
                                Color.white.opacity(tokens.isDark ? 0.24 : 0.88),
                                Color.white.opacity(tokens.isDark ? 0.05 : 0.22),
                            ],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: 1
                    )
            )
            .shadow(color: Color.black.opacity(tokens.isDark ? 0.35 : 0.08), radius: 18, x: 0, y: 10)
    }
}

/// Fond lumineux ambiant sur lequel les cartes Liquid Glass réfractent subtilement la couleur du thème actif.
struct LiquidGlassCanvasBackground: View {
    let tokens: ThemeTokens

    var body: some View {
        ZStack {
            Color(token: tokens.paper).ignoresSafeArea()
            RadialGradient(
                colors: [Color(token: tokens.primary, opacity: tokens.isDark ? 0.22 : 0.12), .clear],
                center: .topLeading,
                startRadius: 20,
                endRadius: 340
            )
            .ignoresSafeArea()
            RadialGradient(
                colors: [Color(token: tokens.accent, opacity: tokens.isDark ? 0.18 : 0.12), .clear],
                center: .topTrailing,
                startRadius: 20,
                endRadius: 320
            )
            .ignoresSafeArea()
        }
    }
}

/// Pilule de notification flottante style Dynamic Island en verre dépoli.
struct DynamicIslandToast: View {
    let message: String
    let tokens: ThemeTokens
    let onDismiss: () -> Void

    var body: some View {
        Button(action: onDismiss) {
            HStack(spacing: 8) {
                Image(systemName: "checkmark.circle.fill")
                    .foregroundStyle(Color(token: tokens.success))
                Text(message)
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(Color(token: tokens.ink))
                    .lineLimit(2)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(.ultraThinMaterial, in: Capsule())
            .overlay(
                Capsule()
                    .strokeBorder(Color.white.opacity(tokens.isDark ? 0.24 : 0.78), lineWidth: 1)
            )
            .shadow(color: Color.black.opacity(0.16), radius: 16, x: 0, y: 8)
        }
        .buttonStyle(.plain)
        .transition(.move(edge: .top).combined(with: .opacity))
    }
}

extension View {
    func liquidGlassCard(tokens: ThemeTokens, cornerRadius: CGFloat = 24) -> some View {
        modifier(LiquidGlassCardModifier(tokens: tokens, cornerRadius: cornerRadius))
    }
}
