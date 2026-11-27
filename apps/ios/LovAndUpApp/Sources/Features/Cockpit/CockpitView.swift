// @lovandup-feature:cockpit
import SwiftUI
import LovAndUpCore

/// Écran Cockpit complet iOS Liquid Glass :
/// - Mise en page adaptative (iPhone SE -> Pro Max -> Dynamic Type)
/// - Carte Statut du couple interactive (proposition & validation mutuelle)
/// - Météo partenaire temps réel + Courbe relationnelle 14 jours en SwiftUI Canvas
/// - Formulaire Météo 5 axes complet pré-rempli si déjà voté aujourd'hui
struct CockpitView: View {
    @Bindable var session: AppSessionViewModel
    @Environment(\.screenMetrics) private var metrics

    @State private var somatic: Double = 4
    @State private var cognitive: Double = 4
    @State private var relational: Double = 5
    @State private var emotional: EmotionalColor = .serein
    @State private var need: IntentionalNeed = .savoure
    @State private var isSaving = false
    @State private var showStatusSheet = false

    private let somaticLabels = ["Épuisé", "Très fatigué", "Fatigué", "Correct", "En forme", "Plein d'énergie"]
    private let cognitiveLabels = ["Saturé", "Très chargé", "Chargé", "Gérable", "Disponible", "Léger"]
    private let relationalLabels = ["Distant", "Fragile", "Décalé", "Présent", "Complice", "Fusionnel"]

    var body: some View {
        let tokens = session.tokens
        let me = session.activeMember
        let partner = session.partnerMember
        let moods = session.snapshot?.moods ?? []
        let today = IOSDateHelper.todayISO()
        let myTodayMood = moods.last(where: { $0.memberId == session.user?.memberId && $0.date == today })
        let latestPartnerMood = moods.last(where: { $0.memberId == partner?.id })

        AdaptiveScrollContainer(spacing: 16) {
            SectionEyebrowHeader(
                eyebrow: IOSDateHelper.formatLong(today),
                title: "Bonjour \(me?.name ?? "")",
                tokens: tokens
            )

            // 1. Cartes Statut du couple & Météo partenaire (2 colonnes -> 1 colonne sur SE étroit / gros texte)
            AdaptiveTwoColumn(spacing: 12) {
                Button {
                    showStatusSheet = true
                    session.triggerHaptic(.light)
                } label: {
                    let confirmed = session.snapshot?.space.coupleStatus?.confirmed
                    let pending = session.snapshot?.space.coupleStatus?.pending
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text("STATUT COUPLE")
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(Color(token: tokens.primary))
                            Spacer()
                            Image(systemName: "pencil")
                                .font(.caption2)
                                .foregroundStyle(Color(token: tokens.muted))
                        }
                        Text(LovAndUpCatalogConstants.coupleStatusLabel(confirmed?.status, customLabel: confirmed?.customLabel))
                            .font(.headline)
                            .foregroundStyle(Color(token: tokens.ink))
                            .lineLimit(2)
                            .multilineTextAlignment(.leading)
                        if let pending {
                            StatusPill(
                                label: "En attente : \(LovAndUpCatalogConstants.coupleStatusLabel(pending.status, customLabel: pending.customLabel))",
                                tint: Color(token: tokens.accent)
                            )
                        } else {
                            Text("Depuis le \(IOSDateHelper.formatShort(session.snapshot?.space.startDate))")
                                .font(.caption)
                                .foregroundStyle(Color(token: tokens.muted))
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(metrics.cardPadding)
                    .liquidGlassCard(tokens: tokens, cornerRadius: 20)
                }
                .buttonStyle(.plain)
            } second: {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 6) {
                        MemberAvatarBadge(avatarId: partner?.emoji, colorHex: partner?.color, size: 22)
                        Text(partner?.name.uppercased() ?? "PARTENAIRE")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.accent))
                            .lineLimit(1)
                    }
                    if let pm = latestPartnerMood {
                        Text("\(pm.relation)/20 · \(pm.tag)")
                            .font(.headline.weight(.bold))
                            .foregroundStyle(Color(token: tokens.ink))
                            .minimumScaleFactor(0.85)
                        Text("Perso \(pm.personal)/20 · \(IOSDateHelper.formatDayMonth(pm.date))")
                            .font(.caption)
                            .foregroundStyle(Color(token: tokens.muted))
                    } else {
                        Text("En attente")
                            .font(.subheadline.weight(.medium))
                            .foregroundStyle(Color(token: tokens.muted))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(metrics.cardPadding)
                .liquidGlassCard(tokens: tokens, cornerRadius: 20)
            }

