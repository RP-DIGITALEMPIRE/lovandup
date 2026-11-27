// @lovandup-feature:douceur
import SwiftUI
import PhotosUI
import LovAndUpCore

/// Écran Douceur complet iOS Liquid Glass (Action ou Mot doux) :
/// - Scoreboard du couple + filtres À traiter / En attente / Terminées
/// - Création avec points max (2..100) et inspirations rapides
/// - Réponse + preuve photo via SwiftUI `PhotosPicker` natif (zéro permission bibliothèque)
/// - Validation discrétionnaire `ceil(max/2)..max`, demande de complément ou refus (0 pt)
struct DouceurView: View {
    @Bindable var session: AppSessionViewModel
    @Binding var showCreateSheet: Bool
    @Environment(\.screenMetrics) private var metrics

    enum Filter: Int, CaseIterable, Identifiable {
        case toHandle = 0
        case waiting = 1
        case done = 2
        var id: Int { rawValue }
    }

    @State private var filter: Filter = .toHandle
    @State private var answeringTarget: TruthDareChallenge?
    @State private var validatingTarget: TruthDareChallenge?
    @State private var deletingTarget: TruthDareChallenge?

    var body: some View {
        let tokens = session.tokens
        let myId = session.user?.memberId
        let me = session.activeMember
        let partner = session.partnerMember
        let all = session.snapshot?.truthDareChallenges ?? []

        let myPts = all.filter { $0.toId == myId && $0.status == .validated }.reduce(0) { $0 + ($1.awardedPoints ?? $1.points) }
        let partnerPts = all.filter { $0.toId == partner?.id && $0.status == .validated }.reduce(0) { $0 + ($1.awardedPoints ?? $1.points) }

        let toHandle = all.filter {
            ($0.toId == myId && $0.status == .pendingAnswer) ||
            ($0.fromId == myId && $0.status == .pendingValidation)
        }
        let waiting = all.filter { $0.fromId == myId && $0.status == .pendingAnswer }
        let completed = all.filter { $0.status == .validated || $0.status == .refused }
        let displayed: [TruthDareChallenge] = switch filter {
        case .toHandle: toHandle
        case .waiting: waiting
        case .done: completed
        }

        AdaptiveScrollContainer(spacing: 14) {
            SectionEyebrowHeader(eyebrow: "Action ou Mot doux", title: "Douceur", tokens: tokens)

            // Scoreboard couple
            HStack {
                HStack(spacing: 10) {
                    MemberAvatarBadge(avatarId: me?.emoji, colorHex: me?.color, size: 38)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(me?.name ?? "Moi")
                            .font(.caption)
                            .foregroundStyle(Color(token: tokens.muted))
                        Text("\(myPts) pts")
                            .font(.headline.weight(.bold))
                            .foregroundStyle(Color(token: tokens.primary))
                    }
                }
                Spacer()
                Image(systemName: "trophy.fill")
                    .foregroundStyle(Color(token: tokens.accent))
                Spacer()
                HStack(spacing: 10) {
                    VStack(alignment: .trailing, spacing: 2) {
                        Text(partner?.name ?? "Partenaire")
                            .font(.caption)
                            .foregroundStyle(Color(token: tokens.muted))
                        Text("\(partnerPts) pts")
                            .font(.headline.weight(.bold))
                            .foregroundStyle(Color(token: tokens.accent))
                    }
                    MemberAvatarBadge(avatarId: partner?.emoji, colorHex: partner?.color, size: 38)
                }
            }
            .padding(metrics.cardPadding)
            .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)

