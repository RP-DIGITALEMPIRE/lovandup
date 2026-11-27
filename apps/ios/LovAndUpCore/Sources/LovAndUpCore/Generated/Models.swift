// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff

import Foundation

public enum MemberId: String, Codable, CaseIterable, Sendable, Identifiable {
    case alex
    case sam
    case charlie

    public var id: String { rawValue }
}

public enum RelationMode: String, Codable, Sendable {
    case couple
    case trouple
}

public enum LoveLanguage: String, Codable, CaseIterable, Sendable {
    case mots
    case temps
    case cadeaux
    case services
    case toucher

    public var label: String {
        switch self {
        case .mots: return "Mots valorisants"
        case .temps: return "Moments de qualité"
        case .cadeaux: return "Petits présents"
        case .services: return "Services rendus"
        case .toucher: return "Contact physique"
        }
    }
}

public enum EmotionalColor: String, Codable, CaseIterable, Sendable, Identifiable {
    case accable
    case triste
    case irritable
    case stresse
    case neutre
    case serein
    case reconnaissant
    case joyeux
    case euphorique

    public var id: String { rawValue }

    public var label: String {
        switch self {
        case .accable: return "Accablé"
        case .triste: return "Triste"
        case .irritable: return "Irritable"
        case .stresse: return "Stressé"
        case .neutre: return "Neutre"
        case .serein: return "Serein"
        case .reconnaissant: return "Reconnaissant"
        case .joyeux: return "Joyeux"
        case .euphorique: return "Euphorique"
        }
    }
}

public enum IntentionalNeed: String, Codable, CaseIterable, Sendable, Identifiable {
    case reconfort
    case tendresse
    case legerete
    case calme
    case savoure

    public var id: String { rawValue }

    public var label: String {
        switch self {
        case .reconfort: return "Réconfort / Écoute"
        case .tendresse: return "Tendresse / Contact"
        case .legerete: return "Légèreté / Fun"
        case .calme: return "Calme / Espace"
        case .savoure: return "Rien, je savoure"
        }
    }
}

public struct Member: Codable, Equatable, Sendable, Identifiable {
    public let id: MemberId
    public var name: String
    public var emoji: String
    public var color: String
    public var loveLanguage: LoveLanguage
    public var kiffs: [String]
    public var email: String?
    public var birthDate: String?
    public var bio: String?
    public var joinedAt: String?

    public init(
        id: MemberId,
        name: String,
        emoji: String,
        color: String,
        loveLanguage: LoveLanguage,
        kiffs: [String] = [],
        email: String? = nil,
        birthDate: String? = nil,
        bio: String? = nil,
        joinedAt: String? = nil
    ) {
        self.id = id
        self.name = name
        self.emoji = emoji
        self.color = color
        self.loveLanguage = loveLanguage
        self.kiffs = kiffs
        self.email = email
        self.birthDate = birthDate
        self.bio = bio
        self.joinedAt = joinedAt
    }
}

public struct MoodCheckin: Codable, Equatable, Sendable {
    public var somatic: Int
    public var cognitive: Int
    public var emotional: EmotionalColor
    public var relational: Int
    public var need: IntentionalNeed

    public init(somatic: Int, cognitive: Int, emotional: EmotionalColor, relational: Int, need: IntentionalNeed) {
        self.somatic = somatic
        self.cognitive = cognitive
        self.emotional = emotional
        self.relational = relational
        self.need = need
    }
}

public struct MoodEntry: Codable, Equatable, Sendable, Identifiable {
    public let date: String
    public let memberId: MemberId
    public let personal: Int
    public let relation: Int
    public let tag: String
    public let checkin: MoodCheckin?

    public var id: String { "\(date)_\(memberId.rawValue)" }
}

public struct EventLocation: Codable, Equatable, Sendable {
    public let place: String?
    public let city: String?
    public let country: String?
    public let lat: Double?
    public let lng: Double?

    public init(place: String? = nil, city: String? = nil, country: String? = nil, lat: Double? = nil, lng: Double? = nil) {
        self.place = place
        self.city = city
        self.country = country
        self.lat = lat
        self.lng = lng
    }
}

public struct StoryEvent: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let title: String
    public let date: String
    public let category: String
    public let description: String
    public let image: String?
    public let location: EventLocation?
}

public struct CustomEventCategory: Codable, Equatable, Sendable {
    public let name: String
    public let color: String
}

public enum TruthDareChallengeStatus: String, Codable, Sendable {
    case pendingAnswer = "pending_answer"
    case pendingValidation = "pending_validation"
    case validated
    case refused
}

public struct TruthDareChallenge: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let type: String
    public let prompt: String
    public let fromId: MemberId
    public let toId: MemberId
    public let createdAt: String
    public let status: TruthDareChallengeStatus
    public let responseText: String?
    public let proofImage: String?
    public let answeredAt: String?
    public let validatedAt: String?
    public let points: Int
    public let awardedPoints: Int?
}

public enum CouponCategory: String, Codable, CaseIterable, Sendable, Identifiable {
    case mignon
    case sortie
    case coquin

    public var id: String { rawValue }
}

public enum OfferedCouponStatus: String, Codable, Sendable {
    case pending
    case accepted
    case refused
    case used
}

public struct OfferedCoupon: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let templateId: String
    public let category: CouponCategory
    public let hotLevel: Int?
    public let title: String
    public let description: String
    public let points: Int
    public let fromId: MemberId
    public let toId: MemberId
    public let proposedDate: String
    public let acceptedDate: String?
    public let dateChangedByPartner: Bool?
    public let note: String?
    public let status: OfferedCouponStatus
    public let createdAt: String
    public let respondedAt: String?
    public let usedAt: String?
}

