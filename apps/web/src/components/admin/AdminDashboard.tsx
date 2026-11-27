/**
 * Console d'administration Web classique lov&Up (sidebar fixe + barre de commande).
 * Centralise la télémétrie live (`/api/v1/admin/overview` avec bascule locale transparente)
 * et dessert les 9 vues de pilotage sans rechargements superflus.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Code2,
  Database,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from '../layout/Logo';
import { useApp } from '../../store/AppContext';
import { cx } from '../../lib/utils';
import type { AdminSession } from '../../lib/adminAuth';
import {
  buildLocalFallbackTelemetry,
  fetchAdminTelemetry,
  type AdminTelemetryResult,
} from '../../services/adminApi';
import { AdminOverview } from './AdminOverview';
import { AdminSpacesPanel } from './AdminSpacesPanel';
import { AdminProductActivity } from './AdminProductActivity';
import { AdminDatabase } from './AdminDatabase';
import { AdminCatalogs } from './AdminCatalogs';
import { AdminPartners } from './AdminPartners';
import { AdminJsonStudio } from './AdminJsonStudio';
import { AdminDesignPanel } from './AdminDesignPanel';
import { AdminSecurity } from './AdminSecurity';
import { AdminActionButton, AdminStatusBadge } from './AdminPrimitives';

export type AdminSectionId =
  | 'overview'
  | 'spaces'
  | 'activity'
  | 'catalogs'
  | 'partners'
  | 'database'
  | 'json'
  | 'design'
  | 'security';

interface NavItem {
  id: AdminSectionId;
  label: string;
  icon: LucideIcon;
  badge?: (t: AdminTelemetryResult) => string | undefined;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Pilotage',
    items: [
      { id: 'overview', label: 'Tableau de bord', icon: LayoutDashboard },
      {
        id: 'spaces',
        label: 'Espaces & Comptes',
        icon: Users,
        badge: (t) => `${t.data.kpis.spacesCount}`,
      },
      {
        id: 'activity',
        label: 'Activité & Médias',
        icon: Activity,
        badge: (t) =>
          t.data.kpis.disputesActive > 0 ? `${t.data.kpis.disputesActive}` : undefined,
      },
    ],
  },
  {
    title: 'Offre & Contenus',
    items: [
      {
        id: 'catalogs',
        label: 'Catalogues & Coupons',
        icon: BookOpen,
        badge: (t) => `${t.data.catalog.total}`,
      },
      { id: 'partners', label: 'Partenaires Pro', icon: Store },
    ],
  },
  {
    title: 'Données & Système',
    items: [
      { id: 'database', label: 'Bases de données', icon: Database },
      { id: 'json', label: 'JSON & Backups', icon: Code2 },
      { id: 'design', label: 'Design & Marque', icon: Palette },
      { id: 'security', label: 'Système & Sécurité', icon: ShieldCheck },
    ],
  },
];

const SECTION_LABEL: Record<AdminSectionId, string> = NAV_GROUPS.flatMap((g) => g.items).reduce(
  (acc, item) => ({ ...acc, [item.id]: item.label }),
  {} as Record<AdminSectionId, string>,
);

interface AdminDashboardProps {
  session: AdminSession;
  onLogout: () => void;
  onExit: () => void;
}

export function AdminDashboard({ session, onLogout, onExit }: AdminDashboardProps) {
  const { state } = useApp();
  const [section, setSection] = useState<AdminSectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [telemetry, setTelemetry] = useState<AdminTelemetryResult>(() => ({
    source: 'local',
    latencyMs: 0,
    data: buildLocalFallbackTelemetry(state),
  }));

  const loadTelemetry = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetchAdminTelemetry(state);
      setTelemetry(res);
    } finally {
      setRefreshing(false);
    }
  }, [state]);

  useEffect(() => {
    void loadTelemetry();
  }, [loadTelemetry]);

  // Raccourci clavier Cmd/Ctrl + K pour la palette de recherche rapide
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setCmdQuery('');
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const commandResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const navMatches = NAV_GROUPS.flatMap((g) => g.items)
      .filter((item) => !q || item.label.toLowerCase().includes(q) || item.id.includes(q))
      .map((item) => ({
        key: `nav-${item.id}`,
        group: 'Navigation',
        label: item.label,
        hint: `Section /${item.id}`,
        onSelect: () => {
          setSection(item.id);
          setCmdOpen(false);
        },
      }));

    const spaceMatches = telemetry.data.spaces
      .filter(
        (sp) =>
          !q ||
          sp.inviteCode.toLowerCase().includes(q) ||
          sp.members.some((m) => m.name.toLowerCase().includes(q)),
      )
      .slice(0, 5)
      .map((sp) => ({
        key: `sp-${sp.id}`,
        group: 'Espaces couples',
        label: `${sp.inviteCode} — ${sp.members.map((m) => m.name).join(' & ')}`,
        hint: `${sp.eventsCount} souvenirs · ${sp.joinedCount}/${sp.capacity}`,
        onSelect: () => {
          setSection('spaces');
          setCmdOpen(false);
        },
      }));

    const userMatches = telemetry.data.users
      .filter((u) => q && (u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)))
      .slice(0, 5)
      .map((u) => ({
        key: `u-${u.id}`,
        group: 'Utilisateurs',
        label: `${u.name} (${u.email})`,
        hint: `slot ${u.memberId}`,
        onSelect: () => {
          setSection('spaces');
          setCmdOpen(false);
        },
      }));

    return [...navMatches, ...spaceMatches, ...userMatches];
  }, [cmdQuery, telemetry.data.spaces, telemetry.data.users]);

  const handleSelectSection = (id: AdminSectionId) => {
    setSection(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* En-tête marque Console */}
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
        <div className="flex items-center gap-2">
          <Logo className="text-xl leading-none" />
          <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
            Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="grid h-7 w-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100 md:hidden"
          aria-label="Fermer le menu"
        >
          <X size={16} />
        </button>
      </div>

      {/* Statut de connexion backend */}
      <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <AdminStatusBadge tone={telemetry.source === 'api' ? 'success' : 'warning'} dot>
            {telemetry.source === 'api' ? 'API SQLite live' : 'Mode local'}
          </AdminStatusBadge>
          <span className="font-mono text-[10px] text-slate-400">
            v{telemetry.data.runtime.contractVersion}
          </span>
        </div>
        <p className="mt-1 truncate font-mono text-[10px] text-slate-500">
          {telemetry.source === 'api'
            ? `${telemetry.data.runtime.storage.journalMode} · ${telemetry.latencyMs} ms · ${telemetry.data.runtime.sse.totalConnections} SSE`
            : 'Serveur API :4000 hors ligne'}
        </p>
      </div>

      {/* Navigation groupée */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-2.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400">
              {group.title}
            </p>
            {group.items.map(({ id, label, icon: Icon, badge }) => {
              const active = section === id;
              const badgeVal = badge?.(telemetry);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectSection(id)}
                  className={cx(
                    'flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors',
                    active
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon size={15} className={active ? 'text-white' : 'text-slate-400'} />
                    <span className="truncate">{label}</span>
                  </span>
                  {badgeVal && (
                    <span
                      className={cx(
                        'admin-num rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold',
                        active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600',
                      )}
                    >
                      {badgeVal}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Pied de sidebar opérateur */}
      <div className="border-t border-slate-200 p-3">
        <div className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-xs">
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-800">{session.login}</p>
            <p className="text-[10px] text-slate-500">Administrateur</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Déconnexion"
            className="grid h-7 w-7 place-items-center rounded-md text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-slate-50 text-slate-900">
      {/* Sidebar desktop fixe */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-slate-200 bg-white md:block">
        {sidebarContent}
      </aside>

      {/* Tiroir mobile / tablette */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden
          />
          <aside className="relative z-10 h-full w-64 border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Colonne principale */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barre supérieure de commande */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 md:hidden"
              aria-label="Ouvrir la navigation"
            >
              <Menu size={16} />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <span className="hidden sm:inline">Administration</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="truncate font-semibold text-slate-900">{SECTION_LABEL[section]}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCmdQuery('');
                setCmdOpen(true);
              }}
              className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-500 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-800 sm:inline-flex"
            >
              <Search size={12} />
              <span>Accès rapide…</span>
              <kbd className="rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[10px] text-slate-400">
                ⌘K
              </kbd>
            </button>
            <span className="hidden font-mono text-[11px] text-slate-400 xl:inline">
              Synchro :{' '}
              {new Date(telemetry.data.generatedAt).toLocaleTimeString('fr-FR', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
            <AdminActionButton
              variant="secondary"
              onClick={() => void loadTelemetry()}
              disabled={refreshing}
              icon={<RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />}
            >
              <span className="hidden sm:inline">Actualiser</span>
            </AdminActionButton>
            <AdminActionButton variant="ghost" onClick={onExit} icon={<ArrowLeft size={13} />}>
              <span className="hidden sm:inline">Application</span>
            </AdminActionButton>
          </div>
        </header>

        {/* Contenu principal large & aéré */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 lg:px-8">
          {section === 'overview' && (
            <AdminOverview
              telemetry={telemetry}
              onRefresh={loadTelemetry}
              onGoSection={setSection}
            />
          )}
          {section === 'spaces' && (
            <AdminSpacesPanel telemetry={telemetry} onOpenDatabase={() => setSection('database')} />
          )}
          {section === 'activity' && <AdminProductActivity telemetry={telemetry} />}
          {section === 'catalogs' && <AdminCatalogs />}
          {section === 'partners' && <AdminPartners />}
          {section === 'database' && <AdminDatabase />}
          {section === 'json' && <AdminJsonStudio />}
          {section === 'design' && <AdminDesignPanel />}
          {section === 'security' && <AdminSecurity session={session} telemetry={telemetry} />}
        </main>
      </div>

      {/* Palette de commande rapide Cmd/Ctrl + K */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/35 px-4 pt-20"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-200 px-3.5 py-2.5">
              <Search size={15} className="text-slate-400" />
              <input
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Aller à une section, un espace (RH2026) ou un e-mail…"
                className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="rounded border border-slate-200 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 hover:bg-slate-50"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {commandResults.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-slate-500">Aucun résultat.</p>
              ) : (
                commandResults.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.onSelect}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-xs transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        {item.group}
                      </span>
                      <span className="font-medium text-slate-900">{item.label}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">{item.hint}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
