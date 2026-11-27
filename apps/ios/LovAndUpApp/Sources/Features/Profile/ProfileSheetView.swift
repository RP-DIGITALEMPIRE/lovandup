// @lovandup-feature:profile
import SwiftUI
import LovAndUpCore

/// Feuille modale Profil iOS Liquid Glass complète :
/// - Édition du profil membre (prénom, bio, 12 emblèmes, langage d'amour, kiffs)
/// - Code invitation avec copie 1-tap (`UIPasteboard`) et `ShareLink` natif iOS
/// - Sélecteur des 4 thèmes Apple Liquid Glass synchronisés depuis `@lovandup/core`
/// - Réglage URL serveur LAN & confirmation iOS (`.confirmationDialog`) pour déconnexion
struct ProfileSheetView: View {
    @Bindable var session: AppSessionViewModel
    @Environment(\.dismiss) private var dismiss

    @State private var name = ""
    @State private var bio = ""
    @State private var emoji = "compass"
    @State private var loveLanguage: LoveLanguage = .temps
    @State private var kiffsText = ""
    @State private var serverURL = ""
    @State private var showLogoutConfirm = false

    var body: some View {
        let tokens = session.tokens

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    // Carte identité
                    HStack(spacing: 14) {
                        MemberAvatarBadge(avatarId: emoji, colorHex: session.activeMember?.color, size: 52)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(session.activeMember?.name ?? "Utilisateur")
                                .font(.headline)
                                .foregroundStyle(Color(token: tokens.ink))
                            Text(session.user?.email ?? "")
                                .font(.caption)
                                .foregroundStyle(Color(token: tokens.muted))
                        }
                        Spacer()
                        StatusPill(
                            label: session.isRealtimeConnected ? "Temps réel actif" : "Reconnexion...",
                            tint: session.isRealtimeConnected ? Color(token: tokens.success) : Color(token: tokens.muted)
                        )
                    }
                    .padding(16)
                    .liquidGlassCard(tokens: tokens, cornerRadius: 20)

                    // Code invitation + Copier + ShareLink natif iOS
                    if let code = session.snapshot?.space.inviteCode {
                        HStack {
                            VStack(alignment: .leading, spacing: 4) {
                                Text("CODE D'INVITATION COUPLE")
                                    .font(.caption2.weight(.semibold))
                                    .foregroundStyle(Color(token: tokens.muted))
                                Text(code)
                                    .font(.title3.monospaced().weight(.bold))
                                    .foregroundStyle(Color(token: tokens.primary))
                            }
                            Spacer()
                            Button {
                                IOSMediaHelper.copyToClipboard(code)
                                session.showToast("Code \(code) copié")
                                session.triggerHaptic(.light)
                            } label: {
                                Image(systemName: "doc.on.doc")
                                    .font(.footnote.weight(.semibold))
                                    .padding(9)
                                    .background(Color(token: tokens.primary, opacity: 0.14), in: Circle())
                                    .foregroundStyle(Color(token: tokens.primary))
                            }
                            ShareLink(item: "Rejoins notre espace lov&Up avec le code : \(code)") {
                                Label("Partager", systemImage: "square.and.arrow.up")
                                    .font(.footnote.weight(.semibold))
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                                    .foregroundStyle(Color(token: tokens.primary))
                            }
                        }
                        .padding(16)
                        .liquidGlassCard(tokens: tokens, cornerRadius: 20)
                    }

