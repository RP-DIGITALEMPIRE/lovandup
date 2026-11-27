// @lovandup-feature:coach
import SwiftUI
import UniformTypeIdentifiers
import LovAndUpCore

/// Écran Coach unifié iOS Liquid Glass :
/// 1) Tensions (5 statuts) avec navigation push iOS (`DisputeDetailView` + swipe-back),
///    double vision partenaire en lecture seule et validation mutuelle des réparations
/// 2) Analyseur WhatsApp (import `.txt` via `.fileImporter` iOS + analyse serveur `@lovandup/core`)
struct CoachView: View {
    @Bindable var session: AppSessionViewModel
    @Binding var showCreateDispute: Bool
    @Environment(\.screenMetrics) private var metrics

    @State private var subTab = 0 // 0: Tensions · 1: Analyseur WhatsApp
    @State private var showClosed = false

    var body: some View {
        let tokens = session.tokens
        let disputes = session.snapshot?.disputes ?? []
        let active = disputes.filter { $0.status.isActive }
        let closed = disputes.filter { !$0.status.isActive }
        let displayed = showClosed ? closed : active

        AdaptiveScrollContainer(spacing: 14) {
            SectionEyebrowHeader(eyebrow: "Médiation & Clarté", title: "Coach", tokens: tokens)

            Picker("Module", selection: $subTab) {
                Text("Tensions (\(active.count))").tag(0)
                Text("Analyseur WhatsApp").tag(1)
            }
            .pickerStyle(.segmented)

            if subTab == 0 {
                HStack(spacing: 8) {
                    filterPill("En cours (\(active.count))", selected: !showClosed, tokens: tokens) { showClosed = false }
                    filterPill("Clôturées (\(closed.count))", selected: showClosed, tokens: tokens) { showClosed = true }
                    Spacer()
                }

                if displayed.isEmpty {
                    EmptyStateGlassCard(
                        symbol: "hands.and.sparkles.fill",
                        title: showClosed ? "Aucune tension archivée" : "Ciel dégagé entre vous",
                        subtitle: showClosed
                            ? "Les sujets résolus ou abandonnés apparaîtront ici."
                            : "Si un frottement survient, utilise le bouton « + » pour poser le sujet sereinement.",
                        tokens: tokens
                    )
                } else {
                    ForEach(displayed) { dispute in
                        NavigationLink {
                            DisputeDetailView(disputeId: dispute.id, session: session)
                        } label: {
                            disputeSummaryCard(dispute: dispute, tokens: tokens)
                        }
                        .buttonStyle(.plain)
                    }
                }
            } else {
                WhatsAppAnalyzerGlassView(session: session)
            }
        }
        .refreshable { await session.refreshSnapshot() }
        .sheet(isPresented: $showCreateDispute) {
            NewDisputeSheet(tokens: tokens) { reason, tension, desc, loc in
                Task { await session.createDispute(reason: reason, tension: tension, description: desc, location: loc) }
                showCreateDispute = false
            }
            .presentationDetents([.large])
            .presentationCornerRadius(32)
        }
    }

