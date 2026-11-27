// @lovandup-feature:offrir
import SwiftUI
import LovAndUpCore

/// Écran Offrir complet iOS Liquid Glass (1 500 coupons) :
/// - 500 Mignons · 500 Sortie · 500 Coquins (1 à 4 HOT) servis par `@lovandup/api`
/// - Tirage au sort + recherche + catalogue complet
/// - `DatePicker` graphique natif iOS pour proposer ou changer la date d'activation
/// - Cinématique complète : Offrir -> Accepter / Changer date / Refuser -> Marquer utilisé + Historique filtré
struct OffrirView: View {
    @Bindable var session: AppSessionViewModel
    @Environment(\.screenMetrics) private var metrics

    @State private var subTab = 0 // 0: Générer & Offrir · 1: Historique
    @State private var category: CouponCategory = .mignon
    @State private var hotLevel: Int? = nil
    @State private var searchText = ""
    @State private var historyFilter: OfferedCouponStatus? = nil

    @State private var offeringTemplate: CouponTemplate?
    @State private var changingDateCoupon: OfferedCoupon?
    @State private var refusingCoupon: OfferedCoupon?

    var body: some View {
        let tokens = session.tokens
        let myId = session.user?.memberId
        let me = session.activeMember
        let partner = session.partnerMember
        let allOffered = session.snapshot?.offeredCoupons ?? []
        let incoming = allOffered.filter { $0.toId == myId && $0.status == .pending }

        AdaptiveScrollContainer(spacing: 14) {
            SectionEyebrowHeader(eyebrow: "1 500 coupons complices", title: "Offrir", tokens: tokens)

            // Bandeau prioritaire : coupons reçus à valider
            if !incoming.isEmpty {
                VStack(alignment: .leading, spacing: 10) {
                    Text("À VALIDER (\(incoming.count))")
                        .font(.caption2.weight(.bold))
                        .foregroundStyle(Color(token: tokens.accent))

                    ForEach(incoming) { coupon in
                        incomingCouponCard(coupon: coupon, senderName: partner?.name ?? "Ton partenaire", tokens: tokens)
                    }
                }
            }

            Picker("Vue", selection: $subTab) {
                Text("Générer & Offrir").tag(0)
                Text("Historique (\(allOffered.count))").tag(1)
            }
            .pickerStyle(.segmented)

            if subTab == 0 {
                Picker("Catégorie", selection: $category) {
                    Text("Mignons").tag(CouponCategory.mignon)
                    Text("Sortie").tag(CouponCategory.sortie)
                    Text("Coquins").tag(CouponCategory.coquin)
                }
                .pickerStyle(.segmented)

                if category == .coquin {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            hotChip(label: "Tous (1-4 HOT)", selected: hotLevel == nil, tokens: tokens) { hotLevel = nil }
                            ForEach(1...4, id: \.self) { lvl in
                                hotChip(label: "\(lvl) HOT", selected: hotLevel == lvl, tokens: tokens) { hotLevel = lvl }
                            }
                        }
                    }
                }

                // Carte Tirage surprise
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("TIRAGE SURPRISE")
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(Color(token: tokens.primary))
                            Text("\(session.couponCatalogTotal) coupons disponibles")
                                .font(.caption)
                                .foregroundStyle(Color(token: tokens.muted))
                        }
                        Spacer()
                        Button {
                            Task { await session.drawRandomCoupon(category: category, hotLevel: hotLevel) }
                        } label: {
                            Label("Tirer au sort", systemImage: "shuffle")
                                .font(.footnote.weight(.semibold))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(Color(token: tokens.primary, opacity: 0.15), in: Capsule())
                                .foregroundStyle(Color(token: tokens.primary))
                        }
                    }

                    if let drawn = session.drawnCoupon {
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                Text(drawn.title)
                                    .font(.headline)
                                    .foregroundStyle(Color(token: tokens.ink))
                                Spacer()
                                StatusPill(
                                    label: "\(drawn.points) pts" + (drawn.hotLevel.map { " · \($0) HOT" } ?? ""),
                                    tint: Color(token: tokens.primary)
                                )
                            }
                            Text(drawn.description)
                                .font(.subheadline)
                                .foregroundStyle(Color(token: tokens.muted))
                            Button {
                                offeringTemplate = drawn
                            } label: {
                                Text("Offrir ce coupon à \(partner?.name ?? "mon partenaire")")
                                    .font(.subheadline.weight(.semibold))
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 12)
                                    .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                                    .foregroundStyle(.white)
                            }
                        }
                        .padding(14)
                        .background(Color(token: tokens.primary, opacity: 0.08), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                }
                .padding(metrics.cardPadding)
                .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)

                // Recherche
                HStack(spacing: 8) {
                    Image(systemName: "magnifyingglass")
                        .foregroundStyle(Color(token: tokens.muted))
                    TextField("Rechercher parmi les coupons...", text: $searchText)
                        .textInputAutocapitalization(.never)
                }
                .glassInput(tokens: tokens)

                if session.isLoadingCatalog {
                    ProgressView()
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 20)
                } else {
                    ForEach(session.couponCatalogItems) { tpl in
                        Button {
                            offeringTemplate = tpl
                            session.triggerHaptic(.light)
                        } label: {
                            VStack(alignment: .leading, spacing: 5) {
                                HStack(alignment: .top) {
                                    Text(tpl.title)
                                        .font(.subheadline.weight(.semibold))
                                        .foregroundStyle(Color(token: tokens.ink))
                                        .multilineTextAlignment(.leading)
                                    Spacer()
                                    StatusPill(
                                        label: "\(tpl.points) pts" + (tpl.hotLevel.map { " · \($0) HOT" } ?? ""),
                                        tint: Color(token: tokens.primary)
                                    )
                                }
                                Text(tpl.description)
                                    .font(.caption)
                                    .foregroundStyle(Color(token: tokens.muted))
                                    .multilineTextAlignment(.leading)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .padding(14)
                            .liquidGlassCard(tokens: tokens, cornerRadius: 18)
                        }
                        .buttonStyle(.plain)
                    }
                }
            } else {
                // Historique filtrable
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        hotChip(label: "Tous", selected: historyFilter == nil, tokens: tokens) { historyFilter = nil }
                        hotChip(label: "En attente", selected: historyFilter == .pending, tokens: tokens) { historyFilter = .pending }
                        hotChip(label: "Acceptés", selected: historyFilter == .accepted, tokens: tokens) { historyFilter = .accepted }
                        hotChip(label: "Utilisés", selected: historyFilter == .used, tokens: tokens) { historyFilter = .used }
                        hotChip(label: "Refusés", selected: historyFilter == .refused, tokens: tokens) { historyFilter = .refused }
                    }
                }

                let filtered = allOffered.filter { historyFilter == nil || $0.status == historyFilter }
                if filtered.isEmpty {
                    EmptyStateGlassCard(
                        symbol: "gift.fill",
                        title: "Aucun coupon dans ce filtre",
                        subtitle: "Tire au sort ou choisis un coupon dans la base de 1 500 idées.",
                        tokens: tokens
                    )
                } else {
                    ForEach(filtered) { item in
                        historyCouponCard(
                            coupon: item,
                            isMineSender: item.fromId == myId,
                            meName: me?.name ?? "Moi",
                            partnerName: partner?.name ?? "Partenaire",
                            tokens: tokens
                        )
                    }
                }
            }
        }
        .refreshable { await session.refreshSnapshot() }
        .task(id: "\(category.rawValue)-\(hotLevel ?? 0)-\(searchText)") {
            await session.loadCouponCatalog(category: category, hotLevel: hotLevel, search: searchText)
        }
        .onChange(of: category) { _, next in
            if next != .coquin { hotLevel = nil }
        }
        .sheet(item: $offeringTemplate) { tpl in
            OfferCouponDateSheet(template: tpl, partnerName: partner?.name ?? "ton partenaire", tokens: tokens) { iso, note in
                Task { await session.offerCoupon(templateId: tpl.id, proposedDate: iso, note: note) }
                offeringTemplate = nil
            }
            .presentationDetents([.large])
            .presentationCornerRadius(32)
        }
        .sheet(item: $changingDateCoupon) { coupon in
            ChangeCouponDateSheet(coupon: coupon, tokens: tokens) { newISO in
                Task { await session.respondCoupon(id: coupon.id, action: "accept_new_date", newDate: newISO) }
                changingDateCoupon = nil
            }
            .presentationDetents([.medium, .large])
            .presentationCornerRadius(32)
        }
        .confirmationDialog("Refuser ce coupon ?", isPresented: Binding(get: { refusingCoupon != nil }, set: { if !$0 { refusingCoupon = nil } }), titleVisibility: .visible) {
            Button("Refuser le coupon", role: .destructive) {
                if let c = refusingCoupon {
                    Task { await session.respondCoupon(id: c.id, action: "refuse") }
                }
                refusingCoupon = nil
            }
            Button("Annuler", role: .cancel) { refusingCoupon = nil }
        }
    }

    private func hotChip(label: String, selected: Bool, tokens: ThemeTokens, action: @escaping () -> Void) -> some View {
        Button(label, action: action)
            .font(.caption.weight(.semibold))
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(selected ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
            .foregroundStyle(selected ? .white : Color(token: tokens.ink))
    }

    private func incomingCouponCard(coupon: OfferedCoupon, senderName: String, tokens: ThemeTokens) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("Offert par \(senderName)")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Color(token: tokens.accent))
                Spacer()
                StatusPill(label: "\(coupon.points) pts", tint: Color(token: tokens.accent))
            }
            Text(coupon.title)
                .font(.headline)
                .foregroundStyle(Color(token: tokens.ink))
            Text(coupon.description)
                .font(.subheadline)
                .foregroundStyle(Color(token: tokens.muted))
            Text("Date proposée : \(IOSDateHelper.formatLong(coupon.proposedDate))")
                .font(.caption.weight(.semibold))
                .foregroundStyle(Color(token: tokens.primary))
            if let note = coupon.note, !note.isEmpty {
                Text("« \(note) »")
                    .font(.caption)
                    .foregroundStyle(Color(token: tokens.muted))
            }
            HStack(spacing: 8) {
                Button("Accepter") {
                    Task { await session.respondCoupon(id: coupon.id, action: "accept") }
                }
                .font(.footnote.weight(.semibold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 10)
                .background(Color(token: tokens.primary), in: Capsule())
                .foregroundStyle(.white)

                Button("Changer date") { changingDateCoupon = coupon }
                    .font(.footnote.weight(.semibold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                    .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                    .foregroundStyle(Color(token: tokens.primary))
            }
            Button("Refuser ce coupon", role: .destructive) { refusingCoupon = coupon }
                .font(.caption.weight(.semibold))
                .frame(maxWidth: .infinity)
                .padding(.top, 2)
        }
        .padding(metrics.cardPadding)
        .liquidGlassCard(tokens: tokens, cornerRadius: 20)
    }

    private func historyCouponCard(coupon: OfferedCoupon, isMineSender: Bool, meName: String, partnerName: String, tokens: ThemeTokens) -> some View {
        let info: (String, Color) = switch coupon.status {
        case .pending: ("En attente", Color(token: tokens.accent))
        case .accepted: ("Accepté", Color(token: tokens.primary))
        case .used: ("Utilisé", Color(token: tokens.success))
        case .refused: ("Refusé", .red)
        }
        let activeDate = coupon.acceptedDate ?? coupon.proposedDate

        return VStack(alignment: .leading, spacing: 8) {
            HStack {
                StatusPill(label: info.0, tint: info.1)
                Spacer()
                StatusPill(label: "\(coupon.points) pts" + (coupon.hotLevel.map { " · \($0) HOT" } ?? ""), tint: Color(token: tokens.muted))
            }
            Text(coupon.title)
                .font(.headline)
                .foregroundStyle(Color(token: tokens.ink))
            Text(coupon.description)
                .font(.caption)
                .foregroundStyle(Color(token: tokens.muted))
            Text((isMineSender ? "\(meName) -> \(partnerName)" : "\(partnerName) -> \(meName)") + " · \(IOSDateHelper.formatShort(activeDate))" + (coupon.dateChangedByPartner == true ? " (date ajustée)" : ""))
                .font(.caption2.weight(.semibold))
                .foregroundStyle(Color(token: tokens.primary))

            HStack {
                if coupon.status == .accepted {
                    Button {
                        Task { await session.markCouponUsed(id: coupon.id) }
                    } label: {
                        Label("Marquer utilisé", systemImage: "checkmark.circle.fill")
                            .font(.caption.weight(.semibold))
                            .padding(.horizontal, 12)
                            .padding(.vertical, 8)
                            .background(Color(token: tokens.success, opacity: 0.16), in: Capsule())
                            .foregroundStyle(Color(token: tokens.success))
                    }
                }
                Spacer()
                if isMineSender && coupon.status == .pending {
                    Button(role: .destructive) {
                        Task { await session.deleteCoupon(id: coupon.id) }
                    } label: {
                        Image(systemName: "trash")
                            .font(.footnote)
                            .foregroundStyle(Color(token: tokens.muted))
                    }
                }
            }
        }
        .padding(metrics.cardPadding)
        .liquidGlassCard(tokens: tokens, cornerRadius: 20)
    }
}

