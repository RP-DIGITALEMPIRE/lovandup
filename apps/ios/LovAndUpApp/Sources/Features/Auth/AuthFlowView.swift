// @lovandup-feature:auth
import SwiftUI
import LovAndUpCore

/// Parcours d'authentification natif Apple Liquid Glass :
/// - Connexion rapide (avec raccourcis démo Raphaël & Hortense)
/// - Création d'espace ou adhésion par code d'invitation vérifié en direct
/// - Réinitialisation de mot de passe 3 étapes (OTP 6 chiffres)
/// - Sélecteur de serveur API (Simulateur 127.0.0.1 vs Wi-Fi LAN pour iPhone physique)
struct AuthFlowView: View {
    @Bindable var session: AppSessionViewModel
    @Environment(\.screenMetrics) private var metrics

    enum Mode: String, CaseIterable, Identifiable {
        case login = "Connexion"
        case register = "Rejoindre"
        case reset = "Oubli MDP"
        var id: String { rawValue }
    }

    @State private var mode: Mode = .login
    @State private var email = "raphael@lovandup.app"
    @State private var password = "Lov&Up#2026"
    @State private var showPassword = false
    @State private var name = ""
    @State private var avatarId = "compass"
    @State private var loveLanguage: LoveLanguage = .temps
    @State private var inviteCode = ""
    @State private var inviteStatusText: String?

    @State private var otpCode = ""
    @State private var newPassword = ""
    @State private var resetStep = 1
    @State private var devOtpHint: String?
    @State private var infoBanner: String?

    @State private var showServerConfig = false
    @State private var serverURLInput = ""

