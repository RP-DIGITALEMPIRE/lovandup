#!/usr/bin/env node
/**
 * Générateur déterministe multi-plateformes lov&Up (`npm run sync:contracts`).
 *
 * Lit la source de vérité unique `@lovandup/core` (thèmes, onglets, feature flags,
 * identifiants d'avatars, version de contrat) et émet simultanément :
 *  1. Spécification OpenAPI 3.1 (`packages/api-contract/generated/openapi.json`)
 *  2. Client TypeScript typé + SSE (`packages/api-contract/generated/ts/client.ts`)
 *  3. Code natif Swift 6 (`apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/*.swift`)
 *  4. Code natif Kotlin (`apps/android/core-contract/src/main/java/com/lovandup/core/generated/*.kt`)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AVATAR_IDS,
  BRAND,
  CANONICAL_TABS,
  DEFAULT_TAB,
  DEFAULT_THEME,
  ENABLE_TROUPLE,
  IMAGE_UPLOAD_POLICY,
  STATE_VERSION,
  THEMES,
} from '../../core/dist/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../..');

export const CONTRACT_VERSION = '2.0.0';

/** Empreinte SHA-256 du contrat courant : vérifiée par `npm run check:parity`. */
export function computeContractHash() {
  const payload = JSON.stringify({
    contractVersion: CONTRACT_VERSION,
    stateVersion: STATE_VERSION,
    brand: BRAND.name,
    enableTrouple: ENABLE_TROUPLE,
    defaultTab: DEFAULT_TAB,
    defaultTheme: DEFAULT_THEME,
    avatars: AVATAR_IDS,
    tabs: CANONICAL_TABS,
    mediaPolicy: IMAGE_UPLOAD_POLICY,
    themes: THEMES.map((t) => ({ id: t.id, label: t.label, palette: t.palette })),
  });
  return crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
}

function hexToRgbComponents(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return { r, g, b };
}

function hexToKotlinArgb(hex) {
  return `0xFF${hex.replace('#', '').toUpperCase()}L`;
}

function writeOut(relPath, content) {
  const full = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
  return relPath;
}

function buildOpenApiSpec(hash) {
  return JSON.stringify(
    {
      openapi: '3.1.0',
      info: {
        title: `${BRAND.name} Unified Multi-Platform API`,
        version: CONTRACT_VERSION,
        description: `Contrat REST + SSE partagé entre Web App, iOS (SwiftUI) et Android (Jetpack Compose). Hash: ${hash}`,
      },
      servers: [
        { url: 'http://localhost:4000', description: 'Développement local (macOS / Web / Simulateur iOS)' },
        { url: 'http://10.0.2.2:4000', description: 'Émulateur Android Studio' },
      ],
      paths: {
        '/api/v1/health': { get: { summary: 'Santé du serveur & version de contrat' } },
        '/api/v1/meta/contract': { get: { summary: 'Métadonnées de contrat, feature flags, thèmes et onglets canoniques' } },
        '/api/v1/auth/register': { post: { summary: 'Création compte + nouvel espace ou adhésion via code invitation' } },
        '/api/v1/auth/login': { post: { summary: 'Connexion email + mot de passe -> JWT + snapshot espace' } },
        '/api/v1/auth/me': { get: { summary: 'Session courante + snapshot complet de l’espace' } },
        '/api/v1/auth/password-reset/request': { post: { summary: 'Étape 1 reset mot de passe (génération OTP 6 chiffres)' } },
        '/api/v1/auth/password-reset/confirm': { post: { summary: 'Étape 2 reset mot de passe (vérification OTP + nouveau mot de passe)' } },
        '/api/v1/spaces/invite/{code}': { get: { summary: 'Vérification d’un code d’invitation avant inscription' } },
        '/api/v1/spaces/{spaceId}/snapshot': { get: { summary: 'Hydratation complète de l’espace couple' } },
        '/api/v1/spaces/{spaceId}/stream': { get: { summary: 'Flux temps réel SSE (events: connected, space.updated)' } },
        '/api/v1/spaces/{spaceId}/theme': { put: { summary: 'Persiste le thème actif de l’utilisateur / espace' } },
        '/api/v1/spaces/{spaceId}/members/{memberId}': { patch: { summary: 'Met à jour le profil du membre connecté' } },
        '/api/v1/spaces/{spaceId}/couple-status': { put: { summary: 'Met à jour le statut du couple (proposition / confirmation)' } },
        '/api/v1/spaces/{spaceId}/moods': {
          get: { summary: 'Liste des entrées météo 5 axes' },
          put: { summary: 'Enregistre la météo du jour (scoring calculé serveur via @lovandup/core)' },
        },
        '/api/v1/spaces/{spaceId}/events': {
          get: { summary: 'Liste des souvenirs Storyline' },
          post: { summary: 'Crée un souvenir' },
        },
        '/api/v1/spaces/{spaceId}/events/{eventId}': {
          patch: { summary: 'Modifie un souvenir' },
          delete: { summary: 'Supprime un souvenir' },
        },
        '/api/v1/spaces/{spaceId}/custom-categories': {
          post: { summary: 'Ajoute une catégorie personnalisée de souvenirs' },
        },
        '/api/v1/spaces/{spaceId}/challenges': {
          get: { summary: 'Liste les cartes Douceur (Action ou Mot doux)' },
          post: { summary: 'Crée une nouvelle demande Douceur' },
        },
        '/api/v1/spaces/{spaceId}/challenges/{challengeId}/answer': { post: { summary: 'Soumet une réponse ou preuve photo' } },
        '/api/v1/spaces/{spaceId}/challenges/{challengeId}/validate': { post: { summary: 'Valide avec points compris entre ceil(max/2) et max' } },
        '/api/v1/spaces/{spaceId}/challenges/{challengeId}/complement': { post: { summary: 'Demande un complément au partenaire' } },
        '/api/v1/spaces/{spaceId}/challenges/{challengeId}/refuse': { post: { summary: 'Refuse la réponse (0 point)' } },
        '/api/v1/catalogs/coupons': { get: { summary: 'Consulte ou tire au sort parmi les 1 500 coupons officiels' } },
        '/api/v1/spaces/{spaceId}/coupons': {
          get: { summary: 'Historique complet des coupons offerts / reçus' },
          post: { summary: 'Offre un coupon avec proposition de date' },
        },
        '/api/v1/spaces/{spaceId}/coupons/{couponId}/respond': { post: { summary: 'Accepter, accepter avec nouvelle date ou refuser un coupon' } },
        '/api/v1/spaces/{spaceId}/coupons/{couponId}/use': { post: { summary: 'Marque un coupon accepté comme utilisé' } },
        '/api/v1/spaces/{spaceId}/disputes': {
          get: { summary: 'Liste des tensions Coach (cycle 5 statuts)' },
          post: { summary: 'Crée une tension (draft_1)' },
        },
        '/api/v1/spaces/{spaceId}/disputes/{disputeId}': { patch: { summary: 'Met à jour vision partenaire, ouverture, réparations ou abandon' } },
        '/api/v1/coach/analyze-chat': { post: { summary: 'Analyse une conversation WhatsApp via @lovandup/core' } },
      },
    },
    null,
    2,
  );
}