            // Bandeau de validation mutuelle si le partenaire propose un nouveau statut
            if let pending = session.snapshot?.space.coupleStatus?.pending,
               let myId = session.user?.memberId,
               !pending.approvedBy.contains(myId) {
                VStack(alignment: .leading, spacing: 10) {
                    Text("\(partner?.name ?? "Ton partenaire") propose le statut « \(LovAndUpCatalogConstants.coupleStatusLabel(pending.status, customLabel: pending.customLabel)) »")
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.ink))
                    HStack(spacing: 10) {
                        Button("Confirmer ensemble") {
                            Task { await session.approvePendingCoupleStatus() }
                        }
                        .font(.footnote.weight(.semibold))
                        .padding(.horizontal, 14)
                        .padding(.vertical, 9)
                        .background(Color(token: tokens.primary), in: Capsule())
                        .foregroundStyle(.white)

                        Button("Refuser") {
                            Task { await session.cancelPendingCoupleStatus() }
                        }
                        .font(.footnote.weight(.semibold))
                        .padding(.horizontal, 14)
                        .padding(.vertical, 9)
                        .background(Color(token: tokens.paper, opacity: 0.7), in: Capsule())
                        .foregroundStyle(Color(token: tokens.muted))
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(metrics.cardPadding)
                .liquidGlassCard(tokens: tokens, cornerRadius: 20)
            }

            // 2. Courbe 14 jours du couple (SwiftUI Canvas)
            if !moods.isEmpty {
                CoupleMoodCurveGlassCard(
                    moods: moods,
                    meName: me?.name ?? "Moi",
                    meColor: Color(hex: me?.color ?? "#2A5648"),
                    partnerName: partner?.name ?? "Partenaire",
                    partnerColor: Color(hex: partner?.color ?? "#DA805A"),
                    myId: session.user?.memberId,
                    partnerId: partner?.id,
                    tokens: tokens
                )
            }

            // 3. Formulaire Météo 5 axes
            VStack(alignment: .leading, spacing: 16) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("MÉTÉO DU JOUR · 5 AXES")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.primary))
                        Text("Comment te sens-tu ?")
                            .font(.title3.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.ink))
                    }
                    Spacer()
                    if let mine = myTodayMood {
                        StatusPill(label: "Voté (\(mine.personal)/20)", tint: Color(token: tokens.success))
                    } else {
                        Image(systemName: "waveform.path.ecg")
                            .foregroundStyle(Color(token: tokens.primary))
                    }
                }

                axisSlider("1. Énergie corporelle (Somatique)", value: $somatic, labels: somaticLabels, tokens: tokens)
                axisSlider("2. Bande passante mentale (Cognitif)", value: $cognitive, labels: cognitiveLabels, tokens: tokens)

                VStack(alignment: .leading, spacing: 6) {
                    Text("3. Nuance émotionnelle")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.ink))
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(EmotionalColor.allCases) { item in
                                Button(item.label) {
                                    emotional = item
                                    session.triggerHaptic(.light)
                                }
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(emotional == item ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
                                .foregroundStyle(emotional == item ? .white : Color(token: tokens.ink))
                            }
                        }
                    }
                }

                axisSlider("4. Connexion à l'autre (Relationnel)", value: $relational, labels: relationalLabels, tokens: tokens)

                VStack(alignment: .leading, spacing: 6) {
                    Text("5. Besoin prioritaire")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.ink))
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(IntentionalNeed.allCases) { item in
                                Button(item.label) {
                                    need = item
                                    session.triggerHaptic(.light)
                                }
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(need == item ? Color(token: tokens.accent) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
                                .foregroundStyle(need == item ? .white : Color(token: tokens.ink))
                            }
                        }
                    }
                }

                Button {
                    Task {
                        isSaving = true
                        await session.saveTodayMood(
                            checkin: MoodCheckin(
                                somatic: Int(somatic),
                                cognitive: Int(cognitive),
                                emotional: emotional,
                                relational: Int(relational),
                                need: need
                            )
                        )
                        isSaving = false
                    }
                } label: {
                    HStack(spacing: 8) {
                        if isSaving { ProgressView().tint(.white) }
                        Text(myTodayMood != nil ? "Mettre à jour ma météo du jour" : "Enregistrer ma météo du jour")
                            .font(.subheadline.weight(.semibold))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 14)
                    .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .foregroundStyle(.white)
                }
                .disabled(isSaving)
            }
            .padding(metrics.cardPadding)
            .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
        }
        .refreshable {
            await session.refreshSnapshot()
        }
        .onAppear {
            if let c = myTodayMood?.checkin {
                somatic = Double(c.somatic)
                cognitive = Double(c.cognitive)
                relational = Double(c.relational)
                emotional = c.emotional
                need = c.need
            }
        }
        .sheet(isPresented: $showStatusSheet) {
            CoupleStatusPickerSheet(
                currentKey: session.snapshot?.space.coupleStatus?.confirmed?.status ?? "en_couple",
                tokens: tokens
            ) { key, custom in
                Task { await session.proposeCoupleStatus(statusKey: key, customLabel: custom) }
                showStatusSheet = false
            }
            .presentationDetents([.medium, .large])
            .presentationCornerRadius(32)
        }
    }

    private func axisSlider(_ title: String, value: Binding<Double>, labels: [String], tokens: ThemeTokens) -> some View {
        let idx = max(0, min(labels.count - 1, Int(value.wrappedValue) - 1))
        return VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(title)
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(Color(token: tokens.ink))
                Spacer()
                Text("\(Int(value.wrappedValue))/6 · \(labels[idx])")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(Color(token: tokens.primary))
            }
            Slider(value: value, in: 1...6, step: 1)
                .tint(Color(token: tokens.primary))
        }
    }
}

