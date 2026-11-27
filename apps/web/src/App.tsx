import { Suspense, lazy, useCallback, useEffect, useState, type ComponentType } from 'react';
import type { TabId } from './types';
import { DEFAULT_TAB, ENABLED_TABS } from './config/navigation';
import { useApp } from './store/AppContext';
import { extractInviteCodeFromUrl } from './store/spacesStore';
import { Header } from './components/layout/Header';
import { BottomNav } from './components/layout/BottomNav';
import { TodayTab } from './components/today/TodayTab';

// Chargement différé (code-splitting) des écrans secondaires, sheets et portails pro
const MomentsTab = lazy(() => import('./components/moments/MomentsTab').then((m) => ({ default: m.MomentsTab })));
const PartnersTab = lazy(() => import('./components/partners/PartnersTab').then((m) => ({ default: m.PartnersTab })));
const GamesTab = lazy(() => import('./components/games/GamesTab').then((m) => ({ default: m.GamesTab })));
const CoachTab = lazy(() => import('./components/coach/CoachTab').then((m) => ({ default: m.CoachTab })));
const ProfileSheet = lazy(() => import('./components/profile/ProfileSheet').then((m) => ({ default: m.ProfileSheet })));
const OnboardingFlow = lazy(() => import('./components/onboarding/OnboardingFlow').then((m) => ({ default: m.OnboardingFlow })));
const AdminGate = lazy(() => import('./components/admin/AdminGate').then((m) => ({ default: m.AdminGate })));
const PartnerGate = lazy(() => import('./components/partner-portal/PartnerGate').then((m) => ({ default: m.PartnerGate })));

export interface TabScreenProps {
  isActive: boolean;
}

/** Registre onglet → écran. Ajouter un écran = 1 ligne ici + 1 entrée dans config/navigation.ts */
const TAB_SCREENS: Record<TabId, ComponentType<TabScreenProps>> = {
  today: TodayTab,
  moments: MomentsTab,
  partners: PartnersTab,
  games: GamesTab,
  coach: CoachTab,
};

type PlatformSurface = 'app' | 'admin' | 'partner';

function detectSurface(): PlatformSurface {
  const { hash, pathname } = window.location;
  if (hash === '#admin' || pathname === '/admin') return 'admin';
  if (hash === '#partner' || pathname === '/partner') return 'partner';
  return 'app';
}

export default function App() {
  const { state, logoutUser } = useApp();
  const [tab, setTab] = useState<TabId>(DEFAULT_TAB);
  const [visited, setVisited] = useState<Set<TabId>>(() => new Set([DEFAULT_TAB]));
  const [profileOpen, setProfileOpen] = useState(false);
  const [surface, setSurface] = useState<PlatformSurface>(detectSurface);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => extractInviteCodeFromUrl());

  const openSurface = useCallback((next: PlatformSurface) => {
    setProfileOpen(false);
    setSurface(next);
    if (next === 'admin') window.history.pushState(null, '', '#admin');
    else if (next === 'partner') window.history.pushState(null, '', '#partner');
    else window.history.pushState(null, '', '/');
  }, []);

  const openPartnerInvite = useCallback(
    (code: string) => {
      setProfileOpen(false);
      logoutUser();
      setPendingInviteCode(code);
    },
    [logoutUser],
  );

  // Synchronise avec l'URL (#admin, /admin, #partner, /partner, ?invite=CODE) + raccourci Ctrl/Cmd+Shift+A
  useEffect(() => {
    const sync = () => {
      setSurface(detectSurface());
      const code = extractInviteCodeFromUrl();
      if (code) setPendingInviteCode(code);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        openSurface(detectSurface() === 'admin' ? 'app' : 'admin');
      }
    };
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
      window.removeEventListener('keydown', onKey);
    };
  }, [openSurface]);

  useEffect(() => {
    if (state.onboardingDone && pendingInviteCode && !extractInviteCodeFromUrl()) {
      setPendingInviteCode(null);
    }
  }, [state.onboardingDone, pendingInviteCode]);

  const switchTab = (next: TabId) => {
    setTab(next);
    setVisited((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
  };

  useEffect(() => {
    if (surface === 'app') window.scrollTo({ top: 0 });
  }, [tab, surface]);

  // 1. Plateforme Back-Office Administrateur (/admin)
  if (surface === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="grid min-h-dvh place-items-center bg-paper text-sm font-semibold text-muted">
            Chargement du Back-Office…
          </div>
        }
      >
        <AdminGate onExit={() => openSurface('app')} />
      </Suspense>
    );
  }

  // 2. Plateforme dédiée Portail Partenaires Pro (/partner)
  if (surface === 'partner') {
    return (
      <Suspense
        fallback={
          <div className="grid min-h-dvh place-items-center bg-paper text-sm font-semibold text-muted">
            Chargement de l’Espace Partenaires Pro…
          </div>
        }
      >
        <PartnerGate onExit={() => openSurface('app')} />
      </Suspense>
    );
  }

  // 3. Parcours d'inscription / lien d'invitation (?invite=CODE)
  if (!state.onboardingDone || pendingInviteCode) {
    return (
      <Suspense
        fallback={
          <div className="grid min-h-dvh place-items-center bg-paper text-sm font-semibold text-muted">
            Préparation de ton espace…
          </div>
        }
      >
        <OnboardingFlow
          initialInviteCode={pendingInviteCode}
          onDone={() => {
            setPendingInviteCode(null);
            setTab(DEFAULT_TAB);
            window.scrollTo({ top: 0 });
          }}
        />
      </Suspense>
    );
  }

  // 4. Application mobile principale lov&Up (canevas Apple Liquid Glass)
  return (
    <div className="min-h-dvh overflow-x-clip bg-paper">
      <div className="app-glass-canvas relative mx-auto flex min-h-dvh max-w-md flex-col overflow-x-clip border-x border-[var(--glass-stroke)] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.18)]">
        <Header onOpenProfile={() => setProfileOpen(true)} />
        <main className="w-full min-w-0 flex-1 px-4 pb-[calc(6.75rem+env(safe-area-inset-bottom))] pt-4">
          {ENABLED_TABS.map(({ id }) => {
            if (!visited.has(id)) return null;
            const Screen = TAB_SCREENS[id];
            const isActive = tab === id;
            return (
              <div
                key={id}
                hidden={!isActive}
                className={isActive ? 'w-full min-w-0 animate-fade-up' : 'w-full min-w-0'}
              >
                <Suspense
                  fallback={
                    <div className="grid min-h-[45vh] place-items-center text-xs font-semibold text-muted">
                      Chargement…
                    </div>
                  }
                >
                  <Screen isActive={isActive} />
                </Suspense>
              </div>
            );
          })}
        </main>
        <BottomNav tab={tab} onChange={switchTab} />
      </div>
      {profileOpen && (
        <Suspense fallback={null}>
          <ProfileSheet
            open={profileOpen}
            onClose={() => setProfileOpen(false)}
            onOpenAdmin={() => openSurface('admin')}
            onOpenPartnerPortal={() => openSurface('partner')}
            onSimulatePartnerInvite={openPartnerInvite}
          />
        </Suspense>
      )}
    </div>
  );
}