            // Bouton principal d'envoi dans la vue (en plus du `+` dans la toolbar iOS)
            Button {
                showCreateSheet = true
                session.triggerHaptic(.light)
            } label: {
                Label("Demander une douceur à \(partner?.name ?? "mon partenaire")", systemImage: "plus.circle.fill")
                    .font(.subheadline.weight(.semibold))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 13)
                    .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .foregroundStyle(.white)
            }

            Picker("Filtre", selection: $filter) {
                Text("À traiter (\(toHandle.count))").tag(Filter.toHandle)
                Text("En attente (\(waiting.count))").tag(Filter.waiting)
                Text("Terminées (\(completed.count))").tag(Filter.done)
            }
            .pickerStyle(.segmented)

            if displayed.isEmpty {
                EmptyStateGlassCard(
                    symbol: "sparkles",
                    title: filter == .toHandle ? "Rien à traiter pour l'instant" : (filter == .waiting ? "Aucune demande en attente" : "Aucun historique Douceur"),
                    subtitle: "Envoie une Action ou un Mot doux avec des points en jeu pour entretenir la complicité.",
                    tokens: tokens
                )
            } else {
                ForEach(displayed) { item in
                    challengeCard(
                        item: item,
                        isMineSender: item.fromId == myId,
                        senderName: item.fromId == myId ? (me?.name ?? "Moi") : (partner?.name ?? "Partenaire"),
                        receiverName: item.toId == myId ? (me?.name ?? "Moi") : (partner?.name ?? "Partenaire"),
                        tokens: tokens
                    )
                }
            }
        }
        .refreshable { await session.refreshSnapshot() }
        .sheet(isPresented: $showCreateSheet) {
            CreateChallengeSheet(partnerName: partner?.name ?? "ton partenaire", tokens: tokens) { type, prompt, pts in
                Task { await session.createChallenge(type: type, prompt: prompt, points: pts) }
                showCreateSheet = false
            }
            .presentationDetents([.large])
            .presentationCornerRadius(32)
        }
        .sheet(item: $answeringTarget) { target in
            AnswerChallengeSheet(challenge: target, tokens: tokens) { text, photo in
                Task { await session.answerChallenge(id: target.id, responseText: text, proofImage: photo) }
                answeringTarget = nil
            }
            .presentationDetents([.large])
            .presentationCornerRadius(32)
        }
        .sheet(item: $validatingTarget) { target in
            ValidateChallengeSheet(challenge: target, partnerName: partner?.name ?? "ton partenaire", tokens: tokens) { pts in
                Task { await session.validateChallenge(id: target.id, awardedPoints: pts) }
                validatingTarget = nil
            } onComplement: {
                Task { await session.requestChallengeComplement(id: target.id) }
                validatingTarget = nil
            } onRefuse: {
                Task { await session.refuseChallenge(id: target.id) }
                validatingTarget = nil
            }
            .presentationDetents([.large])
            .presentationCornerRadius(32)
        }
        .confirmationDialog("Supprimer cette demande ?", isPresented: Binding(get: { deletingTarget != nil }, set: { if !$0 { deletingTarget = nil } }), titleVisibility: .visible) {
            Button("Supprimer", role: .destructive) {
                if let target = deletingTarget {
                    Task { await session.deleteChallenge(id: target.id) }
                }
                deletingTarget = nil
            }
            Button("Annuler", role: .cancel) { deletingTarget = nil }
        }
    }

    private func challengeCard(
        item: TruthDareChallenge,
        isMineSender: Bool,
        senderName: String,
        receiverName: String,
        tokens: ThemeTokens
    ) -> some View {
        let statusInfo: (String, Color) = switch item.status {
        case .pendingAnswer: ("En attente de réponse", Color(token: tokens.accent))
        case .pendingValidation: ("À valider", Color(token: tokens.primary))
        case .validated: ("Validée · +\(item.awardedPoints ?? item.points) pts", Color(token: tokens.success))
        case .refused: ("Refusée · 0 pt", .red)
        }

        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                StatusPill(label: item.type == "action" ? "Action" : "Mot doux", tint: Color(token: tokens.primary))
                StatusPill(label: "Max \(item.points) pts", tint: Color(token: tokens.muted))
                Spacer()
                StatusPill(label: statusInfo.0, tint: statusInfo.1)
            }

            Text("\(senderName) -> \(receiverName) · \(IOSDateHelper.formatDayMonth(item.createdAt))")
                .font(.caption2)
                .foregroundStyle(Color(token: tokens.muted))

            Text(item.prompt)
                .font(.headline)
                .foregroundStyle(Color(token: tokens.ink))

            if let response = item.responseText, !response.isEmpty {
                VStack(alignment: .leading, spacing: 4) {
                    Text("Réponse de \(receiverName)")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.primary))
                    Text(response)
                        .font(.subheadline)
                        .foregroundStyle(Color(token: tokens.ink))
                }
                .padding(12)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color(token: tokens.paper, opacity: 0.65), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            }

            Base64PhotoView(dataURL: item.proofImage, height: 180)

            HStack {
                if !isMineSender && item.status == .pendingAnswer {
                    Button {
                        answeringTarget = item
                    } label: {
                        Label("Répondre / Preuve", systemImage: "paperplane.fill")
                            .font(.footnote.weight(.semibold))
                            .padding(.horizontal, 14)
                            .padding(.vertical, 10)
                            .background(Color(token: tokens.primary), in: Capsule())
                            .foregroundStyle(.white)
                    }
                } else if isMineSender && item.status == .pendingValidation {
                    Button {
                        validatingTarget = item
                    } label: {
                        Label("Évaluer & attribuer les points", systemImage: "checkmark.seal.fill")
                            .font(.footnote.weight(.semibold))
                            .padding(.horizontal, 14)
                            .padding(.vertical, 10)
                            .background(Color(token: tokens.primary), in: Capsule())
                            .foregroundStyle(.white)
                    }
                }
                Spacer()
                if isMineSender && item.status == .pendingAnswer {
                    Button(role: .destructive) {
                        deletingTarget = item
                    } label: {
                        Image(systemName: "trash")
                            .font(.footnote)
                            .foregroundStyle(Color(token: tokens.muted))
                            .padding(8)
                    }
                }
            }
        }
        .padding(metrics.cardPadding)
        .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
    }
}