public enum DisputeStatus: String, Codable, Sendable {
    case draft1 = "draft_1"
    case draft2 = "draft_2"
    case open
    case resolved
    case abandoned

    public var isActive: Bool {
        self == .draft1 || self == .draft2 || self == .open
    }
}

public struct CouponTemplate: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let category: CouponCategory
    public let hotLevel: Int?
    public let title: String
    public let description: String
    public let points: Int
}

public struct CouponCatalogResponse: Codable, Equatable, Sendable {
    public let total: Int
    public let items: [CouponTemplate]
}

public struct ReceivedRepairValidation: Codable, Equatable, Sendable {
    public let gestures: [String]
    public let note: String
    public let validatedAt: String
}

public struct Dispute: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let date: String
    public let location: String?
    public let reason: String
    public let tension: Int
    public let description: String
    public let createdBy: MemberId
    public let partnerVersions: [String: String]?
    public let repairsReceived: [String: ReceivedRepairValidation]?
    public let status: DisputeStatus
    public let understanding: String
    public let resolvedAt: String?
    public let abandonedAt: String?
    public let abandonedBy: MemberId?
}

public struct ParticipantShare: Codable, Equatable, Sendable {
    public let name: String
    public let count: Int
    public let wordCount: Int
    public let percentage: Int
}

public struct FrictionTopic: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let topic: String
    public let iconKey: String
    public let frequency: Int
    public let description: String
}

public struct NuggetQuote: Codable, Equatable, Sendable {
    public let sender: String
    public let quote: String
    public let tag: String
}

public struct ActionAdvice: Codable, Equatable, Sendable {
    public let title: String
    public let detail: String
    public let priority: String
}

public struct AdvisorAnalysisMeta: Codable, Equatable, Sendable {
    public let totalMessages: Int
    public let cleanedItems: Int
    public let startDate: String?
    public let endDate: String?
    public let engine: String
}

public struct AdvisorAnalysis: Codable, Equatable, Sendable {
    public let meta: AdvisorAnalysisMeta
    public let shares: [ParticipantShare]
    public let tone: String
    public let toneScore: Int
    public let toneDescription: String
    public let frictions: [FrictionTopic]
    public let nuggets: [NuggetQuote]
    public let actions: [ActionAdvice]
}

public struct InviteCheckResponse: Codable, Equatable, Sendable {
    public let status: String
    public let spaceId: String?
    public let spaceName: String?
    public let remaining: Int?
    public let capacity: Int?
}

public struct MeResponse: Codable, Equatable, Sendable {
    public let user: ApiUserSession
    public let snapshot: SpaceSnapshot
}

public struct ConfirmedCoupleStatus: Codable, Equatable, Sendable {
    public let status: String
    public let customLabel: String?
    public let confirmedAt: String
    public let proposedBy: MemberId
    public let approvedBy: [MemberId]

    public init(status: String, customLabel: String? = nil, confirmedAt: String, proposedBy: MemberId, approvedBy: [MemberId]) {
        self.status = status
        self.customLabel = customLabel
        self.confirmedAt = confirmedAt
        self.proposedBy = proposedBy
        self.approvedBy = approvedBy
    }
}

public struct PendingCoupleStatus: Codable, Equatable, Sendable {
    public let status: String
    public let customLabel: String?
    public let proposedBy: MemberId
    public let proposedAt: String
    public let approvedBy: [MemberId]

    public init(status: String, customLabel: String? = nil, proposedBy: MemberId, proposedAt: String, approvedBy: [MemberId]) {
        self.status = status
        self.customLabel = customLabel
        self.proposedBy = proposedBy
        self.proposedAt = proposedAt
        self.approvedBy = approvedBy
    }
}

public struct CoupleStatusState: Codable, Equatable, Sendable {
    public let confirmed: ConfirmedCoupleStatus?
    public let pending: PendingCoupleStatus?

    public init(confirmed: ConfirmedCoupleStatus? = nil, pending: PendingCoupleStatus? = nil) {
        self.confirmed = confirmed
        self.pending = pending
    }
}

public struct SpaceRecord: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let inviteCode: String
    public let mode: RelationMode
    public let startDate: String
    public let createdAt: String
    public let joinedMemberIds: [MemberId]
    public let members: [String: Member]
    public let coupleStatus: CoupleStatusState?
}

public struct SpaceSnapshot: Codable, Equatable, Sendable {
    public let space: SpaceRecord
    public let theme: ThemeId
    public let moods: [MoodEntry]
    public let events: [StoryEvent]
    public let customEventCategories: [CustomEventCategory]
    public let disputes: [Dispute]
    public let truthDareChallenges: [TruthDareChallenge]
    public let offeredCoupons: [OfferedCoupon]
    public let updatedAt: String
}

public struct ApiUserSession: Codable, Equatable, Sendable, Identifiable {
    public let id: String
    public let email: String
    public let spaceId: String
    public let memberId: MemberId
    public let name: String
    public let emoji: String
}

public struct AuthResponse: Codable, Equatable, Sendable {
    public let token: String
    public let user: ApiUserSession
    public let snapshot: SpaceSnapshot
}

public struct PasswordResetRequestResponse: Codable, Equatable, Sendable {
    public let ok: Bool
    public let accountName: String
    public let devCode: String?
}

public struct BasicOkResponse: Codable, Equatable, Sendable {
    public let ok: Bool
}

public struct RealtimeSpaceEvent: Codable, Equatable, Sendable {
    public let type: String
    public let spaceId: String
    public let reason: String?
    public let updatedAt: String
}