function buildTsClient(hash) {
  return `/**
 * AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
 * Contrat v${CONTRACT_VERSION} · Hash: ${hash}
 */
import type {
  AdvisorAnalysis,
  CoupleStatusState,
  CouponCategory,
  CouponHotLevel,
  CouponTemplate,
  CustomEventCategory,
  Dispute,
  DisputeReason,
  Member,
  MemberId,
  MoodCheckin,
  MoodEntry,
  OfferedCoupon,
  PlannedEvent,
  QuizQuestion,
  RelationMode,
  SpaceRecord,
  StoryEvent,
  ThemeId,
  TruthDareChallenge,
} from '@lovandup/core';

export const CONTRACT_VERSION = '${CONTRACT_VERSION}' as const;
export const CONTRACT_HASH = '${hash}' as const;

export interface ApiUserSession {
  id: string;
  email: string;
  spaceId: string;
  memberId: MemberId;
  name: string;
  emoji: string;
}

export interface SpaceSnapshotDTO {
  space: SpaceRecord;
  theme: ThemeId;
  moods: MoodEntry[];
  events: StoryEvent[];
  customEventCategories: CustomEventCategory[];
  disputes: Dispute[];
  plannedEvents: PlannedEvent[];
  quizQuestions: QuizQuestion[];
  truthDareChallenges: TruthDareChallenge[];
  offeredCoupons: OfferedCoupon[];
  updatedAt: string;
}

export interface AuthResponseDTO {
  token: string;
  user: ApiUserSession;
  snapshot: SpaceSnapshotDTO;
}

export interface RealtimeEventDTO {
  type: 'connected' | 'space.updated';
  spaceId: string;
  reason?: string;
  updatedAt: string;
}

export class LovAndUpApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl = '') {
    this.baseUrl = baseUrl.replace(/\\/$/, '');
  }

  setToken(token: string | null) {
    this.token = token;
  }

  getToken(): string | null {
    return this.token;
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (this.token) headers.Authorization = \`Bearer \${this.token}\`;

    const res = await fetch(\`\${this.baseUrl}\${path}\`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || \`Erreur API (\${res.status})\`);
    }
    return data as T;
  }

  health() {
    return this.request<{ ok: boolean; contractVersion: string; contractHash: string }>('GET', '/api/v1/health');
  }

  login(email: string, password: string) {
    return this.request<AuthResponseDTO>('POST', '/api/v1/auth/login', { email, password });
  }

  register(input: {
    email: string;
    password: string;
    name: string;
    emoji: string;
    color: string;
    loveLanguage: Member['loveLanguage'];
    kiffs: string[];
    mode?: RelationMode;
    startDate?: string;
    inviteCode?: string;
  }) {
    return this.request<AuthResponseDTO>('POST', '/api/v1/auth/register', input);
  }

  me() {
    return this.request<{ user: ApiUserSession; snapshot: SpaceSnapshotDTO }>('GET', '/api/v1/auth/me');
  }

  requestPasswordReset(email: string) {
    return this.request<{ ok: true; accountName: string; devCode?: string }>(
      'POST',
      '/api/v1/auth/password-reset/request',
      { email },
    );
  }

  confirmPasswordReset(email: string, code: string, newPassword: string) {
    return this.request<{ ok: true }>('POST', '/api/v1/auth/password-reset/confirm', {
      email,
      code,
      newPassword,
    });
  }

  checkInvite(code: string) {
    return this.request<{ status: 'valid' | 'full' | 'not_found'; spaceName?: string; remaining?: number }>(
      'GET',
      \`/api/v1/spaces/invite/\${encodeURIComponent(code)}\`,
    );
  }

  getSnapshot(spaceId: string) {
    return this.request<SpaceSnapshotDTO>('GET', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/snapshot\`);
  }

  syncSnapshot(spaceId: string, payload: Partial<SpaceSnapshotDTO>) {
    return this.request<SpaceSnapshotDTO>('PUT', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/snapshot\`, payload);
  }

  upsertMood(spaceId: string, input: { date: string; memberId: MemberId; checkin: MoodCheckin }) {
    return this.request<MoodEntry>('PUT', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/moods\`, input);
  }

  updateCoupleStatus(spaceId: string, coupleStatus: CoupleStatusState) {
    return this.request<SpaceRecord>('PUT', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/couple-status\`, {
      coupleStatus,
    });
  }

  createEvent(spaceId: string, event: Omit<StoryEvent, 'id'>) {
    return this.request<StoryEvent>('POST', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/events\`, event);
  }

  createChallenge(
    spaceId: string,
    input: { type: 'action' | 'verite'; prompt: string; toId: MemberId; points: number },
  ) {
    return this.request<TruthDareChallenge>('POST', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/challenges\`, input);
  }

  answerChallenge(spaceId: string, id: string, input: { responseText?: string; proofImage?: string }) {
    return this.request<TruthDareChallenge>(
      'POST',
      \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/challenges/\${encodeURIComponent(id)}/answer\`,
      input,
    );
  }

  validateChallenge(spaceId: string, id: string, awardedPoints: number) {
    return this.request<TruthDareChallenge>(
      'POST',
      \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/challenges/\${encodeURIComponent(id)}/validate\`,
      { awardedPoints },
    );
  }

  getCouponCatalog(params: { category?: CouponCategory; hotLevel?: CouponHotLevel; search?: string; random?: boolean }) {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.hotLevel) qs.set('hotLevel', String(params.hotLevel));
    if (params.search) qs.set('search', params.search);
    if (params.random) qs.set('random', '1');
    return this.request<{ total: number; items: CouponTemplate[] }>('GET', \`/api/v1/catalogs/coupons?\${qs.toString()}\`);
  }

  offerCoupon(spaceId: string, input: { templateId: string; toId: MemberId; proposedDate: string; note?: string }) {
    return this.request<OfferedCoupon>('POST', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/coupons\`, input);
  }

  respondCoupon(
    spaceId: string,
    id: string,
    input: { action: 'accept' | 'accept_new_date' | 'refuse'; newDate?: string },
  ) {
    return this.request<OfferedCoupon>(
      'POST',
      \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/coupons/\${encodeURIComponent(id)}/respond\`,
      input,
    );
  }

  createDispute(
    spaceId: string,
    input: { reason: DisputeReason; tension: number; description: string; location?: string },
  ) {
    return this.request<Dispute>('POST', \`/api/v1/spaces/\${encodeURIComponent(spaceId)}/disputes\`, input);
  }

  analyzeChat(rawText: string) {
    return this.request<AdvisorAnalysis>('POST', '/api/v1/coach/analyze-chat', { rawText });
  }

  subscribeSpace(spaceId: string, onEvent: (event: RealtimeEventDTO) => void): () => void {
    if (typeof EventSource === 'undefined' || !this.token) return () => {};
    const url = \`\${this.baseUrl}/api/v1/spaces/\${encodeURIComponent(spaceId)}/stream?token=\${encodeURIComponent(this.token)}\`;
    const source = new EventSource(url);
    const handler = (ev: MessageEvent) => {
      try {
        onEvent(JSON.parse(ev.data) as RealtimeEventDTO);
      } catch {
        /* ignore malformed event */
      }
    };
    source.addEventListener('connected', handler);
    source.addEventListener('space.updated', handler);
    return () => source.close();
  }
}
`;
}