    private func filterPill(_ label: String, selected: Bool, tokens: ThemeTokens, action: @escaping () -> Void) -> some View {
        Button(label, action: action)
            .font(.caption.weight(.semibold))
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(selected ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
            .foregroundStyle(selected ? .white : Color(token: tokens.ink))
    }

    private func disputeSummaryCard(dispute: Dispute, tokens: ThemeTokens) -> some View {
        let info = disputeStatusStyle(dispute.status, tokens: tokens)
        return VStack(alignment: .leading, spacing: 8) {
            HStack {
                StatusPill(label: info.0, tint: info.1)
                Spacer()
                StatusPill(label: "\(dispute.reason) · \(dispute.tension)/5", tint: Color(token: tokens.muted))
                Image(systemName: "chevron.right")
                    .font(.caption2.weight(.semibold))
                    .foregroundStyle(Color(token: tokens.muted))
            }
            Text(dispute.description)
                .font(.subheadline.weight(.medium))
                .foregroundStyle(Color(token: tokens.ink))
                .lineLimit(3)
                .multilineTextAlignment(.leading)
            HStack(spacing: 10) {
                Text(IOSDateHelper.formatShort(dispute.date))
                    .font(.caption2)
                    .foregroundStyle(Color(token: tokens.muted))
                if let loc = dispute.location, !loc.isEmpty {
                    Label(loc, systemImage: "mappin.and.ellipse")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.primary))
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(metrics.cardPadding)
        .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
    }
}

/// Vue détail d'une tension poussée sur le `NavigationStack` de Coach (geste swipe-back natif iOS).
struct DisputeDetailView: View {
    let disputeId: String
    @Bindable var session: AppSessionViewModel

    @Environment(\.dismiss) private var dismiss
    @State private var showVisionSheet = false
    @State private var showRepairSheet = false
    @State private var showAbandonConfirm = false

    var body: some View {
        let tokens = session.tokens
        let dispute = session.snapshot?.disputes.first(where: { $0.id == disputeId })
        let myId = session.user?.memberId
        let meName = session.activeMember?.name ?? "Moi"
        let partner = session.partnerMember
        let partnerName = partner?.name ?? "Partenaire"

        ZStack {
            LiquidGlassCanvasBackground(tokens: tokens)

            if let dispute {
                let isCreator = dispute.createdBy == myId
                let creatorName = isCreator ? meName : partnerName
                let otherName = isCreator ? partnerName : meName
                let otherKey = isCreator ? (partner?.id.rawValue ?? "sam") : (myId?.rawValue ?? "alex")
                let myKey = myId?.rawValue ?? "alex"
                let myVisionDone = isCreator || !(dispute.partnerVersions?[myKey] ?? "").isEmpty
                let myRepairDone = dispute.repairsReceived?[myKey] != nil
                let statusInfo = disputeStatusStyle(dispute.status, tokens: tokens)

                AdaptiveScrollContainer(spacing: 14) {
                    HStack {
                        StatusPill(label: statusInfo.0, tint: statusInfo.1)
                        Spacer()
                        StatusPill(label: "\(dispute.reason) · \(dispute.tension)/5", tint: Color(token: tokens.muted))
                    }

                    // Vision initiale du créateur (lecture seule)
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Vision de \(creatorName)")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.primary))
                        Text(dispute.description)
                            .font(.body)
                            .foregroundStyle(Color(token: tokens.ink))
                    }
                    .padding(16)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .liquidGlassCard(tokens: tokens, cornerRadius: 20)

                    // Vision complémentaire du partenaire (lecture seule)
                    if let partnerVision = dispute.partnerVersions?[otherKey], !partnerVision.isEmpty {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("Vision de \(otherName)")
                                .font(.caption.weight(.semibold))
                                .foregroundStyle(Color(token: tokens.accent))
                            Text(partnerVision)
                                .font(.body)
                                .foregroundStyle(Color(token: tokens.ink))
                        }
                        .padding(16)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .liquidGlassCard(tokens: tokens, cornerRadius: 20)
                    }

                    // Réparations validées
                    if let repairs = dispute.repairsReceived, !repairs.isEmpty {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("RÉPARATIONS VALIDÉES (\(repairs.count)/2)")
                                .font(.caption2.weight(.semibold))
                                .foregroundStyle(Color(token: tokens.success))
                            ForEach(Array(repairs.keys).sorted(), id: \.self) { key in
                                if let val = repairs[key] {
                                    let who = key == myKey ? meName : partnerName
                                    Text("\(who) : \(val.gestures.joined(separator: ", ")) — \(val.note)")
                                        .font(.footnote)
                                        .foregroundStyle(Color(token: tokens.ink))
                                }
                            }
                        }
                        .padding(16)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .liquidGlassCard(tokens: tokens, cornerRadius: 20)
                    }

                    if dispute.status.isActive {
                        VStack(spacing: 10) {
                            if !myVisionDone && dispute.status == .draft1 {
                                Button {
                                    showVisionSheet = true
                                } label: {
                                    Text("Poser ma vision")
                                        .font(.headline)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 14)
                                        .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                                        .foregroundStyle(.white)
                                }
                            } else if dispute.status == .draft2 {
                                Button {
                                    Task { await session.openDispute(id: dispute.id) }
                                } label: {
                                    Text("Ouvrir la résolution")
                                        .font(.headline)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 14)
                                        .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                                        .foregroundStyle(.white)
                                }
                            } else if !myRepairDone {
                                Button {
                                    showRepairSheet = true
                                } label: {
                                    Text("Valider la réparation reçue")
                                        .font(.headline)
                                        .frame(maxWidth: .infinity)
                                        .padding(.vertical, 14)
                                        .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                                        .foregroundStyle(.white)
                                }
                            }

                            Button("Abandonner ce sujet", role: .destructive) {
                                showAbandonConfirm = true
                            }
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.red.opacity(0.11), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                    }
                }
                .sheet(isPresented: $showVisionSheet) {
                    PartnerVisionSheet(creatorName: creatorName, creatorText: dispute.description, tokens: tokens) { vision in
                        Task { await session.addPartnerDisputeVision(id: dispute.id, vision: vision) }
                        showVisionSheet = false
                    }
                    .presentationDetents([.medium, .large])
                    .presentationCornerRadius(32)
                }
                .sheet(isPresented: $showRepairSheet) {
                    RepairValidationSheet(partnerName: partnerName, initialUnderstanding: dispute.understanding, tokens: tokens) { gestures, note, understanding in
                        Task { await session.validateDisputeRepair(id: dispute.id, gestures: gestures, note: note, understanding: understanding) }
                        showRepairSheet = false
                    }
                    .presentationDetents([.large])
                    .presentationCornerRadius(32)
                }
                .confirmationDialog("Abandonner ce sujet ?", isPresented: $showAbandonConfirm, titleVisibility: .visible) {
                    Button("Confirmer l'abandon", role: .destructive) {
                        Task {
                            await session.abandonDispute(id: dispute.id)
                            dismiss()
                        }
                    }
                    Button("Annuler", role: .cancel) {}
                }
            }
        }
        .navigationTitle("Suivi Coach")
        .navigationBarTitleDisplayMode(.inline)
    }
}

