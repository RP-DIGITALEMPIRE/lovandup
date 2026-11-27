// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff

import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

public enum LovAndUpAPIError: LocalizedError, Sendable {
    case invalidURL
    case httpStatus(Int, String)
    case decodingFailed(String)

    public var errorDescription: String? {
        switch self {
        case .invalidURL:
            return "URL serveur invalide."
        case .httpStatus(_, let message):
            return message
        case .decodingFailed(let detail):
            return "Réponse inattendue du serveur (\(detail))."
        }
    }
}

private struct ErrorEnvelope: Decodable {
    let error: String?
}

public actor LovAndUpAPIClient {
    private let baseURL: URL
    private let session: URLSession
    private var bearerToken: String?

    public init(baseURL: URL, session: URLSession = .shared) {
        self.baseURL = baseURL
        self.session = session
    }

    public func setToken(_ token: String?) {
        self.bearerToken = token
    }

    public func currentToken() -> String? {
        bearerToken
    }

    public func streamURL(spaceId: String) -> URL? {
        guard let token = bearerToken else { return nil }
        var comps = URLComponents(url: baseURL.appendingPathComponent("api/v1/spaces/\(spaceId)/stream"), resolvingAgainstBaseURL: false)
        comps?.queryItems = [URLQueryItem(name: "token", value: token)]
        return comps?.url
    }

    private func send<Response: Decodable>(
        method: String,
        path: String,
        body: [String: Any]? = nil
    ) async throws -> Response {
        guard let url = URL(string: path, relativeTo: baseURL) else {
            throw LovAndUpAPIError.invalidURL
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token = bearerToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw LovAndUpAPIError.httpStatus(0, "Réponse réseau invalide.")
        }
        if !(200...299).contains(http.statusCode) {
            let envelope = try? JSONDecoder().decode(ErrorEnvelope.self, from: data)
            throw LovAndUpAPIError.httpStatus(http.statusCode, envelope?.error ?? "Erreur serveur (\(http.statusCode))")
        }
        do {
            return try JSONDecoder().decode(Response.self, from: data)
        } catch {
            throw LovAndUpAPIError.decodingFailed(error.localizedDescription)
        }
    }

    public func login(email: String, password: String) async throws -> AuthResponse {
        let res: AuthResponse = try await send(
            method: "POST",
            path: "/api/v1/auth/login",
            body: ["email": email, "password": password]
        )
        self.bearerToken = res.token
        return res
    }

    public func register(
        email: String,
        password: String,
        name: String,
        emoji: String = "compass",
        color: String = "#2A5648",
        loveLanguage: LoveLanguage = .temps,
        inviteCode: String? = nil
    ) async throws -> AuthResponse {
        var payload: [String: Any] = [
            "email": email,
            "password": password,
            "name": name,
            "emoji": emoji,
            "color": color,
            "loveLanguage": loveLanguage.rawValue,
            "kiffs": []
        ]
        if let inviteCode, !inviteCode.isEmpty {
            payload["inviteCode"] = inviteCode
        }
        let res: AuthResponse = try await send(method: "POST", path: "/api/v1/auth/register", body: payload)
        self.bearerToken = res.token
        return res
    }

    public func requestPasswordReset(email: String) async throws -> PasswordResetRequestResponse {
        try await send(method: "POST", path: "/api/v1/auth/password-reset/request", body: ["email": email])
    }

    public func confirmPasswordReset(email: String, code: String, newPassword: String) async throws -> BasicOkResponse {
        try await send(
            method: "POST",
            path: "/api/v1/auth/password-reset/confirm",
            body: ["email": email, "code": code, "newPassword": newPassword]
        )
    }

    public func fetchSnapshot(spaceId: String) async throws -> SpaceSnapshot {
        try await send(method: "GET", path: "/api/v1/spaces/\(spaceId)/snapshot")
    }

    public func upsertMood(spaceId: String, date: String, memberId: MemberId, checkin: MoodCheckin) async throws -> MoodEntry {
        try await send(
            method: "PUT",
            path: "/api/v1/spaces/\(spaceId)/moods",
            body: [
                "date": date,
                "memberId": memberId.rawValue,
                "checkin": [
                    "somatic": checkin.somatic,
                    "cognitive": checkin.cognitive,
                    "emotional": checkin.emotional.rawValue,
                    "relational": checkin.relational,
                    "need": checkin.need.rawValue
                ]
            ]
        )
    }

    public func updateTheme(spaceId: String, theme: ThemeId) async throws -> BasicOkResponse {
        try await send(
            method: "PUT",
            path: "/api/v1/spaces/\(spaceId)/theme",
            body: ["theme": theme.rawValue]
        )
    }

    public func me() async throws -> MeResponse {
        try await send(method: "GET", path: "/api/v1/auth/me")
    }

    public func checkInvite(code: String) async throws -> InviteCheckResponse {
        let clean = code.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        let encoded = clean.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? clean
        return try await send(method: "GET", path: "/api/v1/spaces/invite/\(encoded)")
    }

    public func updateMember(
        spaceId: String,
        memberId: MemberId,
        name: String? = nil,
        bio: String? = nil,
        emoji: String? = nil,
        color: String? = nil,
        loveLanguage: LoveLanguage? = nil,
        kiffs: [String]? = nil
    ) async throws -> Member {
        var payload: [String: Any] = [:]
        if let name { payload["name"] = name }
        if let bio { payload["bio"] = bio }
        if let emoji { payload["emoji"] = emoji }
        if let color { payload["color"] = color }
        if let loveLanguage { payload["loveLanguage"] = loveLanguage.rawValue }
        if let kiffs { payload["kiffs"] = kiffs }
        return try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\(spaceId)/members/\(memberId.rawValue)",
            body: payload
        )
    }

    public func updateCoupleStatus(spaceId: String, coupleStatus: CoupleStatusState) async throws -> SpaceRecord {
        let encoded = try JSONEncoder().encode(coupleStatus)
        let obj = try JSONSerialization.jsonObject(with: encoded)
        return try await send(
            method: "PUT",
            path: "/api/v1/spaces/\(spaceId)/couple-status",
            body: ["coupleStatus": obj]
        )
    }

    // MARK: - Moments (Storyline & Catégories personnalisées)

    public func createEvent(
        spaceId: String,
        title: String,
        date: String,
        category: String,
        description: String,
        image: String? = nil,
        location: EventLocation? = nil
    ) async throws -> StoryEvent {
        var payload: [String: Any] = [
            "title": title,
            "date": date,
            "category": category,
            "description": description
        ]
        if let image { payload["image"] = image }
        if let location {
            let locData = try JSONEncoder().encode(location)
            payload["location"] = try JSONSerialization.jsonObject(with: locData)
        }
        return try await send(method: "POST", path: "/api/v1/spaces/\(spaceId)/events", body: payload)
    }

    public func updateEvent(
        spaceId: String,
        eventId: String,
        title: String? = nil,
        date: String? = nil,
        category: String? = nil,
        description: String? = nil,
        image: String? = nil,
        location: EventLocation? = nil
    ) async throws -> StoryEvent {
        var payload: [String: Any] = [:]
        if let title { payload["title"] = title }
        if let date { payload["date"] = date }
        if let category { payload["category"] = category }
        if let description { payload["description"] = description }
        if let image { payload["image"] = image }
        if let location {
            let locData = try JSONEncoder().encode(location)
            payload["location"] = try JSONSerialization.jsonObject(with: locData)
        }
        return try await send(method: "PATCH", path: "/api/v1/spaces/\(spaceId)/events/\(eventId)", body: payload)
    }

    public func deleteEvent(spaceId: String, eventId: String) async throws -> BasicOkResponse {
        try await send(method: "DELETE", path: "/api/v1/spaces/\(spaceId)/events/\(eventId)")
    }

    public func createCustomCategory(spaceId: String, name: String, color: String) async throws -> CustomEventCategory {
        try await send(
            method: "POST",
            path: "/api/v1/spaces/\(spaceId)/custom-categories",
            body: ["name": name, "color": color]
        )
    }

    // MARK: - Douceur (Action ou Mot doux)

    public func createChallenge(
        spaceId: String,
        type: String,
        prompt: String,
        toId: MemberId,
        points: Int
    ) async throws -> TruthDareChallenge {
        try await send(
            method: "POST",
            path: "/api/v1/spaces/\(spaceId)/challenges",
            body: [
                "type": type,
                "prompt": prompt,
                "toId": toId.rawValue,
                "points": points
            ]
        )
    }

    public func answerChallenge(
        spaceId: String,
        challengeId: String,
        responseText: String? = nil,
        proofImage: String? = nil
    ) async throws -> TruthDareChallenge {
        var payload: [String: Any] = [:]
        if let responseText { payload["responseText"] = responseText }
        if let proofImage { payload["proofImage"] = proofImage }
        return try await send(
            method: "POST",
            path: "/api/v1/spaces/\(spaceId)/challenges/\(challengeId)/answer",
            body: payload
        )
    }

    public func validateChallenge(spaceId: String, challengeId: String, awardedPoints: Int) async throws -> TruthDareChallenge {
        try await send(
            method: "POST",
            path: "/api/v1/spaces/\(spaceId)/challenges/\(challengeId)/validate",
            body: ["awardedPoints": awardedPoints]
        )
    }

    public func requestChallengeComplement(spaceId: String, challengeId: String) async throws -> TruthDareChallenge {
        try await send(method: "POST", path: "/api/v1/spaces/\(spaceId)/challenges/\(challengeId)/complement", body: [:])
    }

    public func refuseChallenge(spaceId: String, challengeId: String) async throws -> TruthDareChallenge {
        try await send(method: "POST", path: "/api/v1/spaces/\(spaceId)/challenges/\(challengeId)/refuse", body: [:])
    }

    public func deleteChallenge(spaceId: String, challengeId: String) async throws -> BasicOkResponse {
        try await send(method: "DELETE", path: "/api/v1/spaces/\(spaceId)/challenges/\(challengeId)")
    }

    // MARK: - Offrir (Catalogue 1 500 coupons & Workflow partenaires)

    public func fetchCouponCatalog(
        category: CouponCategory? = nil,
        hotLevel: Int? = nil,
        search: String? = nil,
        random: Bool = false,
        limit: Int = 40,
        offset: Int = 0
    ) async throws -> CouponCatalogResponse {
        var params: [String] = []
        if let category { params.append("category=\(category.rawValue)") }
        if let hotLevel { params.append("hotLevel=\(hotLevel)") }
        if let search, !search.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            let trimmed = search.trimmingCharacters(in: .whitespacesAndNewlines)
            let encoded = trimmed.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? trimmed
            params.append("search=\(encoded)")
        }
        if random { params.append("random=1") }
        params.append("limit=\(limit)")
        params.append("offset=\(offset)")
        return try await send(method: "GET", path: "/api/v1/catalogs/coupons?\(params.joined(separator: "&"))")
    }

    public func offerCoupon(
        spaceId: String,
        templateId: String,
        toId: MemberId,
        proposedDate: String,
        note: String? = nil
    ) async throws -> OfferedCoupon {
        var payload: [String: Any] = [
            "templateId": templateId,
            "toId": toId.rawValue,
            "proposedDate": proposedDate
        ]
        if let note, !note.isEmpty { payload["note"] = note }
        return try await send(method: "POST", path: "/api/v1/spaces/\(spaceId)/coupons", body: payload)
    }

    public func respondCoupon(
        spaceId: String,
        couponId: String,
        action: String,
        newDate: String? = nil
    ) async throws -> OfferedCoupon {
        var payload: [String: Any] = ["action": action]
        if let newDate { payload["newDate"] = newDate }
        return try await send(method: "POST", path: "/api/v1/spaces/\(spaceId)/coupons/\(couponId)/respond", body: payload)
    }

    public func markCouponUsed(spaceId: String, couponId: String) async throws -> OfferedCoupon {
        try await send(method: "POST", path: "/api/v1/spaces/\(spaceId)/coupons/\(couponId)/use", body: [:])
    }

    public func deleteCoupon(spaceId: String, couponId: String) async throws -> BasicOkResponse {
        try await send(method: "DELETE", path: "/api/v1/spaces/\(spaceId)/coupons/\(couponId)")
    }

    // MARK: - Coach (Tensions 5 statuts & Analyseur WhatsApp serveur)

    public func createDispute(
        spaceId: String,
        reason: String,
        tension: Int,
        description: String,
        location: String? = nil
    ) async throws -> Dispute {
        var payload: [String: Any] = [
            "reason": reason,
            "tension": tension,
            "description": description
        ]
        if let location, !location.isEmpty { payload["location"] = location }
        return try await send(method: "POST", path: "/api/v1/spaces/\(spaceId)/disputes", body: payload)
    }

    public func addPartnerDisputeVision(spaceId: String, disputeId: String, vision: String) async throws -> Dispute {
        try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\(spaceId)/disputes/\(disputeId)",
            body: ["op": "partner_vision", "vision": vision]
        )
    }

    public func openDispute(spaceId: String, disputeId: String) async throws -> Dispute {
        try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\(spaceId)/disputes/\(disputeId)",
            body: ["op": "open"]
        )
    }

    public func validateDisputeRepair(
        spaceId: String,
        disputeId: String,
        gestures: [String],
        note: String,
        understanding: String? = nil
    ) async throws -> Dispute {
        var payload: [String: Any] = [
            "op": "validate_repair",
            "gestures": gestures,
            "note": note
        ]
        if let understanding, !understanding.isEmpty { payload["understanding"] = understanding }
        return try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\(spaceId)/disputes/\(disputeId)",
            body: payload
        )
    }

    public func abandonDispute(spaceId: String, disputeId: String) async throws -> Dispute {
        try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\(spaceId)/disputes/\(disputeId)",
            body: ["op": "abandon"]
        )
    }

    public func analyzeChat(rawText: String) async throws -> AdvisorAnalysis {
        try await send(method: "POST", path: "/api/v1/coach/analyze-chat", body: ["rawText": rawText])
    }
}