function buildSwiftFeatureFlags(hash) {
  const tabsSwift = CANONICAL_TABS.map(
    (t) =>
      `    CanonicalTabSpec(id: .${t.id}, label: "${t.label}", sfSymbol: "${t.sfSymbol}", isCenterHero: ${t.isCenterHero}, enabled: ${t.enabled})`,
  ).join(',\n');

  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}

import Foundation

public enum LovAndUpContract {
    public static let version = "${CONTRACT_VERSION}"
    public static let hash = "${hash}"
    public static let brandName = "${BRAND.name}"
    public static let stateVersion = ${STATE_VERSION}
}

public enum FeatureFlags {
    public static let enableTrouple: Bool = ${ENABLE_TROUPLE}
}

/// Politique centralisée de compression photo locale (synchronisée depuis @lovandup/core).
public enum MediaPolicy {
    public static let maxDimensionPx: Int = ${IMAGE_UPLOAD_POLICY.maxDimensionPx}
    public static let fallbackDimensionPx: Int = ${IMAGE_UPLOAD_POLICY.fallbackDimensionPx}
    public static let targetMaxBytes: Int = ${IMAGE_UPLOAD_POLICY.targetMaxBytes}
    public static let hardMaxBytes: Int = ${IMAGE_UPLOAD_POLICY.hardMaxBytes}
    public static let initialQuality: Double = ${IMAGE_UPLOAD_POLICY.initialQuality}
    public static let minQuality: Double = ${IMAGE_UPLOAD_POLICY.minQuality}
}

public enum TabId: String, Codable, CaseIterable, Sendable, Identifiable {
    case games
    case moments
    case today
    case coach
    case partners

    public var id: String { rawValue }
}

public struct CanonicalTabSpec: Equatable, Sendable, Identifiable {
    public let id: TabId
    public let label: String
    public let sfSymbol: String
    public let isCenterHero: Bool
    public let enabled: Bool

    public init(id: TabId, label: String, sfSymbol: String, isCenterHero: Bool, enabled: Bool) {
        self.id = id
        self.label = label
        self.sfSymbol = sfSymbol
        self.isCenterHero = isCenterHero
        self.enabled = enabled
    }
}

public enum CanonicalNavigation {
    public static let defaultTab: TabId = .${DEFAULT_TAB}
    public static let tabs: [CanonicalTabSpec] = [
${tabsSwift}
    ]
}
`;
}

function buildSwiftDesignTokens(hash) {
  const cases = THEMES.map((t) => {
    const p = t.palette;
    const fmt = (hex) => {
      const { r, g, b } = hexToRgbComponents(hex);
      return `RGBToken(r: ${(r / 255).toFixed(4)}, g: ${(g / 255).toFixed(4)}, b: ${(b / 255).toFixed(4)}, hex: "${hex}")`;
    };
    return `        case .${t.id}:
            return ThemeTokens(
                id: .${t.id},
                label: "${t.label}",
                subtitle: "${t.subtitle}",
                isDark: ${p.isDark},
                paper: ${fmt(p.paper)},
                surface: ${fmt(p.surface)},
                line: ${fmt(p.line)},
                ink: ${fmt(p.ink)},
                muted: ${fmt(p.muted)},
                primary: ${fmt(p.primary)},
                success: ${fmt(p.success)},
                accent: ${fmt(p.accent)}
            )`;
  }).join('\n');

  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}

import Foundation

public enum ThemeId: String, Codable, CaseIterable, Sendable, Identifiable {
    case editorial
    case solaire
    case pop
    case nuit

    public var id: String { rawValue }
}

public struct RGBToken: Equatable, Sendable {
    public let r: Double
    public let g: Double
    public let b: Double
    public let hex: String

    public init(r: Double, g: Double, b: Double, hex: String) {
        self.r = r
        self.g = g
        self.b = b
        self.hex = hex
    }
}

public struct ThemeTokens: Equatable, Sendable, Identifiable {
    public let id: ThemeId
    public let label: String
    public let subtitle: String
    public let isDark: Bool
    public let paper: RGBToken
    public let surface: RGBToken
    public let line: RGBToken
    public let ink: RGBToken
    public let muted: RGBToken
    public let primary: RGBToken
    public let success: RGBToken
    public let accent: RGBToken
}

public enum LovAndUpThemeRegistry {
    public static let defaultTheme: ThemeId = .${DEFAULT_THEME}

    public static func tokens(for theme: ThemeId) -> ThemeTokens {
        switch theme {
${cases}
        }
    }

    public static var all: [ThemeTokens] {
        ThemeId.allCases.map { tokens(for: $0) }
    }
}
`;
}

