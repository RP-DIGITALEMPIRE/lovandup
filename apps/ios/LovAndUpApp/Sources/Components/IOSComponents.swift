import SwiftUI
import LovAndUpCore

/// Silhouette vectorielle continue du dock flottant Liquid Glass avec berceau concave central.
/// S'adapte exactement à toutes les largeurs d'iPhone (SE 375pt -> Pro Max 440pt -> Paysage).
struct ConcaveDockShape: Shape {
    var cornerRadius: CGFloat = 24
    var cradleWidth: CGFloat = 86
    var cradleDepth: CGFloat = 30

    func path(in rect: CGRect) -> Path {
        let w = rect.width
        let h = rect.height
        let r = min(cornerRadius, h / 2)
        let midX = w / 2
        let halfCradle = cradleWidth / 2
        let leftStart = midX - halfCradle
        let rightEnd = midX + halfCradle

        var p = Path()
        p.move(to: CGPoint(x: r, y: 0))
        p.addLine(to: CGPoint(x: leftStart, y: 0))

        // Courbe concave douce entourant le médaillon central Cockpit
        p.addCurve(
            to: CGPoint(x: midX, y: cradleDepth),
            control1: CGPoint(x: leftStart + halfCradle * 0.34, y: 0),
            control2: CGPoint(x: midX - halfCradle * 0.44, y: cradleDepth)
        )
        p.addCurve(
            to: CGPoint(x: rightEnd, y: 0),
            control1: CGPoint(x: midX + halfCradle * 0.44, y: cradleDepth),
            control2: CGPoint(x: rightEnd - halfCradle * 0.34, y: 0)
        )

        p.addLine(to: CGPoint(x: w - r, y: 0))
        p.addArc(center: CGPoint(x: w - r, y: r), radius: r, startAngle: .degrees(-90), endAngle: .degrees(0), clockwise: false)
        p.addLine(to: CGPoint(x: w, y: h - r))
        p.addArc(center: CGPoint(x: w - r, y: h - r), radius: r, startAngle: .degrees(0), endAngle: .degrees(90), clockwise: false)
        p.addLine(to: CGPoint(x: r, y: h))
        p.addArc(center: CGPoint(x: r, y: h - r), radius: r, startAngle: .degrees(90), endAngle: .degrees(180), clockwise: false)
        p.addLine(to: CGPoint(x: 0, y: r))
        p.addArc(center: CGPoint(x: r, y: r), radius: r, startAngle: .degrees(180), endAngle: .degrees(270), clockwise: false)
        p.closeSubpath()
        return p
    }
}

struct MemberAvatarBadge: View {
    let avatarId: String?
    let colorHex: String?
    var size: CGFloat = 38

    var body: some View {
        let tint = Color(hex: colorHex ?? "#2A5648")
        Circle()
            .fill(tint.opacity(0.16))
            .overlay(Circle().strokeBorder(tint.opacity(0.24), lineWidth: 1))
            .frame(width: size, height: size)
            .overlay(
                Image(systemName: LovAndUpCatalogConstants.sfSymbol(forAvatar: avatarId))
                    .font(.system(size: size * 0.46, weight: .semibold))
                    .foregroundStyle(tint)
            )
    }
}

struct StatusPill: View {
    let label: String
    let tint: Color

    var body: some View {
        Text(label)
            .font(.caption2.weight(.semibold))
            .foregroundStyle(tint)
            .padding(.horizontal, 10)
            .padding(.vertical, 4)
            .background(tint.opacity(0.14), in: Capsule())
    }
}

struct SectionEyebrowHeader: View {
    @Environment(\.screenMetrics) private var metrics
    let eyebrow: String
    let title: String
    let tokens: ThemeTokens

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text(eyebrow.uppercased())
                .font(.caption2.weight(.semibold))
                .tracking(1.1)
                .foregroundStyle(Color(token: tokens.primary))
            Text(title)
                .font(.system(size: metrics.heroTitleSize, weight: .semibold, design: .rounded))
                .foregroundStyle(Color(token: tokens.ink))
                .minimumScaleFactor(0.85)
        }
    }
}

struct EmptyStateGlassCard: View {
    let symbol: String
    let title: String
    let subtitle: String
    let tokens: ThemeTokens

    var body: some View {
        VStack(spacing: 10) {
            Image(systemName: symbol)
                .font(.system(size: 26, weight: .semibold))
                .foregroundStyle(Color(token: tokens.primary))
                .frame(width: 52, height: 52)
                .background(Color(token: tokens.primary, opacity: 0.13), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            Text(title)
                .font(.headline)
                .foregroundStyle(Color(token: tokens.ink))
                .multilineTextAlignment(.center)
            Text(subtitle)
                .font(.footnote)
                .foregroundStyle(Color(token: tokens.muted))
                .multilineTextAlignment(.center)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 28)
        .padding(.horizontal, 20)
        .liquidGlassCard(tokens: tokens)
    }
}

struct Base64PhotoView: View {
    let dataURL: String?
    var height: CGFloat = 180

    var body: some View {
        if let img = IOSMediaHelper.decodeSwiftUIImage(fromDataURL: dataURL) {
            img
                .resizable()
                .scaledToFill()
                .frame(maxWidth: .infinity)
                .frame(height: height)
                .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        }
    }
}

struct GlassInputModifier: ViewModifier {
    let tokens: ThemeTokens

    func body(content: Content) -> some View {
        content
            .padding(13)
            .background(
                Color(token: tokens.paper, opacity: tokens.isDark ? 0.55 : 0.72),
                in: RoundedRectangle(cornerRadius: 14, style: .continuous)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .strokeBorder(Color(token: tokens.line, opacity: 0.7), lineWidth: 1)
            )
    }
}

extension View {
    func glassInput(tokens: ThemeTokens) -> some View {
        modifier(GlassInputModifier(tokens: tokens))
    }
}