private struct OfferCouponDateSheet: View {
    let template: CouponTemplate
    let partnerName: String
    let tokens: ThemeTokens
    let onConfirm: (String, String?) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selectedDate = Calendar.current.date(byAdding: .day, value: 2, to: Date()) ?? Date()
    @State private var note = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text(template.title).font(.headline).foregroundStyle(Color(token: tokens.ink))
                        Text(template.description).font(.subheadline).foregroundStyle(Color(token: tokens.muted))
                        StatusPill(label: "\(template.points) points", tint: Color(token: tokens.primary))
                    }
                    .padding(14)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .liquidGlassCard(tokens: tokens, cornerRadius: 16)

                    DatePicker("Date d'activation proposée", selection: $selectedDate, displayedComponents: .date)
                        .datePickerStyle(.graphical)
                        .tint(Color(token: tokens.primary))
                        .padding(10)
                        .liquidGlassCard(tokens: tokens, cornerRadius: 18)

                    TextField("Petit mot complice (optionnel)", text: $note, axis: .vertical)
                        .lineLimit(2...4)
                        .glassInput(tokens: tokens)

                    Button {
                        onConfirm(IOSDateHelper.iso(from: selectedDate), note.isEmpty ? nil : note)
                    } label: {
                        Text("Offrir à \(partnerName)")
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
            .navigationTitle("Proposer ce coupon")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
        }
    }
}

private struct ChangeCouponDateSheet: View {
    let coupon: OfferedCoupon
    let tokens: ThemeTokens
    let onConfirm: (String) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var newDate = Date()

    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                Text("Choisis la date qui t'arrange pour « \(coupon.title) »")
                    .font(.subheadline)
                    .foregroundStyle(Color(token: tokens.muted))
                    .multilineTextAlignment(.center)
                DatePicker("Nouvelle date", selection: $newDate, displayedComponents: .date)
                    .datePickerStyle(.graphical)
                    .tint(Color(token: tokens.primary))
                Button {
                    onConfirm(IOSDateHelper.iso(from: newDate))
                } label: {
                    Text("Accepter avec cette date")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                        .foregroundStyle(.white)
                }
            }
            .padding(20)
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Changer la date")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
            .onAppear {
                newDate = IOSDateHelper.date(fromISO: coupon.proposedDate) ?? Date()
            }
        }
    }
}