private func disputeStatusStyle(_ status: DisputeStatus, tokens: ThemeTokens) -> (String, Color) {
    switch status {
    case .draft1: return ("1/4 · Création 1", Color(token: tokens.accent))
    case .draft2: return ("2/4 · Visions posées", Color(token: tokens.accent))
    case .open: return ("3/4 · Tension ouverte", Color(token: tokens.primary))
    case .resolved: return ("4/4 · Résolue", Color(token: tokens.success))
    case .abandoned: return ("Abandonnée", Color(token: tokens.muted))
    }
}

private struct NewDisputeSheet: View {
    let tokens: ThemeTokens
    let onSubmit: (String, Int, String, String?) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var reason = "Communication"
    @State private var tension: Double = 3
    @State private var location = "À la maison"
    @State private var description = ""

    private var hasAbsoluteWord: Bool {
        let lower = description.lowercased()
        return ["toujours", "jamais", "tout le temps", "à chaque fois", "n'importe quoi"].contains { lower.contains($0) }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text("Motif")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.muted))
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(LovAndUpCatalogConstants.disputeReasons, id: \.id) { item in
                                Button(item.id) { reason = item.id }
                                    .font(.caption.weight(.semibold))
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(reason == item.id ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
                                    .foregroundStyle(reason == item.id ? .white : Color(token: tokens.ink))
                            }
                        }
                    }

                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text("Niveau de tension").font(.footnote.weight(.semibold))
                            Spacer()
                            Text("\(Int(tension))/5").font(.footnote.weight(.bold)).foregroundStyle(Color(token: tokens.primary))
                        }
                        Slider(value: $tension, in: 1...5, step: 1).tint(Color(token: tokens.primary))
                    }

                    Text("Lieu")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.muted))
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(LovAndUpCatalogConstants.disputeLocations, id: \.self) { loc in
                                Button(loc) { location = loc }
                                    .font(.caption.weight(.semibold))
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(location == loc ? Color(token: tokens.accent) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
                                    .foregroundStyle(location == loc ? .white : Color(token: tokens.ink))
                            }
                        }
                    }

                    TextField("Décris ton ressenti (« Je ressens... »)", text: $description, axis: .vertical)
                        .lineLimit(3...6)
                        .glassInput(tokens: tokens)

                    if hasAbsoluteWord {
                        Label("Astuce Coach : évite « toujours / jamais » et formule plutôt ton ressenti sur cette situation précise.", systemImage: "exclamationmark.triangle.fill")
                            .font(.caption)
                            .foregroundStyle(Color(token: tokens.accent))
                            .padding(12)
                            .background(Color(token: tokens.accent, opacity: 0.14), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }

                    Button {
                        onSubmit(reason, Int(tension), description, location)
                    } label: {
                        Text("Poser ce sujet avec calme")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                            .foregroundStyle(.white)
                    }
                    .disabled(description.trimmingCharacters(in: .whitespacesAndNewlines).count < 5)
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Nouveau sujet Coach")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
        }
    }
}

