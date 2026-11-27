/**
 * Pont de synchronisation hybride Web <-> Backend unifié (@lovandup/api).
 *
 * - Si le serveur API (port 4000, proxifié via `/api`) répond, les sessions et mutations
 *   sont synchronisées en temps réel (REST + SSE) avec les apps natives iOS et Android.
 * - Regroupement (debounce) des envois snapshot & déduplication des rafraîchissements SSE
 *   pour préserver la bande passante et éviter toute condition de course.
 * - Si le serveur API est éteint, l'app Web continue de fonctionner de façon transparente en localStorage.
 */
import { LovAndUpApiClient, type RealtimeEventDTO, type SpaceSnapshotDTO } from '@lovandup/api-contract';
import type { AppState } from '@lovandup/core';

const API_TOKEN_KEY = 'lovandup_api_jwt';
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
const PUSH_DEBOUNCE_MS = 250;
const PULL_COALESCE_MS = 140;

export const webApiClient = new LovAndUpApiClient(API_BASE);

const storedToken = typeof localStorage !== 'undefined' ? localStorage.getItem(API_TOKEN_KEY) : null;
if (storedToken) webApiClient.setToken(storedToken);

export function persistApiToken(token: string | null) {
  webApiClient.setToken(token);
  if (typeof localStorage === 'undefined') return;
  if (token) localStorage.setItem(API_TOKEN_KEY, token);
  else localStorage.removeItem(API_TOKEN_KEY);
}

let cachedReachable: boolean | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let lastLocalPushAt = 0;

/** Vérifie rapidement si le backend unifié est joignable (mise en cache légère). */
export async function isBackendReachable(force = false): Promise<boolean> {
  if (!force && cachedReachable !== null) return cachedReachable;
  try {
    const res = await webApiClient.health();
    cachedReachable = Boolean(res.ok);
  } catch {
    cachedReachable = false;
  }
  return cachedReachable;
}

/** Pousse le snapshot courant de l'espace vers le backend avec regroupement (debounce 250 ms). */
export function pushStateToBackend(state: AppState): void {
  if (!state.onboardingDone || !state.spaceId || !webApiClient.getToken()) return;
  if (pushTimer) clearTimeout(pushTimer);

  const spaceId = state.spaceId;
  pushTimer = setTimeout(() => {
    pushTimer = null;
    lastLocalPushAt = Date.now();
    void webApiClient
      .syncSnapshot(spaceId, {
        theme: state.theme,
        space: {
          id: spaceId,
          inviteCode: state.inviteCode,
          mode: state.mode,
          startDate: state.startDate,
          createdAt: state.startDate,
          joinedMemberIds: state.joinedMemberIds,
          members: state.members,
          inviteUsedBy: [],
          coupleStatus: state.coupleStatus,
        },
        moods: state.moods,
        events: state.events,
        customEventCategories: state.customEventCategories ?? [],
        disputes: state.disputes,
        plannedEvents: state.plannedEvents,
        quizQuestions: state.quizQuestions,
        truthDareChallenges: state.truthDareChallenges ?? [],
        offeredCoupons: state.offeredCoupons ?? [],
      })
      .catch(() => {
        /* mode dégradé localStorage silencieux si backend coupé */
      });
  }, PUSH_DEBOUNCE_MS);
}

/**
 * S'abonne au flux temps réel SSE pour refléter immédiatement les actions iOS / Android sur le Web.
 * Ignore l'écho immédiat de son propre `snapshot.synced` et regroupe les rafales d'événements.
 */
export function subscribeToRemoteSpace(
  spaceId: string,
  onSnapshot: (snap: SpaceSnapshotDTO) => void,
): () => void {
  if (!spaceId || !webApiClient.getToken()) return () => {};
  let pullTimer: ReturnType<typeof setTimeout> | null = null;
  let inFlight = false;
  let pendingAgain = false;

  const pullNow = () => {
    if (inFlight) {
      pendingAgain = true;
      return;
    }
    inFlight = true;
    void webApiClient
      .getSnapshot(spaceId)
      .then((snap) => onSnapshot(snap))
      .catch(() => {})
      .finally(() => {
        inFlight = false;
        if (pendingAgain) {
          pendingAgain = false;
          pullNow();
        }
      });
  };

  const unsubscribe = webApiClient.subscribeSpace(spaceId, (ev: RealtimeEventDTO) => {
    if (ev.type !== 'space.updated') return;
    // Évite un aller-retour redondant juste après notre propre push local
    if (ev.reason === 'snapshot.synced' && Date.now() - lastLocalPushAt < 1200) return;
    if (pullTimer) clearTimeout(pullTimer);
    pullTimer = setTimeout(() => {
      pullTimer = null;
      pullNow();
    }, PULL_COALESCE_MS);
  });

  return () => {
    if (pullTimer) clearTimeout(pullTimer);
    unsubscribe();
  };
}