private struct CoupleMoodCurveGlassCard: View {
    @Environment(\.screenMetrics) private var metrics
    let moods: [MoodEntry]
    let meName: String
    let meColor: Color
    let partnerName: String
    let partnerColor: Color
    let myId: MemberId?
    let partnerId: MemberId?
    let tokens: ThemeTokens

    var body: some View {
        let dates = Array(Set(moods.map(\.date))).sorted().suffix(14)
        let dateList = Array(dates)
        let meSeries = dateList.map { d in moods.last(where: { $0.date == d && $0.memberId == myId })?.relation }
        let partnerSeries = dateList.map { d in moods.last(where: { $0.date == d && $0.memberId == partnerId })?.relation }

        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Label("Pouls relationnel (14 j)", systemImage: "chart.xyaxis.line")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Color(token: tokens.ink))
                Spacer()
                HStack(spacing: 10) {
                    legendDot(color: meColor, label: meName)
                    legendDot(color: partnerColor, label: partnerName)
                }
            }

            Canvas { ctx, size in
                let padY: CGFloat = 10
                let usableH = size.height - padY * 2
                let gridColor = Color(token: tokens.line, opacity: 0.5)

                for lvl in [5.0, 10.0, 15.0, 20.0] {
                    let y = padY + usableH * (1.0 - lvl / 20.0)
                    var line = Path()
                    line.move(to: CGPoint(x: 0, y: y))
                    line.addLine(to: CGPoint(x: size.width, y: y))
                    ctx.stroke(line, with: .color(gridColor), lineWidth: 1)
                }

                func drawSeries(_ values: [Int?], color: Color) {
                    let stepX = values.count <= 1 ? size.width : size.width / CGFloat(values.count - 1)
                    var path = Path()
                    var started = false
                    for (idx, val) in values.enumerated() {
                        guard let val else {
                            started = false
                            continue
                        }
                        let x = CGFloat(idx) * stepX
                        let y = padY + usableH * (1.0 - CGFloat(max(0, min(20, val))) / 20.0)
                        let pt = CGPoint(x: x, y: y)
                        if !started {
                            path.move(to: pt)
                            started = true
                        } else {
                            path.addLine(to: pt)
                        }
                        ctx.fill(Path(ellipseIn: CGRect(x: x - 3.5, y: y - 3.5, width: 7, height: 7)), with: .color(color))
                    }
                    ctx.stroke(path, with: .color(color), style: StrokeStyle(lineWidth: 2.5, lineCap: .round, lineJoin: .round))
                }

                drawSeries(meSeries, color: meColor)
                drawSeries(partnerSeries, color: partnerColor)
            }
            .frame(height: 120)

            if let first = dateList.first, let last = dateList.last, dateList.count >= 2 {
                HStack {
                    Text(IOSDateHelper.formatDayMonth(first))
                    Spacer()
                    Text(IOSDateHelper.formatDayMonth(last))
                }
                .font(.caption2)
                .foregroundStyle(Color(token: tokens.muted))
            }
        }
        .padding(metrics.cardPadding)
        .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
    }

    private func legendDot(color: Color, label: String) -> some View {
        HStack(spacing: 4) {
            Circle().fill(color).frame(width: 7, height: 7)
            Text(label).font(.caption2).foregroundStyle(Color(token: tokens.muted)).lineLimit(1)
        }
    }
}

private struct CoupleStatusPickerSheet: View {
    let currentKey: String
    let tokens: ThemeTokens
    let onPropose: (String, String?) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selected: String = "en_couple"
    @State private var customLabel = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    Text("Le nouveau statut est proposé à ton partenaire puis validé officiellement à deux.")
                        .font(.footnote)
                        .foregroundStyle(Color(token: tokens.muted))

                    ForEach(LovAndUpCatalogConstants.coupleStatuses, id: \.key) { item in
                        Button {
                            selected = item.key
                        } label: {
                            HStack {
                                Text(item.label)
                                    .font(.subheadline.weight(selected == item.key ? .semibold : .regular))
                                    .foregroundStyle(Color(token: tokens.ink))
                                Spacer()
                                if selected == item.key {
                                    Image(systemName: "checkmark.circle.fill")
                                        .foregroundStyle(Color(token: tokens.primary))
                                }
                            }
                            .padding(14)
                            .liquidGlassCard(tokens: tokens, cornerRadius: 16)
                        }
                        .buttonStyle(.plain)
                    }

                    TextField("Intitulé personnalisé (optionnel)", text: $customLabel)
                        .glassInput(tokens: tokens)

                    Button {
                        onPropose(selected, customLabel.isEmpty ? nil : customLabel)
                    } label: {
                        Text("Proposer ce statut")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                            .foregroundStyle(.white)
                    }
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Statut de notre couple")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Fermer") { dismiss() }
                }
            }
            .onAppear { selected = currentKey }
        }
    }
}
