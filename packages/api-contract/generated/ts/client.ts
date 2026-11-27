/**
 * AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
 * Contrat v2.0.0 · Hash: de70c454bcb505ff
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

export const CONTRACT_VERSION = '2.0.0' as const;
export const CONTRACT_HASH = 'de70c454bcb505ff' as const;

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
    this.baseUrl = baseUrl.replace(/\/$/, '');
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
    if (this.token) headers.Authorization = `Bearer ${this.token}`;

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error((data as { error?: string }).error || `Erreur API (${res.status})`);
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
      `/api/v1/spaces/invite/${encodeURIComponent(code)}`,
    );
  }

  getSnapshot(spaceId: string) {
    return this.request<SpaceSnapshotDTO>('GET', `/api/v1/spaces/${encodeURIComponent(spaceId)}/snapshot`);
  }

  syncSnapshot(spaceId: string, payload: Partial<SpaceSnapshotDTO>) {
    return this.request<SpaceSnapshotDTO>('PUT', `/api/v1/spaces/${encodeURIComponent(spaceId)}/snapshot`, payload);
  }

  upsertMood(spaceId: string, input: { date: string; memberId: MemberId; checkin: MoodCheckin }) {
    return this.request<MoodEntry>('PUT', `/api/v1/spaces/${encodeURIComponent(spaceId)}/moods`, input);
  }

  updateCoupleStatus(spaceId: string, coupleStatus: CoupleStatusState) {
    return this.request<SpaceRecord>('PUT', `/api/v1/spaces/${encodeURIComponent(spaceId)}/couple-status`, {
      coupleStatus,
    });
  }

  createEvent(spaceId: string, event: Omit<StoryEvent, 'id'>) {
    return this.request<StoryEvent>('POST', `/api/v1/spaces/${encodeURIComponent(spaceId)}/events`, event);
  }

  createChallenge(
    spaceId: string,
    input: { type: 'action' | 'verite'; prompt: string; toId: MemberId; points: number },
  ) {
    return this.request<TruthDareChallenge>('POST', `/api/v1/spaces/${encodeURIComponent(spaceId)}/challenges`, input);
  }

  answerChallenge(spaceId: string, id: string, input: { responseText?: string; proofImage?: string }) {
    return this.request<TruthDareChallenge>(
      'POST',
      `/api/v1/spaces/${encodeURIComponent(spaceId)}/challenges/${encodeURIComponent(id)}/answer`,
      input,
    );
  }

  validateChallenge(spaceId: string, id: string, awardedPoints: number) {
    return this.request<TruthDareChallenge>(
      'POST',
      `/api/v1/spaces/${encodeURIComponent(spaceId)}/challenges/${encodeURIComponent(id)}/validate`,
      { awardedPoints },
    );
  }

  getCouponCatalog(params: { category?: CouponCategory; hotLevel?: CouponHotLevel; search?: string; random?: boolean }) {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.hotLevel) qs.set('hotLevel', String(params.hotLevel));
    if (params.search) qs.set('search', params.search);
    if (params.random) qs.set('random', '1');
    return this.request<{ total: number; items: CouponTemplate[] }>('GET', `/api/v1/catalogs/coupons?${qs.toString()}`);
  }

  offerCoupon(spaceId: string, input: { templateId: string; toId: MemberId; proposedDate: string; note?: string }) {
    return this.request<OfferedCoupon>('POST', `/api/v1/spaces/${encodeURIComponent(spaceId)}/coupons`, input);
  }

  respondCoupon(
    spaceId: string,
    id: string,
    input: { action: 'accept' | 'accept_new_date' | 'refuse'; newDate?: string },
  ) {
    return this.request<OfferedCoupon>(
      'POST',
      `/api/v1/spaces/${encodeURIComponent(spaceId)}/coupons/${encodeURIComponent(id)}/respond`,
      input,
    );
  }

  createDispute(
    spaceId: string,
    input: { reason: DisputeReason; tension: number; description: string; location?: string },
  ) {
    return this.request<Dispute>('POST', `/api/v1/spaces/${encodeURIComponent(spaceId)}/disputes`, input);
  }

  analyzeChat(rawText: string) {
    return this.request<AdvisorAnalysis>('POST', '/api/v1/coach/analyze-chat', { rawText });
  }

  subscribeSpace(spaceId: string, onEvent: (event: RealtimeEventDTO) => void): () => void {
    if (typeof EventSource === 'undefined' || !this.token) return () => {};
    const url = `${this.baseUrl}/api/v1/spaces/${encodeURIComponent(spaceId)}/stream?token=${encodeURIComponent(this.token)}`;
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