function buildSwiftModels(hash) {
  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}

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

    public var id: String { "\\(date)_\\(memberId.rawValue)" }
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
`;
}

function buildSwiftApiClient(hash) {
  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}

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
            return "Réponse inattendue du serveur (\\(detail))."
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
        var comps = URLComponents(url: baseURL.appendingPathComponent("api/v1/spaces/\\(spaceId)/stream"), resolvingAgainstBaseURL: false)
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
            request.setValue("Bearer \\(token)", forHTTPHeaderField: "Authorization")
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
            throw LovAndUpAPIError.httpStatus(http.statusCode, envelope?.error ?? "Erreur serveur (\\(http.statusCode))")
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
        try await send(method: "GET", path: "/api/v1/spaces/\\(spaceId)/snapshot")
    }

    public func upsertMood(spaceId: String, date: String, memberId: MemberId, checkin: MoodCheckin) async throws -> MoodEntry {
        try await send(
            method: "PUT",
            path: "/api/v1/spaces/\\(spaceId)/moods",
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
            path: "/api/v1/spaces/\\(spaceId)/theme",
            body: ["theme": theme.rawValue]
        )
    }

    public func me() async throws -> MeResponse {
        try await send(method: "GET", path: "/api/v1/auth/me")
    }

    public func checkInvite(code: String) async throws -> InviteCheckResponse {
        let clean = code.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        let encoded = clean.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? clean
        return try await send(method: "GET", path: "/api/v1/spaces/invite/\\(encoded)")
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
            path: "/api/v1/spaces/\\(spaceId)/members/\\(memberId.rawValue)",
            body: payload
        )
    }

    public func updateCoupleStatus(spaceId: String, coupleStatus: CoupleStatusState) async throws -> SpaceRecord {
        let encoded = try JSONEncoder().encode(coupleStatus)
        let obj = try JSONSerialization.jsonObject(with: encoded)
        return try await send(
            method: "PUT",
            path: "/api/v1/spaces/\\(spaceId)/couple-status",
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
        return try await send(method: "POST", path: "/api/v1/spaces/\\(spaceId)/events", body: payload)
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
        return try await send(method: "PATCH", path: "/api/v1/spaces/\\(spaceId)/events/\\(eventId)", body: payload)
    }

    public func deleteEvent(spaceId: String, eventId: String) async throws -> BasicOkResponse {
        try await send(method: "DELETE", path: "/api/v1/spaces/\\(spaceId)/events/\\(eventId)")
    }

    public func createCustomCategory(spaceId: String, name: String, color: String) async throws -> CustomEventCategory {
        try await send(
            method: "POST",
            path: "/api/v1/spaces/\\(spaceId)/custom-categories",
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
            path: "/api/v1/spaces/\\(spaceId)/challenges",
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
            path: "/api/v1/spaces/\\(spaceId)/challenges/\\(challengeId)/answer",
            body: payload
        )
    }

    public func validateChallenge(spaceId: String, challengeId: String, awardedPoints: Int) async throws -> TruthDareChallenge {
        try await send(
            method: "POST",
            path: "/api/v1/spaces/\\(spaceId)/challenges/\\(challengeId)/validate",
            body: ["awardedPoints": awardedPoints]
        )
    }

    public func requestChallengeComplement(spaceId: String, challengeId: String) async throws -> TruthDareChallenge {
        try await send(method: "POST", path: "/api/v1/spaces/\\(spaceId)/challenges/\\(challengeId)/complement", body: [:])
    }

    public func refuseChallenge(spaceId: String, challengeId: String) async throws -> TruthDareChallenge {
        try await send(method: "POST", path: "/api/v1/spaces/\\(spaceId)/challenges/\\(challengeId)/refuse", body: [:])
    }

    public func deleteChallenge(spaceId: String, challengeId: String) async throws -> BasicOkResponse {
        try await send(method: "DELETE", path: "/api/v1/spaces/\\(spaceId)/challenges/\\(challengeId)")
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
        if let category { params.append("category=\\(category.rawValue)") }
        if let hotLevel { params.append("hotLevel=\\(hotLevel)") }
        if let search, !search.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            let trimmed = search.trimmingCharacters(in: .whitespacesAndNewlines)
            let encoded = trimmed.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? trimmed
            params.append("search=\\(encoded)")
        }
        if random { params.append("random=1") }
        params.append("limit=\\(limit)")
        params.append("offset=\\(offset)")
        return try await send(method: "GET", path: "/api/v1/catalogs/coupons?\\(params.joined(separator: "&"))")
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
        return try await send(method: "POST", path: "/api/v1/spaces/\\(spaceId)/coupons", body: payload)
    }

    public func respondCoupon(
        spaceId: String,
        couponId: String,
        action: String,
        newDate: String? = nil
    ) async throws -> OfferedCoupon {
        var payload: [String: Any] = ["action": action]
        if let newDate { payload["newDate"] = newDate }
        return try await send(method: "POST", path: "/api/v1/spaces/\\(spaceId)/coupons/\\(couponId)/respond", body: payload)
    }

    public func markCouponUsed(spaceId: String, couponId: String) async throws -> OfferedCoupon {
        try await send(method: "POST", path: "/api/v1/spaces/\\(spaceId)/coupons/\\(couponId)/use", body: [:])
    }

    public func deleteCoupon(spaceId: String, couponId: String) async throws -> BasicOkResponse {
        try await send(method: "DELETE", path: "/api/v1/spaces/\\(spaceId)/coupons/\\(couponId)")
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
        return try await send(method: "POST", path: "/api/v1/spaces/\\(spaceId)/disputes", body: payload)
    }

    public func addPartnerDisputeVision(spaceId: String, disputeId: String, vision: String) async throws -> Dispute {
        try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\\(spaceId)/disputes/\\(disputeId)",
            body: ["op": "partner_vision", "vision": vision]
        )
    }

    public func openDispute(spaceId: String, disputeId: String) async throws -> Dispute {
        try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\\(spaceId)/disputes/\\(disputeId)",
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
            path: "/api/v1/spaces/\\(spaceId)/disputes/\\(disputeId)",
            body: payload
        )
    }

    public func abandonDispute(spaceId: String, disputeId: String) async throws -> Dispute {
        try await send(
            method: "PATCH",
            path: "/api/v1/spaces/\\(spaceId)/disputes/\\(disputeId)",
            body: ["op": "abandon"]
        )
    }

    public func analyzeChat(rawText: String) async throws -> AdvisorAnalysis {
        try await send(method: "POST", path: "/api/v1/coach/analyze-chat", body: ["rawText": rawText])
    }
}
`;
}

function buildKotlinFeatureFlags(hash) {
  const tabsKt = CANONICAL_TABS.map(
    (t) =>
      `        CanonicalTabSpec(id = TabId.${t.id.toUpperCase()}, label = "${t.label}", materialIcon = "${t.materialIcon}", isCenterHero = ${t.isCenterHero}, enabled = ${t.enabled})`,
  ).join(',\n');

  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}
package com.lovandup.core.generated

object LovAndUpContract {
    const val VERSION = "${CONTRACT_VERSION}"
    const val HASH = "${hash}"
    const val BRAND_NAME = "${BRAND.name}"
    const val STATE_VERSION = ${STATE_VERSION}
}

object FeatureFlags {
    const val ENABLE_TROUPLE: Boolean = ${ENABLE_TROUPLE}
}

/** Politique centralisée de compression photo locale (synchronisée depuis @lovandup/core). */
object MediaPolicy {
    const val MAX_DIMENSION_PX: Int = ${IMAGE_UPLOAD_POLICY.maxDimensionPx}
    const val FALLBACK_DIMENSION_PX: Int = ${IMAGE_UPLOAD_POLICY.fallbackDimensionPx}
    const val TARGET_MAX_BYTES: Int = ${IMAGE_UPLOAD_POLICY.targetMaxBytes}
    const val HARD_MAX_BYTES: Int = ${IMAGE_UPLOAD_POLICY.hardMaxBytes}
    const val INITIAL_QUALITY: Double = ${IMAGE_UPLOAD_POLICY.initialQuality}
    const val MIN_QUALITY: Double = ${IMAGE_UPLOAD_POLICY.minQuality}
}

enum class TabId(val wireValue: String) {
    GAMES("games"),
    MOMENTS("moments"),
    TODAY("today"),
    COACH("coach"),
    PARTNERS("partners"),
}