private struct PartnerVisionSheet: View {
    let creatorName: String
    let creatorText: String
    let tokens: ThemeTokens
    let onSubmit: (String) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var vision = ""

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 14) {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Vision de \(creatorName) (lecture seule)")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.primary))
                    Text(creatorText).font(.subheadline)
                }
                .padding(14)
                .frame(maxWidth: .infinity, alignment: .leading)
                .liquidGlassCard(tokens: tokens, cornerRadius: 16)

                TextField("Comment as-tu vécu ce moment ?", text: $vision, axis: .vertical)
                    .lineLimit(3...6)
                    .glassInput(tokens: tokens)

                Button {
                    onSubmit(vision)
                } label: {
                    Text("Enregistrer ma vision")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                        .foregroundStyle(.white)
                }
                .disabled(vision.trimmingCharacters(in: .whitespacesAndNewlines).count < 5)

                Spacer()
            }
            .padding(20)
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Ajouter ma vision")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
        }
    }
}

private struct RepairValidationSheet: View {
    let partnerName: String
    let initialUnderstanding: String
    let tokens: ThemeTokens
    let onSubmit: ([String], String, String?) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selectedGestures: Set<String> = ["Un câlin"]
    @State private var note = ""
    @State private var understanding = ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    Text("Quels gestes de \(partnerName) t'ont aidé à apaiser cette tension ? Dès que vous avez tous les deux validé, le sujet passe en Résolue.")
                        .font(.footnote)
                        .foregroundStyle(Color(token: tokens.muted))

                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(LovAndUpCatalogConstants.repairGestures, id: \.self) { g in
                                let active = selectedGestures.contains(g)
                                Button(g) {
                                    if active { selectedGestures.remove(g) } else { selectedGestures.insert(g) }
                                }
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 8)
                                .background(active ? Color(token: tokens.success) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
                                .foregroundStyle(active ? .white : Color(token: tokens.ink))
                            }
                        }
                    }

                    TextField("Ce qui a concrètement arrangé les choses", text: $note, axis: .vertical)
                        .lineLimit(2...5)
                        .glassInput(tokens: tokens)
                    TextField("Ce qu'on retient ensemble (optionnel)", text: $understanding, axis: .vertical)
                        .lineLimit(2...4)
                        .glassInput(tokens: tokens)

                    Button {
                        onSubmit(Array(selectedGestures), note, understanding.isEmpty ? nil : understanding)
                    } label: {
                        Text("Valider la réparation de mon côté")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                            .foregroundStyle(.white)
                    }
                    .disabled(selectedGestures.isEmpty || note.trimmingCharacters(in: .whitespacesAndNewlines).count < 5)
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Valider la réparation")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
            .onAppear { understanding = initialUnderstanding }
        }
    }
}