    var body: some View {
        let tokens = session.tokens

        ZStack {
            LiquidGlassCanvasBackground(tokens: tokens)

            AdaptiveScrollContainer(spacing: 18) {
                HStack(alignment: .center) {
                    HStack(spacing: 10) {
                        Image(systemName: "heart.text.square.fill")
                            .font(.system(size: metrics.tier == .compactSE ? 32 : 38, weight: .semibold))
                            .foregroundStyle(Color(token: tokens.primary))
                        VStack(alignment: .leading, spacing: 2) {
                            Text(LovAndUpContract.brandName)
                                .font(.system(size: metrics.heroTitleSize, weight: .semibold, design: .rounded))
                                .foregroundStyle(Color(token: tokens.ink))
                            Text("Le pouls de votre relation")
                                .font(.caption)
                                .foregroundStyle(Color(token: tokens.muted))
                        }
                    }
                    Spacer()
                    Button {
                        serverURLInput = session.apiBaseURLString
                        withAnimation(.spring(response: 0.3, dampingFraction: 0.8)) {
                            showServerConfig.toggle()
                        }
                    } label: {
                        Image(systemName: "server.rack")
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundStyle(showServerConfig ? Color(token: tokens.primary) : Color(token: tokens.muted))
                            .frame(width: 38, height: 38)
                            .background(.ultraThinMaterial, in: Circle())
                    }
                }
                .padding(.top, metrics.tier == .compactSE ? 10 : 22)

                if showServerConfig {
                    VStack(alignment: .leading, spacing: 10) {
                        Text("SERVEUR BACKEND UNIFIÉ")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.primary))
                        TextField("http://127.0.0.1:4000", text: $serverURLInput)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .glassInput(tokens: tokens)
                        HStack(spacing: 8) {
                            Button("Simulateur") { serverURLInput = "http://127.0.0.1:4000" }
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                            Button("Wi-Fi LAN") { serverURLInput = "http://192.168.1.22:4000" }
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 10)
                                .padding(.vertical, 6)
                                .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                            Spacer()
                            Button("Appliquer") {
                                Task {
                                    await session.updateApiBaseURL(serverURLInput)
                                    showServerConfig = false
                                }
                            }
                            .font(.footnote.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.primary))
                        }
                    }
                    .padding(metrics.cardPadding)
                    .liquidGlassCard(tokens: tokens, cornerRadius: 20)
                }

                Picker("Mode", selection: $mode) {
                    ForEach(Mode.allCases) { item in
                        Text(item.rawValue).tag(item)
                    }
                }
                .pickerStyle(.segmented)

                VStack(alignment: .leading, spacing: 14) {
                    if mode == .login {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("Accès rapide démo (Raphaël & Hortense)")
                                .font(.caption)
                                .foregroundStyle(Color(token: tokens.muted))
                            HStack(spacing: 8) {
                                Button("Raphaël") {
                                    email = "raphael@lovandup.app"
                                    password = "Lov&Up#2026"
                                }
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 7)
                                .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                                .foregroundStyle(Color(token: tokens.primary))

                                Button("Hortense") {
                                    email = "hortense@lovandup.app"
                                    password = "Lov&Up#2026"
                                }
                                .font(.caption.weight(.semibold))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 7)
                                .background(Color(token: tokens.accent, opacity: 0.16), in: Capsule())
                                .foregroundStyle(Color(token: tokens.accent))
                            }
                        }
                    }

                    if mode == .register {
                        TextField("Ton prénom", text: $name)
                            .glassInput(tokens: tokens)

                        HStack(spacing: 8) {
                            TextField("Code d'invitation (optionnel)", text: $inviteCode)
                                .textInputAutocapitalization(.characters)
                                .autocorrectionDisabled()
                                .glassInput(tokens: tokens)
                            Button("Vérifier") {
                                Task { await verifyInvite() }
                            }
                            .font(.footnote.weight(.semibold))
                            .padding(.horizontal, 12)
                            .padding(.vertical, 12)
                            .background(Color(token: tokens.primary, opacity: 0.14), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                            .foregroundStyle(Color(token: tokens.primary))
                        }

                        if let inviteStatusText {
                            Text(inviteStatusText)
                                .font(.caption.weight(.medium))
                                .foregroundStyle(inviteStatusText.hasPrefix("Valide") ? Color(token: tokens.success) : .red)
                        }

                        Text("Emblème")
                            .font(.caption.weight(.semibold))
                            .foregroundStyle(Color(token: tokens.muted))
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(LovAndUpCatalogConstants.avatarOptions, id: \.id) { opt in
                                    Button {
                                        avatarId = opt.id
                                    } label: {
                                        Label(opt.label, systemImage: opt.symbol)
                                            .font(.caption.weight(.semibold))
                                            .padding(.horizontal, 10)
                                            .padding(.vertical, 7)
                                            .background(avatarId == opt.id ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.7), in: Capsule())
                                            .foregroundStyle(avatarId == opt.id ? .white : Color(token: tokens.ink))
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
                    }

                    TextField("Adresse e-mail", text: $email)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.emailAddress)
                        .autocorrectionDisabled()
                        .glassInput(tokens: tokens)

                    if mode != .reset {
                        HStack {
                            if showPassword {
                                TextField("Mot de passe", text: $password)
                                    .textInputAutocapitalization(.never)
                                    .autocorrectionDisabled()
                            } else {
                                SecureField("Mot de passe", text: $password)
                            }
                            Button {
                                showPassword.toggle()
                            } label: {
                                Image(systemName: showPassword ? "eye.slash" : "eye")
                                    .foregroundStyle(Color(token: tokens.muted))
                            }
                        }
                        .glassInput(tokens: tokens)
                    } else if resetStep == 2 {
                        if let devOtpHint {
                            Text("Code de test local : \(devOtpHint)")
                                .font(.caption.weight(.semibold))
                                .foregroundStyle(Color(token: tokens.primary))
                        }
                        TextField("Code OTP (6 chiffres)", text: $otpCode)
                            .keyboardType(.numberPad)
                            .glassInput(tokens: tokens)
                        SecureField("Nouveau mot de passe (6+ car.)", text: $newPassword)
                            .glassInput(tokens: tokens)
                    }

                    if let err = session.errorMessage {
                        Text(err)
                            .font(.footnote.weight(.medium))
                            .foregroundStyle(.red)
                    }
                    if let info = infoBanner {
                        Text(info)
                            .font(.footnote.weight(.medium))
                            .foregroundStyle(Color(token: tokens.success))
                    }

                    Button {
                        Task { await submit() }
                    } label: {
                        HStack(spacing: 8) {
                            if session.isLoading { ProgressView().tint(.white) }
                            Text(primaryButtonTitle)
                                .font(.headline)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 15)
                        .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                        .foregroundStyle(.white)
                    }
                    .disabled(session.isLoading)
                }
                .padding(metrics.cardPadding)
                .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
            }
        }
    }

    private var primaryButtonTitle: String {
        switch mode {
        case .login: return "Se connecter"
        case .register: return inviteCode.isEmpty ? "Créer notre espace couple" : "Rejoindre mon partenaire"
        case .reset: return resetStep == 1 ? "Recevoir le code OTP" : "Valider le nouveau mot de passe"
        }
    }

    private func verifyInvite() async {
        guard inviteCode.count >= 4 else { return }
        do {
            let res = try await session.checkInvite(code: inviteCode)
            switch res.status {
            case "valid": inviteStatusText = "Valide · \(res.spaceName ?? "Espace ouvert")"
            case "full": inviteStatusText = "Cet espace couple est déjà au complet."
            default: inviteStatusText = "Code introuvable."
            }
        } catch {
            inviteStatusText = error.localizedDescription
        }
    }

    private func submit() async {
        infoBanner = nil
        switch mode {
        case .login:
            await session.login(email: email, password: password)
        case .register:
            await session.register(
                email: email,
                password: password,
                name: name,
                emoji: avatarId,
                loveLanguage: loveLanguage,
                inviteCode: inviteCode.isEmpty ? nil : inviteCode
            )
        case .reset:
            do {
                if resetStep == 1 {
                    let res = try await session.requestPasswordReset(email: email)
                    devOtpHint = res.devCode
                    resetStep = 2
                    infoBanner = "Code envoyé pour \(res.accountName)."
                } else {
                    try await session.confirmPasswordReset(email: email, code: otpCode, newPassword: newPassword)
                    infoBanner = "Mot de passe mis à jour. Tu peux te connecter."
                    password = newPassword
                    resetStep = 1
                    mode = .login
                }
            } catch {
                session.errorMessage = error.localizedDescription
            }
        }
    }
}