data class CanonicalTabSpec(
    val id: TabId,
    val label: String,
    val materialIcon: String,
    val isCenterHero: Boolean,
    val enabled: Boolean,
)

object CanonicalNavigation {
    val defaultTab: TabId = TabId.${DEFAULT_TAB.toUpperCase()}
    val tabs: List<CanonicalTabSpec> = listOf(
${tabsKt}
    )
}
`;
}

function buildKotlinDesignTokens(hash) {
  const entries = THEMES.map((t) => {
    const p = t.palette;
    return `        ThemeId.${t.id.toUpperCase()} -> ThemeTokens(
            id = ThemeId.${t.id.toUpperCase()},
            label = "${t.label}",
            subtitle = "${t.subtitle}",
            isDark = ${p.isDark},
            paper = ${hexToKotlinArgb(p.paper)},
            surface = ${hexToKotlinArgb(p.surface)},
            line = ${hexToKotlinArgb(p.line)},
            ink = ${hexToKotlinArgb(p.ink)},
            muted = ${hexToKotlinArgb(p.muted)},
            primary = ${hexToKotlinArgb(p.primary)},
            success = ${hexToKotlinArgb(p.success)},
            accent = ${hexToKotlinArgb(p.accent)},
        )`;
  }).join('\n');

  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}
package com.lovandup.core.generated

enum class ThemeId(val wireValue: String) {
    EDITORIAL("editorial"),
    SOLAIRE("solaire"),
    POP("pop"),
    NUIT("nuit");

    companion object {
        fun fromWire(value: String?): ThemeId = entries.firstOrNull { it.wireValue == value } ?: EDITORIAL
    }
}

data class ThemeTokens(
    val id: ThemeId,
    val label: String,
    val subtitle: String,
    val isDark: Boolean,
    val paper: Long,
    val surface: Long,
    val line: Long,
    val ink: Long,
    val muted: Long,
    val primary: Long,
    val success: Long,
    val accent: Long,
)

object LovAndUpThemeRegistry {
    val defaultTheme: ThemeId = ThemeId.${DEFAULT_THEME.toUpperCase()}

    fun tokens(theme: ThemeId): ThemeTokens = when (theme) {
${entries}
    }

    val all: List<ThemeTokens> = ThemeId.entries.map { tokens(it) }
}
`;
}

function buildKotlinModels(hash) {
  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}
package com.lovandup.core.generated

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
enum class MemberId {
    @SerialName("alex") ALEX,
    @SerialName("sam") SAM,
    @SerialName("charlie") CHARLIE;

    fun wireValue(): String = name.lowercase()
}

@Serializable
enum class RelationMode {
    @SerialName("couple") COUPLE,
    @SerialName("trouple") TROUPLE,
}

@Serializable
enum class LoveLanguage(val label: String) {
    @SerialName("mots") MOTS("Mots valorisants"),
    @SerialName("temps") TEMPS("Moments de qualité"),
    @SerialName("cadeaux") CADEAUX("Petits présents"),
    @SerialName("services") SERVICES("Services rendus"),
    @SerialName("toucher") TOUCHER("Contact physique"),
}

@Serializable
enum class EmotionalColor(val label: String) {
    @SerialName("accable") ACCABLE("Accablé"),
    @SerialName("triste") TRISTE("Triste"),
    @SerialName("irritable") IRRITABLE("Irritable"),
    @SerialName("stresse") STRESSE("Stressé"),
    @SerialName("neutre") NEUTRE("Neutre"),
    @SerialName("serein") SEREIN("Serein"),
    @SerialName("reconnaissant") RECONNAISSANT("Reconnaissant"),
    @SerialName("joyeux") JOYEUX("Joyeux"),
    @SerialName("euphorique") EUPHORIQUE("Euphorique"),
}

@Serializable
enum class IntentionalNeed(val label: String) {
    @SerialName("reconfort") RECONFORT("Réconfort / Écoute"),
    @SerialName("tendresse") TENDRESSE("Tendresse / Contact"),
    @SerialName("legerete") LEGERETE("Légèreté / Fun"),
    @SerialName("calme") CALME("Calme / Espace"),
    @SerialName("savoure") SAVOURE("Rien, je savoure"),
}

@Serializable
data class Member(
    val id: MemberId,
    val name: String,
    val emoji: String,
    val color: String,
    val loveLanguage: LoveLanguage = LoveLanguage.TEMPS,
    val kiffs: List<String> = emptyList(),
    val email: String? = null,
    val birthDate: String? = null,
    val bio: String? = null,
    val joinedAt: String? = null,
)

@Serializable
data class MoodCheckin(
    val somatic: Int,
    val cognitive: Int,
    val emotional: EmotionalColor,
    val relational: Int,
    val need: IntentionalNeed,
)

@Serializable
data class MoodEntry(
    val date: String,
    val memberId: MemberId,
    val personal: Int,
    val relation: Int,
    val tag: String,
    val checkin: MoodCheckin? = null,
)

@Serializable
data class EventLocation(
    val place: String? = null,
    val city: String? = null,
    val country: String? = null,
    val lat: Double? = null,
    val lng: Double? = null,
)

@Serializable
data class StoryEvent(
    val id: String,
    val title: String,
    val date: String,
    val category: String,
    val description: String,
    val image: String? = null,
    val location: EventLocation? = null,
)

@Serializable
data class CustomEventCategory(
    val name: String,
    val color: String,
)

@Serializable
enum class TruthDareChallengeStatus {
    @SerialName("pending_answer") PENDING_ANSWER,
    @SerialName("pending_validation") PENDING_VALIDATION,
    @SerialName("validated") VALIDATED,
    @SerialName("refused") REFUSED,
}

@Serializable
data class TruthDareChallenge(
    val id: String,
    val type: String,
    val prompt: String,
    val fromId: MemberId,
    val toId: MemberId,
    val createdAt: String,
    val status: TruthDareChallengeStatus,
    val responseText: String? = null,
    val proofImage: String? = null,
    val answeredAt: String? = null,
    val validatedAt: String? = null,
    val points: Int,
    val awardedPoints: Int? = null,
)

@Serializable
enum class CouponCategory {
    @SerialName("mignon") MIGNON,
    @SerialName("sortie") SORTIE,
    @SerialName("coquin") COQUIN,
}

@Serializable
enum class OfferedCouponStatus {
    @SerialName("pending") PENDING,
    @SerialName("accepted") ACCEPTED,
    @SerialName("refused") REFUSED,
    @SerialName("used") USED,
}

@Serializable
data class OfferedCoupon(
    val id: String,
    val templateId: String,
    val category: CouponCategory,
    val hotLevel: Int? = null,
    val title: String,
    val description: String,
    val points: Int,
    val fromId: MemberId,
    val toId: MemberId,
    val proposedDate: String,
    val acceptedDate: String? = null,
    val dateChangedByPartner: Boolean? = null,
    val note: String? = null,
    val status: OfferedCouponStatus,
    val createdAt: String,
    val respondedAt: String? = null,
    val usedAt: String? = null,
)