private struct CreateChallengeSheet: View {
    let partnerName: String
    let tokens: ThemeTokens
    let onSubmit: (String, String, Int) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var typeIndex = 0
    @State private var prompt = ""
    @State private var points: Double = 20

    var body: some View {
        let maxPts = Int(points.rounded())
        let minPts = max(1, Int(ceil(Double(maxPts) / 2.0)))
        let ideas = typeIndex == 0 ? LovAndUpCatalogConstants.douceurActionIdeas : LovAndUpCatalogConstants.douceurMotIdeas

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Picker("Type", selection: $typeIndex) {
                        Text("Action").tag(0)
                        Text("Mot doux").tag(1)
                    }
                    .pickerStyle(.segmented)

                    TextField(typeIndex == 0 ? "Quelle action souhaites-tu ?" : "Quel mot doux souhaites-tu ?", text: $prompt, axis: .vertical)
                        .lineLimit(3...6)
                        .glassInput(tokens: tokens)

                    Text("Inspirations rapides")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.muted))
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(ideas, id: \.self) { idea in
                                Button(idea) { prompt = idea }
                                    .font(.caption.weight(.medium))
                                    .lineLimit(1)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(Color(token: tokens.primary, opacity: 0.12), in: Capsule())
                                    .foregroundStyle(Color(token: tokens.primary))
                            }
                        }
                    }

                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text("Points max en jeu")
                                .font(.footnote.weight(.semibold))
                            Spacer()
                            Text("\(maxPts) pts (validation \(minPts)..\(maxPts))")
                                .font(.caption.weight(.bold))
                                .foregroundStyle(Color(token: tokens.primary))
                        }
                        Slider(value: $points, in: 2...100, step: 1)
                            .tint(Color(token: tokens.primary))
                    }

                    Button {
                        onSubmit(typeIndex == 0 ? "action" : "verite", prompt, maxPts)
                    } label: {
                        Text("Envoyer à \(partnerName)")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                            .foregroundStyle(.white)
                    }
                    .disabled(prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Nouvelle douceur")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
        }
    }
}

private struct AnswerChallengeSheet: View {
    let challenge: TruthDareChallenge
    let tokens: ThemeTokens
    let onSubmit: (String?, String?) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var responseText = ""
    @State private var proofImage: String?
    @State private var pickerItem: PhotosPickerItem?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text(challenge.prompt)
                        .font(.headline)
                        .foregroundStyle(Color(token: tokens.ink))