                    // Édition du profil
                    VStack(alignment: .leading, spacing: 12) {
                        Text("MON PROFIL")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.primary))

                        TextField("Prénom", text: $name)
                            .glassInput(tokens: tokens)
                        TextField("Bio / petit mot", text: $bio)
                            .glassInput(tokens: tokens)
                        TextField("Mes kiffs (séparés par des virgules)", text: $kiffsText)
                            .glassInput(tokens: tokens)

                        Text("Emblème")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.muted))
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(LovAndUpCatalogConstants.avatarOptions, id: \.id) { opt in
                                    Button {
                                        emoji = opt.id
                                    } label: {
                                        Label(opt.label, systemImage: opt.symbol)
                                            .font(.caption.weight(.semibold))
                                            .padding(.horizontal, 10)
                                            .padding(.vertical, 7)
                                            .background(emoji == opt.id ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.7), in: Capsule())
                                            .foregroundStyle(emoji == opt.id ? .white : Color(token: tokens.ink))
                                    }
                                }
                            }
                        }

                        Text("Langage d'amour")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.muted))
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(LoveLanguage.allCases, id: \.rawValue) { lang in
                                    Button(lang.label) { loveLanguage = lang }
                                        .font(.caption.weight(.semibold))
                                        .padding(.horizontal, 10)
                                        .padding(.vertical, 7)
                                        .background(loveLanguage == lang ? Color(token: tokens.accent) : Color(token: tokens.paper, opacity: 0.7), in: Capsule())
                                        .foregroundStyle(loveLanguage == lang ? .white : Color(token: tokens.ink))
                                }
                            }
                        }

                        Button {
                            let kiffs = kiffsText
                                .split(separator: ",")
                                .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
                                .filter { !$0.isEmpty }
                            Task {
                                await session.updateMemberProfile(name: name, bio: bio, emoji: emoji, loveLanguage: loveLanguage, kiffs: kiffs)
                            }
                        } label: {
                            Text("Enregistrer mon profil")
                                .font(.subheadline.weight(.semibold))
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 13)
                                .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                                .foregroundStyle(.white)
                        }
                    }
                    .padding(16)
                    .liquidGlassCard(tokens: tokens, cornerRadius: 20)

                    // Sélecteur des 4 thèmes Liquid Glass
                    VStack(alignment: .leading, spacing: 10) {
                        Text("AMBIANCE APPLE LIQUID GLASS")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.primary))

                        ForEach(LovAndUpThemeRegistry.all) { item in
                            Button {
                                Task { await session.selectTheme(item.id) }
                            } label: {
                                HStack {
                                    Circle()
                                        .fill(Color(token: item.primary))
                                        .frame(width: 24, height: 24)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(item.label)
                                            .font(.subheadline.weight(.semibold))
                                            .foregroundStyle(Color(token: tokens.ink))
                                        Text(item.subtitle)
                                            .font(.caption)
                                            .foregroundStyle(Color(token: tokens.muted))
                                    }
                                    Spacer()
                                    if session.activeTheme == item.id {
                                        Image(systemName: "checkmark.circle.fill")
                                            .foregroundStyle(Color(token: tokens.primary))
                                    }
                                }
                                .padding(14)
                                .liquidGlassCard(tokens: tokens, cornerRadius: 18)
                            }
                            .buttonStyle(.plain)
                        }
                    }

                    // Serveur API
                    VStack(alignment: .leading, spacing: 8) {
                        Text("SERVEUR API")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.muted))
                        HStack(spacing: 8) {
                            TextField("http://127.0.0.1:4000", text: $serverURL)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                                .glassInput(tokens: tokens)
                            Button("OK") {
                                Task { await session.updateApiBaseURL(serverURL) }
                            }
                            .font(.footnote.weight(.semibold))
                            .padding(.horizontal, 14)
                            .padding(.vertical, 12)
                            .background(Color(token: tokens.primary, opacity: 0.14), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .foregroundStyle(Color(token: tokens.primary))
                        }
                    }

                    Button(role: .destructive) {
                        showLogoutConfirm = true
                    } label: {
                        Text("Se déconnecter")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color.red.opacity(0.12), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    }
                    .confirmationDialog("Se déconnecter de lov&Up ?", isPresented: $showLogoutConfirm, titleVisibility: .visible) {
                        Button("Se déconnecter", role: .destructive) {
                            session.logout()
                            dismiss()
                        }
                        Button("Annuler", role: .cancel) {}
                    }
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Profil & Ambiance")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Fermer") { dismiss() }
                }
            }
            .onAppear {
                let m = session.activeMember
                name = m?.name ?? ""
                bio = m?.bio ?? ""
                emoji = m?.emoji ?? "compass"
                loveLanguage = m?.loveLanguage ?? .temps
                kiffsText = (m?.kiffs ?? []).joined(separator: ", ")
                serverURL = session.apiBaseURLString
            }
        }
    }
}