@Serializable
enum class DisputeStatus {
    @SerialName("draft_1") DRAFT_1,
    @SerialName("draft_2") DRAFT_2,
    @SerialName("open") OPEN,
    @SerialName("resolved") RESOLVED,
    @SerialName("abandoned") ABANDONED;

    val isActive: Boolean
        get() = this == DRAFT_1 || this == DRAFT_2 || this == OPEN
}

@Serializable
data class CouponTemplate(
    val id: String,
    val category: CouponCategory,
    val hotLevel: Int? = null,
    val title: String,
    val description: String,
    val points: Int,
)

@Serializable
data class CouponCatalogResponse(
    val total: Int,
    val items: List<CouponTemplate> = emptyList(),
)

@Serializable
data class ReceivedRepairValidation(
    val gestures: List<String> = emptyList(),
    val note: String = "",
    val validatedAt: String = "",
)

@Serializable
data class Dispute(
    val id: String,
    val date: String,
    val location: String? = null,
    val reason: String,
    val tension: Int,
    val description: String,
    val createdBy: MemberId,
    val partnerVersions: Map<String, String> = emptyMap(),
    val repairsReceived: Map<String, ReceivedRepairValidation> = emptyMap(),
    val status: DisputeStatus,
    val understanding: String = "",
    val resolvedAt: String? = null,
    val abandonedAt: String? = null,
    val abandonedBy: MemberId? = null,
)

@Serializable
data class ParticipantShare(
    val name: String,
    val count: Int,
    val wordCount: Int,
    val percentage: Int,
)

@Serializable
data class FrictionTopic(
    val id: String,
    val topic: String,
    val iconKey: String,
    val frequency: Int,
    val description: String,
)

@Serializable
data class NuggetQuote(
    val sender: String,
    val quote: String,
    val tag: String,
)

@Serializable
data class ActionAdvice(
    val title: String,
    val detail: String,
    val priority: String = "medium",
)

@Serializable
data class AdvisorAnalysisMeta(
    val totalMessages: Int,
    val cleanedItems: Int,
    val startDate: String? = null,
    val endDate: String? = null,
    val engine: String = "local",
)

@Serializable
data class AdvisorAnalysis(
    val meta: AdvisorAnalysisMeta,
    val shares: List<ParticipantShare> = emptyList(),
    val tone: String,
    val toneScore: Int,
    val toneDescription: String,
    val frictions: List<FrictionTopic> = emptyList(),
    val nuggets: List<NuggetQuote> = emptyList(),
    val actions: List<ActionAdvice> = emptyList(),
)

@Serializable
data class InviteCheckResponse(
    val status: String,
    val spaceId: String? = null,
    val spaceName: String? = null,
    val remaining: Int? = null,
    val capacity: Int? = null,
)

@Serializable
data class MeResponse(
    val user: ApiUserSession,
    val snapshot: SpaceSnapshot,
)

@Serializable
data class ConfirmedCoupleStatus(
    val status: String,
    val customLabel: String? = null,
    val confirmedAt: String,
    val proposedBy: MemberId,
    val approvedBy: List<MemberId> = emptyList(),
)

@Serializable
data class PendingCoupleStatus(
    val status: String,
    val customLabel: String? = null,
    val proposedBy: MemberId,
    val proposedAt: String,
    val approvedBy: List<MemberId> = emptyList(),
)

@Serializable
data class CoupleStatusState(
    val confirmed: ConfirmedCoupleStatus? = null,
    val pending: PendingCoupleStatus? = null,
)

@Serializable
data class SpaceRecord(
    val id: String,
    val inviteCode: String,
    val mode: RelationMode,
    val startDate: String,
    val createdAt: String,
    val joinedMemberIds: List<MemberId>,
    val members: Map<String, Member>,
    val coupleStatus: CoupleStatusState? = null,
)

@Serializable
data class SpaceSnapshot(
    val space: SpaceRecord,
    val theme: String = "editorial",
    val moods: List<MoodEntry> = emptyList(),
    val events: List<StoryEvent> = emptyList(),
    val customEventCategories: List<CustomEventCategory> = emptyList(),
    val disputes: List<Dispute> = emptyList(),
    val truthDareChallenges: List<TruthDareChallenge> = emptyList(),
    val offeredCoupons: List<OfferedCoupon> = emptyList(),
    val updatedAt: String = "",
)

@Serializable
data class ApiUserSession(
    val id: String,
    val email: String,
    val spaceId: String,
    val memberId: MemberId,
    val name: String,
    val emoji: String,
)

@Serializable
data class AuthResponse(
    val token: String,
    val user: ApiUserSession,
    val snapshot: SpaceSnapshot,
)

@Serializable
data class PasswordResetRequestResponse(
    val ok: Boolean,
    val accountName: String,
    val devCode: String? = null,
)

@Serializable
data class BasicOkResponse(
    val ok: Boolean,
)

@Serializable
data class RealtimeSpaceEvent(
    val type: String,
    val spaceId: String,
    val reason: String? = null,
    val updatedAt: String = "",
)
`;
}

function buildKotlinApiClient(hash) {
  return `// AUTO-GÉNÉRÉ par \`npm run sync:contracts\` — NE PAS ÉDITER À LA MAIN.
// Contrat v${CONTRACT_VERSION} · Hash: ${hash}
package com.lovandup.core.generated

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import java.io.BufferedReader
import java.io.InputStreamReader
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.GZIPInputStream

class LovAndUpApiException(val statusCode: Int, message: String) : Exception(message)

class LovAndUpApiClient(private val baseUrl: String) {
    private val cleanBase = baseUrl.trimEnd('/')
    @Volatile
    var bearerToken: String? = null