                    TextField("Ta réponse ou ton mot doux...", text: $responseText, axis: .vertical)
                        .lineLimit(3...6)
                        .glassInput(tokens: tokens)

                    HStack(spacing: 12) {
                        PhotosPicker(selection: $pickerItem, matching: .images) {
                            Label(proofImage == nil ? "Ajouter une photo preuve" : "Changer la photo", systemImage: "photo.badge.plus")
                                .font(.footnote.weight(.semibold))
                                .padding(.horizontal, 14)
                                .padding(.vertical, 10)
                                .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                                .foregroundStyle(Color(token: tokens.primary))
                        }
                        if proofImage != nil {
                            Button("Retirer", role: .destructive) { proofImage = nil }
                                .font(.footnote.weight(.semibold))
                        }
                    }

                    Base64PhotoView(dataURL: proofImage, height: 200)
                    if let meta = IOSMediaHelper.describeCompressedDataURL(proofImage) {
                        Text("Photo compressée localement · \(meta)")
                            .font(.caption2)
                            .foregroundStyle(Color(token: tokens.muted))
                    }

                    Button {
                        onSubmit(responseText.isEmpty ? nil : responseText, proofImage)
                    } label: {
                        Text("Envoyer pour validation")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                            .foregroundStyle(.white)
                    }
                    .disabled(responseText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && proofImage == nil)
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Répondre")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
            .onAppear {
                responseText = challenge.responseText ?? ""
                proofImage = challenge.proofImage
            }
            .onChange(of: pickerItem) { _, next in
                guard let next else { return }
                Task {
                    if let data = try? await next.loadTransferable(type: Data.self) {
                        let compressed = await Task.detached(priority: .userInitiated) {
                            IOSMediaHelper.compressToDataURL(imageData: data)
                        }.value
                        proofImage = compressed
                    }
                }
            }
        }
    }
}

private struct ValidateChallengeSheet: View {
    let challenge: TruthDareChallenge
    let partnerName: String
    let tokens: ThemeTokens
    let onValidate: (Int) -> Void
    let onComplement: () -> Void
    let onRefuse: () -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selectedPts: Double = 10

    var body: some View {
        let minPts = max(1, Int(ceil(Double(challenge.points) / 2.0)))
        let maxPts = challenge.points

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text(challenge.prompt)
                        .font(.subheadline)
                        .foregroundStyle(Color(token: tokens.muted))

                    if let resp = challenge.responseText, !resp.isEmpty {
                        Text(resp)
                            .font(.body)
                            .padding(14)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .liquidGlassCard(tokens: tokens, cornerRadius: 16)
                    }

                    Base64PhotoView(dataURL: challenge.proofImage, height: 220)

                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text("Points attribués (\(minPts) à \(maxPts))")
                                .font(.footnote.weight(.semibold))
                            Spacer()
                            Text("\(Int(selectedPts.rounded())) pts")
                                .font(.headline.weight(.bold))
                                .foregroundStyle(Color(token: tokens.primary))
                        }
                        if maxPts > minPts {
                            Slider(value: $selectedPts, in: Double(minPts)...Double(maxPts), step: 1)
                                .tint(Color(token: tokens.primary))
                        }
                    }

                    Button {
                        onValidate(Int(selectedPts.rounded()))
                    } label: {
                        Label("Valider avec \(Int(selectedPts.rounded())) points", systemImage: "checkmark.circle.fill")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                            .foregroundStyle(.white)
                    }

                    HStack(spacing: 10) {
                        Button("Complément") { onComplement() }
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color(token: tokens.primary, opacity: 0.14), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .foregroundStyle(Color(token: tokens.primary))

                        Button("Refuser (0 pt)", role: .destructive) { onRefuse() }
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 12)
                            .background(Color.red.opacity(0.12), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                    }
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Réponse de \(partnerName)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
            .onAppear { selectedPts = Double(challenge.points) }
        }
    }
}
