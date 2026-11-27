import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppState, Member, MemberId, SpaceRecord } from '../types';
import { MEMBER_ORDER, STATE_VERSION, makeDemoState } from '../data/mockData';
import { STORAGE_KEY } from '../config/brand';
import { ENABLE_TROUPLE } from '../config/features';
import { DEFAULT_THEME, applyTheme, getDesignProfile, isThemeId, type DesignProfile } from '../theme/themes';
import {
  SPACE_DATA_STORAGE_KEY,
  SPACES_STORAGE_KEY,
  buildInviteUrl,
  capacityForMode,
  ensureRaphHortenseHistorySeeded,
  loadSpaceContent,
  reconcileSpaceWithAccounts,
  saveSpaceContent,
  syncStateToSpaceRegistry,
} from './spacesStore';
import { USERS_STORAGE_KEY, ensureUsersSeeded, loadUserAccounts, syncUserAccountProfile } from '../lib/userAuth';
import { persistApiToken, pushStateToBackend, subscribeToRemoteSpace } from '../services/syncClient';
import { uid } from '../lib/utils';

export { STORAGE_KEY };

interface AppContextValue {
  state: AppState;
  design: DesignProfile;
  update: (updater: (s: AppState) => AppState) => void;
  me: Member;
  activeMembers: Member[];
  partners: Member[];
  capacity: number;
  isSpaceFull: boolean;
  pendingSlots: number;
  inviteUrl: string;
  enterSpace: (space: SpaceRecord, activeMemberId: MemberId) => void;
  enterDemo: (activeMemberId?: MemberId) => void;
  logoutUser: () => void;
  reopenOnboarding: () => void;
  resetDemo: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

/** Lit l'état persistant et applique les migrations légères (champs ajoutés). */
export function loadState(): AppState {
  ensureRaphHortenseHistorySeeded();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppState>;
      if (parsed && parsed.version === STATE_VERSION && parsed.members) {
        const mode = ENABLE_TROUPLE && parsed.mode === 'trouple' ? 'trouple' : 'couple';
        const defaultJoined = mode === 'trouple' ? MEMBER_ORDER : MEMBER_ORDER.slice(0, 2);
        const spaceId = parsed.spaceId ?? 'space-demo-main';
        const reconciled = reconcileSpaceWithAccounts(spaceId, loadUserAccounts());
        const baseJoined =
          Array.isArray(parsed.joinedMemberIds) && parsed.joinedMemberIds.length > 0
            ? parsed.joinedMemberIds
            : defaultJoined;
        const mergedJoined = reconciled
          ? Array.from(new Set<MemberId>([...reconciled.joinedMemberIds, ...baseJoined]))
          : baseJoined;
        const mergedMembers = reconciled
          ? {
              ...reconciled.members,
              [parsed.activeMemberId ?? 'alex']: parsed.members[parsed.activeMemberId ?? 'alex'],
            }
          : parsed.members;
        const savedSnap = loadSpaceContent(spaceId);
        // Si un historique fictif a enrichi `lovandup_space_data` (ex: Raphaël & Hortense), on le fusionne proprement
        const mergedMoods =
          savedSnap && savedSnap.moods.length > (parsed.moods?.length ?? 0)
            ? savedSnap.moods
            : parsed.moods ?? [];
        const mergedEvents =
          savedSnap && savedSnap.events.length > (parsed.events?.length ?? 0)
            ? savedSnap.events
            : parsed.events ?? [];
        return {
          ...(parsed as AppState),
          theme: isThemeId(parsed.theme) ? parsed.theme : DEFAULT_THEME,
          onboardingDone: typeof parsed.onboardingDone === 'boolean' ? parsed.onboardingDone : false,
          spaceId,
          joinedMemberIds: mergedJoined,
          members: mergedMembers,
          coupleStatus: reconciled?.coupleStatus ?? parsed.coupleStatus,
          moods: mergedMoods,
          events: mergedEvents,
          customEventCategories: Array.isArray(savedSnap?.customEventCategories)
            ? savedSnap.customEventCategories
            : Array.isArray(parsed.customEventCategories)
              ? parsed.customEventCategories
              : [],
          plannedEvents: Array.isArray(savedSnap?.plannedEvents)
            ? savedSnap.plannedEvents
            : Array.isArray(parsed.plannedEvents)
              ? parsed.plannedEvents
              : [],
          quizQuestions: Array.isArray(savedSnap?.quizQuestions)
            ? savedSnap.quizQuestions
            : Array.isArray(parsed.quizQuestions)
              ? parsed.quizQuestions
              : [],
          truthDareChallenges: Array.isArray(savedSnap?.truthDareChallenges)
            ? savedSnap.truthDareChallenges
            : Array.isArray(parsed.truthDareChallenges)
              ? parsed.truthDareChallenges
              : [],
          offeredCoupons: Array.isArray(savedSnap?.offeredCoupons)
            ? savedSnap.offeredCoupons
            : Array.isArray(parsed.offeredCoupons)
              ? parsed.offeredCoupons
              : [],
        };
      }
    }
  } catch {
    /* données corrompues : on repart proprement */
  }
  return makeDemoState(false);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const skipNextRemotePush = useRef(false);

  // Sauvegarde automatique + synchro avec le registre local ET le backend unifié (@lovandup/api)
  useEffect(() => {
    void ensureUsersSeeded();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      if (state.onboardingDone) {
        syncStateToSpaceRegistry(state);
        saveSpaceContent(state.spaceId, {
          moods: state.moods,
          missions: state.missions,
          events: state.events,
          customEventCategories: state.customEventCategories ?? [],
          disputes: state.disputes,
          plannedEvents: state.plannedEvents,
          quizQuestions: state.quizQuestions,
          truthDareChallenges: state.truthDareChallenges ?? [],
          offeredCoupons: state.offeredCoupons ?? [],
        });
        const activeMem = state.members[state.activeMemberId];
        if (activeMem) {
          syncUserAccountProfile(state.spaceId, state.activeMemberId, {
            name: activeMem.name,
            emoji: activeMem.emoji,
            email: activeMem.email,
          });
        }
      }
    } catch (err) {
      console.warn('[lov&Up] Sauvegarde impossible (quota localStorage ?)', err);
    }

    if (skipNextRemotePush.current) {
      skipNextRemotePush.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void pushStateToBackend(state);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [state]);

  // Synchronisation temps réel SSE depuis @lovandup/api (reflète en direct les actions iOS / Android)
  useEffect(() => {
    if (!state.onboardingDone || !state.spaceId) return;
    return subscribeToRemoteSpace(state.spaceId, (remote) => {
      skipNextRemotePush.current = true;
      setState((prev) => ({
        ...prev,
        theme: isThemeId(remote.theme) ? remote.theme : prev.theme,
        joinedMemberIds: remote.space.joinedMemberIds,
        members: remote.space.members,
        coupleStatus: remote.space.coupleStatus ?? prev.coupleStatus,
        moods: remote.moods,
        events: remote.events,
        customEventCategories: remote.customEventCategories,
        disputes: remote.disputes,
        plannedEvents: remote.plannedEvents,
        quizQuestions: remote.quizQuestions,
        truthDareChallenges: remote.truthDareChallenges,
        offeredCoupons: remote.offeredCoupons,
      }));
    });
  }, [state.onboardingDone, state.spaceId]);

  // Thème visuel
  useEffect(() => applyTheme(state.theme), [state.theme]);

  // Synchronisation inter-onglets : si le partenaire rejoint, répond au quiz ou planifie un moment
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== SPACES_STORAGE_KEY && e.key !== USERS_STORAGE_KEY && e.key !== SPACE_DATA_STORAGE_KEY) return;
      setState((prev) => {
        if (!prev.onboardingDone) return prev;
        const reconciled = reconcileSpaceWithAccounts(prev.spaceId, loadUserAccounts());
        const snap = loadSpaceContent(prev.spaceId);
        const mergedJoined = reconciled
          ? Array.from(new Set<MemberId>([...reconciled.joinedMemberIds, ...prev.joinedMemberIds]))
          : prev.joinedMemberIds;
        return {
          ...prev,
          joinedMemberIds: mergedJoined,
          members: reconciled
            ? {
                ...reconciled.members,
                [prev.activeMemberId]: prev.members[prev.activeMemberId],
              }
            : prev.members,
          coupleStatus: reconciled?.coupleStatus ?? prev.coupleStatus,
          ...(snap
            ? {
                moods: snap.moods,
                missions: snap.missions,
                events: snap.events,
                customEventCategories: snap.customEventCategories ?? prev.customEventCategories ?? [],
                disputes: snap.disputes,
                plannedEvents: snap.plannedEvents ?? prev.plannedEvents,
                quizQuestions: snap.quizQuestions ?? prev.quizQuestions,
                truthDareChallenges: snap.truthDareChallenges ?? prev.truthDareChallenges ?? [],
                offeredCoupons: snap.offeredCoupons ?? prev.offeredCoupons ?? [],
              }
            : {}),
        };
      });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const update = useCallback((updater: (s: AppState) => AppState) => setState((s) => updater(s)), []);

  const enterSpace = useCallback((space: SpaceRecord, activeMemberId: MemberId) => {
    const saved = loadSpaceContent(space.id);
    setState((prev) => {
      const sameSpace = prev.spaceId === space.id;
      const moods = saved ? saved.moods : sameSpace ? prev.moods : [];
      const missions = saved ? saved.missions : sameSpace ? prev.missions : [];
      const disputes = saved ? saved.disputes : sameSpace ? prev.disputes : [];
      const plannedEvents = saved?.plannedEvents ?? (sameSpace ? prev.plannedEvents : []);
      const quizQuestions = saved?.quizQuestions ?? (sameSpace ? prev.quizQuestions : []);
      const truthDareChallenges = saved?.truthDareChallenges ?? (sameSpace ? prev.truthDareChallenges : []);
      const offeredCoupons = saved?.offeredCoupons ?? (sameSpace ? prev.offeredCoupons : []);
      const customEventCategories = saved?.customEventCategories ?? (sameSpace ? prev.customEventCategories : []);
      const existingEvents = saved ? saved.events : sameSpace ? prev.events : [];
      const events =
        existingEvents.length > 0
          ? existingEvents
          : [
              {
                id: uid(),
                title: 'Le début de notre histoire',
                date: space.startDate,
                category: 'Première fois' as const,
                description: 'Premier jalon enregistré lors de la création de votre espace lov&Up.',
              },
            ];

      return {
        version: STATE_VERSION,
        theme: prev.theme,
        onboardingDone: true,
        spaceId: space.id,
        mode: space.mode,
        activeMemberId,
        joinedMemberIds: space.joinedMemberIds,
        members: space.members,
        inviteCode: space.inviteCode,
        startDate: space.startDate,
        coupleStatus: space.coupleStatus,
        moods,
        missions,
        events,
        customEventCategories,
        disputes,
        plannedEvents,
        quizQuestions,
        truthDareChallenges,
        offeredCoupons,
      };
    });
  }, []);

  const enterDemo = useCallback((activeMemberId: MemberId = 'alex') => {
    setState((s) => ({ ...makeDemoState(true), activeMemberId, theme: s.theme }));
  }, []);

  const logoutUser = useCallback(() => {
    persistApiToken(null);
    setState((s) => ({ ...s, onboardingDone: false }));
  }, []);

  const reopenOnboarding = useCallback(() => {
    setState((s) => ({ ...s, onboardingDone: false }));
  }, []);

  const resetDemo = useCallback(() => setState((s) => ({ ...makeDemoState(true), theme: s.theme })), []);

  const value = useMemo<AppContextValue>(() => {
    const capacity = capacityForMode(state.mode);
    const allowedIds = MEMBER_ORDER.slice(0, capacity);
    const joinedIds = state.joinedMemberIds.filter((id) => allowedIds.includes(id));
    const effectiveIds: MemberId[] = joinedIds.length > 0 ? joinedIds : ['alex'];
    const activeMembers = effectiveIds.map((id) => state.members[id]);
    const activeId = effectiveIds.includes(state.activeMemberId) ? state.activeMemberId : effectiveIds[0];
    const me = state.members[activeId];
    const pendingSlots = Math.max(0, capacity - effectiveIds.length);

    return {
      state,
      design: getDesignProfile(state.theme),
      update,
      me,
      activeMembers,
      partners: activeMembers.filter((m) => m.id !== me.id),
      capacity,
      isSpaceFull: pendingSlots === 0,
      pendingSlots,
      inviteUrl: buildInviteUrl(state.inviteCode),
      enterSpace,
      enterDemo,
      logoutUser,
      reopenOnboarding,
      resetDemo,
    };
  }, [state, update, enterSpace, enterDemo, logoutUser, reopenOnboarding, resetDemo]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp doit être utilisé dans <AppProvider>');
  return ctx;
}