private struct WhatsAppAnalyzerGlassView: View {
    @Bindable var session: AppSessionViewModel
    @Environment(\.screenMetrics) private var metrics
    @State private var rawText = ""
    @State private var showFileImporter = false

    var body: some View {
        let tokens = session.tokens

        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 12) {
                Label("Analyseur de conversation WhatsApp", systemImage: "waveform.and.magnifyingglass")
                    .font(.headline)
                    .foregroundStyle(Color(token: tokens.ink))
                Text("Importe un export .txt WhatsApp (Fichiers iOS) ou colle un extrait : le moteur Coach de @lovandup/core analyse l'équilibre et propose des pistes concrètes.")
                    .font(.caption)
                    .foregroundStyle(Color(token: tokens.muted))

                HStack(spacing: 10) {
                    Button {
                        showFileImporter = true
                    } label: {
                        Label("Importer .txt", systemImage: "doc.badge.plus")
                            .font(.footnote.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(Color(token: tokens.primary, opacity: 0.14), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .foregroundStyle(Color(token: tokens.primary))
                    }

                    Button {
                        rawText = LovAndUpCatalogConstants.sampleWhatsAppText
                    } label: {
                        Label("Exemple", systemImage: "text.quote")
                            .font(.footnote.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(Color(token: tokens.paper, opacity: 0.72), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .foregroundStyle(Color(token: tokens.ink))
                    }
                }

                TextField("Colle ici un extrait WhatsApp...", text: $rawText, axis: .vertical)
                    .lineLimit(4...8)
                    .glassInput(tokens: tokens)

                Button {
                    Task { await session.analyzeWhatsAppChat(rawText) }
                } label: {
                    HStack(spacing: 8) {
                        if session.isAnalyzingChat { ProgressView().tint(.white) }
                        Text("Lancer l'analyse Coach")
                            .font(.subheadline.weight(.semibold))
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                    .foregroundStyle(.white)
                }
                .disabled(session.isAnalyzingChat || rawText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }
            .padding(metrics.cardPadding)
            .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)

            if let analysis = session.chatAnalysis {
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        Text(analysis.tone)
                            .font(.headline)
                            .foregroundStyle(Color(token: tokens.primary))
                        Spacer()
                        StatusPill(label: "\(analysis.toneScore)/100", tint: Color(token: tokens.primary))
                    }
                    Text(analysis.toneDescription)
                        .font(.caption)
                        .foregroundStyle(Color(token: tokens.muted))

                    if !analysis.shares.isEmpty {
                        Text("Répartition (\(analysis.meta.totalMessages) messages)")
                            .font(.caption.weight(.semibold))
                        ForEach(analysis.shares, id: \.name) { share in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(share.name).font(.caption.weight(.semibold))
                                    Spacer()
                                    Text("\(share.percentage)% (\(share.count) msgs)").font(.caption2)
                                }
                                ProgressView(value: Double(share.percentage) / 100.0)
                                    .tint(Color(token: tokens.primary))
                            }
                        }
                    }

                    if !analysis.actions.isEmpty {
                        Text("Pistes d'action recommandées")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.success))
                        ForEach(analysis.actions, id: \.title) { act in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(act.title).font(.subheadline.weight(.semibold))
                                Text(act.detail).font(.caption).foregroundStyle(Color(token: tokens.muted))
                            }
                            .padding(12)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(Color(token: tokens.paper, opacity: 0.65), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }
                    }
                }
                .padding(metrics.cardPadding)
                .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
            }
        }
        .fileImporter(isPresented: $showFileImporter, allowedContentTypes: [.plainText]) { result in
            if case .success(let url) = result {
                let accessed = url.startAccessingSecurityScopedResource()
                defer { if accessed { url.stopAccessingSecurityScopedResource() } }
                if let text = try? String(contentsOf: url, encoding: .utf8) {
                    rawText = text
                }
            }
        }
    }
}