    val json: Json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        encodeDefaults = true
    }

    fun streamUrl(spaceId: String): String? {
        val token = bearerToken ?: return null
        return "$cleanBase/api/v1/spaces/$spaceId/stream?token=$token"
    }

    private suspend inline fun <reified T> request(
        method: String,
        path: String,
        bodyJson: String? = null,
    ): T = withContext(Dispatchers.IO) {
        val conn = (URL("$cleanBase$path").openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 10_000
            readTimeout = 15_000
            setRequestProperty("Accept", "application/json")
            setRequestProperty("Accept-Encoding", "gzip")
            bearerToken?.let { setRequestProperty("Authorization", "Bearer $it") }
            if (bodyJson != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
                OutputStreamWriter(outputStream, Charsets.UTF_8).use { it.write(bodyJson) }
            }
        }
        try {
            val status = conn.responseCode
            val rawStream = if (status in 200..299) conn.inputStream else conn.errorStream
            val decodedStream = if (rawStream != null && conn.contentEncoding.equals("gzip", ignoreCase = true)) {
                GZIPInputStream(rawStream)
            } else {
                rawStream
            }
            val text = decodedStream?.let {
                BufferedReader(InputStreamReader(it, Charsets.UTF_8)).use { r -> r.readText() }
            } ?: "{}"
            if (status !in 200..299) {
                val errMsg = runCatching {
                    (json.parseToJsonElement(text) as? JsonObject)?.get("error")?.toString()?.trim('"')
                }.getOrNull() ?: "Erreur serveur ($status)"
                throw LovAndUpApiException(status, errMsg)
            }
            json.decodeFromString<T>(text)
        } finally {
            conn.disconnect()
        }
    }

    suspend fun login(email: String, password: String): AuthResponse {
        val body = buildJsonObject {
            put("email", JsonPrimitive(email))
            put("password", JsonPrimitive(password))
        }.toString()
        val res: AuthResponse = request("POST", "/api/v1/auth/login", body)
        bearerToken = res.token
        return res
    }

    suspend fun register(
        email: String,
        password: String,
        name: String,
        emoji: String = "compass",
        color: String = "#2A5648",
        loveLanguage: LoveLanguage = LoveLanguage.TEMPS,
        inviteCode: String? = null,
    ): AuthResponse {
        val body = buildJsonObject {
            put("email", JsonPrimitive(email))
            put("password", JsonPrimitive(password))
            put("name", JsonPrimitive(name))
            put("emoji", JsonPrimitive(emoji))
            put("color", JsonPrimitive(color))
            put("loveLanguage", JsonPrimitive(loveLanguage.name.lowercase()))
            put("kiffs", buildJsonArray {})
            if (!inviteCode.isNullOrBlank()) {
                put("inviteCode", JsonPrimitive(inviteCode.trim()))
            }
        }.toString()
        val res: AuthResponse = request("POST", "/api/v1/auth/register", body)
        bearerToken = res.token
        return res
    }

    suspend fun requestPasswordReset(email: String): PasswordResetRequestResponse {
        val body = buildJsonObject { put("email", JsonPrimitive(email)) }.toString()
        return request("POST", "/api/v1/auth/password-reset/request", body)
    }

    suspend fun confirmPasswordReset(email: String, code: String, newPassword: String): BasicOkResponse {
        val body = buildJsonObject {
            put("email", JsonPrimitive(email))
            put("code", JsonPrimitive(code))
            put("newPassword", JsonPrimitive(newPassword))
        }.toString()
        return request("POST", "/api/v1/auth/password-reset/confirm", body)
    }

    suspend fun fetchSnapshot(spaceId: String): SpaceSnapshot {
        return request("GET", "/api/v1/spaces/$spaceId/snapshot")
    }

    suspend fun upsertMood(spaceId: String, date: String, memberId: MemberId, checkin: MoodCheckin): MoodEntry {
        val body = buildJsonObject {
            put("date", JsonPrimitive(date))
            put("memberId", JsonPrimitive(memberId.wireValue()))
            put("checkin", json.parseToJsonElement(json.encodeToString(checkin)))
        }.toString()
        return request("PUT", "/api/v1/spaces/$spaceId/moods", body)
    }

    suspend fun updateTheme(spaceId: String, theme: ThemeId): BasicOkResponse {
        val body = buildJsonObject { put("theme", JsonPrimitive(theme.wireValue)) }.toString()
        return request("PUT", "/api/v1/spaces/$spaceId/theme", body)
    }

    suspend fun me(): MeResponse = request("GET", "/api/v1/auth/me")

    suspend fun checkInvite(code: String): InviteCheckResponse {
        val encoded = java.net.URLEncoder.encode(code.trim().uppercase(), "UTF-8")
        return request("GET", "/api/v1/spaces/invite/$encoded")
    }

    suspend fun updateMember(
        spaceId: String,
        memberId: MemberId,
        name: String? = null,
        bio: String? = null,
        emoji: String? = null,
        color: String? = null,
        loveLanguage: LoveLanguage? = null,
        kiffs: List<String>? = null,
    ): Member {
        val body = buildJsonObject {
            name?.let { put("name", JsonPrimitive(it)) }
            bio?.let { put("bio", JsonPrimitive(it)) }
            emoji?.let { put("emoji", JsonPrimitive(it)) }
            color?.let { put("color", JsonPrimitive(it)) }
            loveLanguage?.let { put("loveLanguage", JsonPrimitive(it.name.lowercase())) }
            kiffs?.let { list -> put("kiffs", buildJsonArray { list.forEach { add(JsonPrimitive(it)) } }) }
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/members/\${memberId.wireValue()}", body)
    }

    suspend fun updateCoupleStatus(spaceId: String, coupleStatus: CoupleStatusState): SpaceRecord {
        val body = buildJsonObject {
            put("coupleStatus", json.parseToJsonElement(json.encodeToString(coupleStatus)))
        }.toString()
        return request("PUT", "/api/v1/spaces/$spaceId/couple-status", body)
    }

    // ── Moments (Storyline & Catégories personnalisées) ──────────────────────

    suspend fun createEvent(
        spaceId: String,
        title: String,
        date: String,
        category: String,
        description: String,
        image: String? = null,
        location: EventLocation? = null,
    ): StoryEvent {
        val body = buildJsonObject {
            put("title", JsonPrimitive(title))
            put("date", JsonPrimitive(date))
            put("category", JsonPrimitive(category))
            put("description", JsonPrimitive(description))
            image?.let { put("image", JsonPrimitive(it)) }
            location?.let { put("location", json.parseToJsonElement(json.encodeToString(it))) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/events", body)
    }

    suspend fun updateEvent(
        spaceId: String,
        eventId: String,
        title: String? = null,
        date: String? = null,
        category: String? = null,
        description: String? = null,
        image: String? = null,
        location: EventLocation? = null,
    ): StoryEvent {
        val body = buildJsonObject {
            title?.let { put("title", JsonPrimitive(it)) }
            date?.let { put("date", JsonPrimitive(it)) }
            category?.let { put("category", JsonPrimitive(it)) }
            description?.let { put("description", JsonPrimitive(it)) }
            image?.let { put("image", JsonPrimitive(it)) }
            location?.let { put("location", json.parseToJsonElement(json.encodeToString(it))) }
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/events/$eventId", body)
    }

    suspend fun deleteEvent(spaceId: String, eventId: String): BasicOkResponse {
        return request("DELETE", "/api/v1/spaces/$spaceId/events/$eventId")
    }

    suspend fun createCustomCategory(spaceId: String, name: String, color: String): CustomEventCategory {
        val body = buildJsonObject {
            put("name", JsonPrimitive(name))
            put("color", JsonPrimitive(color))
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/custom-categories", body)
    }

    // ── Douceur (Action ou Mot doux) ─────────────────────────────────────────

    suspend fun createChallenge(
        spaceId: String,
        type: String,
        prompt: String,
        toId: MemberId,
        points: Int,
    ): TruthDareChallenge {
        val body = buildJsonObject {
            put("type", JsonPrimitive(type))
            put("prompt", JsonPrimitive(prompt))
            put("toId", JsonPrimitive(toId.wireValue()))
            put("points", JsonPrimitive(points))
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/challenges", body)
    }

    suspend fun answerChallenge(
        spaceId: String,
        challengeId: String,
        responseText: String? = null,
        proofImage: String? = null,
    ): TruthDareChallenge {
        val body = buildJsonObject {
            responseText?.let { put("responseText", JsonPrimitive(it)) }
            proofImage?.let { put("proofImage", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/answer", body)
    }

    suspend fun validateChallenge(spaceId: String, challengeId: String, awardedPoints: Int): TruthDareChallenge {
        val body = buildJsonObject { put("awardedPoints", JsonPrimitive(awardedPoints)) }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/validate", body)
    }

    suspend fun requestChallengeComplement(spaceId: String, challengeId: String): TruthDareChallenge {
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/complement", "{}")
    }

    suspend fun refuseChallenge(spaceId: String, challengeId: String): TruthDareChallenge {
        return request("POST", "/api/v1/spaces/$spaceId/challenges/$challengeId/refuse", "{}")
    }

    suspend fun deleteChallenge(spaceId: String, challengeId: String): BasicOkResponse {
        return request("DELETE", "/api/v1/spaces/$spaceId/challenges/$challengeId")
    }

    // ── Offrir (Catalogue 1 500 coupons & Workflow partenaires) ──────────────

    suspend fun fetchCouponCatalog(
        category: CouponCategory? = null,
        hotLevel: Int? = null,
        search: String? = null,
        random: Boolean = false,
        limit: Int = 30,
        offset: Int = 0,
    ): CouponCatalogResponse {
        val params = mutableListOf<String>()
        category?.let { params.add("category=\${it.name.lowercase()}") }
        hotLevel?.let { params.add("hotLevel=$it") }
        if (!search.isNullOrBlank()) {
            params.add("search=\${java.net.URLEncoder.encode(search.trim(), "UTF-8")}")
        }
        if (random) params.add("random=1")
        params.add("limit=$limit")
        params.add("offset=$offset")
        return request("GET", "/api/v1/catalogs/coupons?\${params.joinToString("&")}")
    }

    suspend fun offerCoupon(
        spaceId: String,
        templateId: String,
        toId: MemberId,
        proposedDate: String,
        note: String? = null,
    ): OfferedCoupon {
        val body = buildJsonObject {
            put("templateId", JsonPrimitive(templateId))
            put("toId", JsonPrimitive(toId.wireValue()))
            put("proposedDate", JsonPrimitive(proposedDate))
            note?.takeIf { it.isNotBlank() }?.let { put("note", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/coupons", body)
    }

    suspend fun respondCoupon(
        spaceId: String,
        couponId: String,
        action: String,
        newDate: String? = null,
    ): OfferedCoupon {
        val body = buildJsonObject {
            put("action", JsonPrimitive(action))
            newDate?.let { put("newDate", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/coupons/$couponId/respond", body)
    }

    suspend fun markCouponUsed(spaceId: String, couponId: String): OfferedCoupon {
        return request("POST", "/api/v1/spaces/$spaceId/coupons/$couponId/use", "{}")
    }

    suspend fun deleteCoupon(spaceId: String, couponId: String): BasicOkResponse {
        return request("DELETE", "/api/v1/spaces/$spaceId/coupons/$couponId")
    }

    // ── Coach (Tensions 5 statuts & Analyseur WhatsApp serveur) ──────────────

    suspend fun createDispute(
        spaceId: String,
        reason: String,
        tension: Int,
        description: String,
        location: String? = null,
    ): Dispute {
        val body = buildJsonObject {
            put("reason", JsonPrimitive(reason))
            put("tension", JsonPrimitive(tension))
            put("description", JsonPrimitive(description))
            location?.takeIf { it.isNotBlank() }?.let { put("location", JsonPrimitive(it)) }
        }.toString()
        return request("POST", "/api/v1/spaces/$spaceId/disputes", body)
    }

    suspend fun addPartnerDisputeVision(spaceId: String, disputeId: String, vision: String): Dispute {
        val body = buildJsonObject {
            put("op", JsonPrimitive("partner_vision"))
            put("vision", JsonPrimitive(vision))
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun openDispute(spaceId: String, disputeId: String): Dispute {
        val body = buildJsonObject { put("op", JsonPrimitive("open")) }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun validateDisputeRepair(
        spaceId: String,
        disputeId: String,
        gestures: List<String>,
        note: String,
        understanding: String? = null,
    ): Dispute {
        val body = buildJsonObject {
            put("op", JsonPrimitive("validate_repair"))
            put("gestures", buildJsonArray { gestures.forEach { add(JsonPrimitive(it)) } })
            put("note", JsonPrimitive(note))
            understanding?.takeIf { it.isNotBlank() }?.let { put("understanding", JsonPrimitive(it)) }
        }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun abandonDispute(spaceId: String, disputeId: String): Dispute {
        val body = buildJsonObject { put("op", JsonPrimitive("abandon")) }.toString()
        return request("PATCH", "/api/v1/spaces/$spaceId/disputes/$disputeId", body)
    }

    suspend fun analyzeChat(rawText: String): AdvisorAnalysis {
        val body = buildJsonObject { put("rawText", JsonPrimitive(rawText)) }.toString()
        return request("POST", "/api/v1/coach/analyze-chat", body)
    }
}
`;
}

export function runCodegen() {
  const hash = computeContractHash();
  const outputs = [
    writeOut('packages/api-contract/generated/openapi.json', buildOpenApiSpec(hash)),
    writeOut('packages/api-contract/generated/ts/client.ts', buildTsClient(hash)),
    writeOut('apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/FeatureFlags.swift', buildSwiftFeatureFlags(hash)),
    writeOut('apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/DesignTokens.swift', buildSwiftDesignTokens(hash)),
    writeOut('apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/Models.swift', buildSwiftModels(hash)),
    writeOut('apps/ios/LovAndUpCore/Sources/LovAndUpCore/Generated/APIClient.swift', buildSwiftApiClient(hash)),
    writeOut('apps/android/core-contract/src/main/java/com/lovandup/core/generated/FeatureFlags.kt', buildKotlinFeatureFlags(hash)),
    writeOut('apps/android/core-contract/src/main/java/com/lovandup/core/generated/DesignTokens.kt', buildKotlinDesignTokens(hash)),
    writeOut('apps/android/core-contract/src/main/java/com/lovandup/core/generated/Models.kt', buildKotlinModels(hash)),
    writeOut('apps/android/core-contract/src/main/java/com/lovandup/core/generated/ApiClient.kt', buildKotlinApiClient(hash)),
  ];
  console.log(`[sync:contracts] Contrat v${CONTRACT_VERSION} (hash ${hash}) synchronisé -> ${outputs.length} fichiers générés :`);
  for (const out of outputs) console.log(`  - ${out}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCodegen();
}
