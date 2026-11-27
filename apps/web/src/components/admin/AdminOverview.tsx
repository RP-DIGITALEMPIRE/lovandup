/**
 * Tableau de bord exécutif du Back-Office lov&Up.
 * Agrège la télémétrie backend unifiée (SQLite WAL, SSE, 1 500 coupons, médias compressés,
 * parité Web / iOS / Android) et l'écosystème Partenaires Pro dans une interface sobre.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  CalendarHeart,
  CheckCircle2,
  Database,
  Download,
  Gift,
  HeartHandshake,
  HeartPulse,
  Image as ImageIcon,
  Radio,
  RotateCcw,
  Server,
  Smartphone,
  Store,
  Users,
} from 'lucide-react';
import { formatMediaBytes } from '@lovandup/core';
import { useApp } from '../../store/AppContext';
import { useToast } from '../ui';
import { loadCatalogs, resetCatalogs } from '../../store/catalogStore';
import { loadAllSpaceContent, loadSpaces, resetSpacesRegistry } from '../../store/spacesStore';
import {
  ensurePartnersSeeded,
  loadBookings,
  loadOffers,
  loadPartners,
  resetPartnersPlatform,
} from '../../store/partnersStore';
import { ensureUsersSeeded, loadUserAccounts, resetUsersRegistry } from '../../lib/userAuth';
import { clearDesignOverrides, loadDesignOverrides } from '../../theme/customTokens';
import { logAdminEvent } from '../../lib/adminAuth';
import { todayISO } from '../../lib/utils';
import { fetchAdminBackendExport, type AdminTelemetryResult } from '../../services/adminApi';
import type { AdminSectionId } from './AdminDashboard';
import {
  AdminActionButton,
  AdminBarRow,
  AdminKpiCard,
  AdminPageHeader,
  AdminPanel,
  AdminStatusBadge,
} from './AdminPrimitives';

interface AdminOverviewProps {
  telemetry: AdminTelemetryResult;
  onRefresh: () => Promise<void>;
  onGoSection: (section: AdminSectionId) => void;
}

function formatUptime(sec: number): string {
  if (sec <= 0) return '—';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function AdminOverview({ telemetry, onRefresh, onGoSection }: AdminOverviewProps) {
  const { state, resetDemo } = useApp();
  const toast = useToast();
  const [tick, setTick] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const refresh = () => setTick((t) => t + 1);
    void Promise.all([ensurePartnersSeeded(), ensureUsersSeeded()]).then(refresh);
    window.addEventListener('lovandup:partners-updated', refresh);
    window.addEventListener('lovandup:users-updated', refresh);
    return () => {
      window.removeEventListener('lovandup:partners-updated', refresh);
      window.removeEventListener('lovandup:users-updated', refresh);
    };
  }, []);

  const partnerStats = useMemo(() => {
    void tick;
    const partners = loadPartners();
    const offers = loadOffers();
    const bookings = loadBookings();
    return {
      partnersCount: partners.length,
      activePartners: partners.filter((p) => p.status === 'active').length,
      activeOffers: offers.filter((o) => o.active).length,
      bookingsCount: bookings.length,
      newBookings: bookings.filter((b) => b.status === 'new').length,
      totalRevenue: bookings.reduce((acc, b) => acc + (b.amount || 0), 0),
    };
  }, [tick]);

  const { data, source, latencyMs } = telemetry;
  const { kpis, runtime, mediaAudit, catalog, breakdowns } = data;

  const exportFullBackup = async () => {
    const backendDump = source === 'api' ? await fetchAdminBackendExport() : null;
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'lov&Up',
      contractVersion: runtime.contractVersion,
      source,
      telemetry: data,
      backendSqlite: backendDump,
      localBackup: {
        state,
        users: loadUserAccounts(),
        spaces: loadSpaces(),
        spaceData: loadAllSpaceContent(),
        partners: loadPartners(),
        partnerOffers: loadOffers(),
        partnerBookings: loadBookings(),
        catalogs: loadCatalogs(),
        designOverrides: loadDesignOverrides(),
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lovandup-backup-complet-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logAdminEvent('Export sauvegarde complète', `Backup plateforme ${backendDump ? 'SQLite + local' : 'local'}`);
    toast(backendDump ? 'Sauvegarde complète (SQLite + local) téléchargée' : 'Sauvegarde locale téléchargée', 'success');
  };

  const resetAllPlatform = async () => {
    resetDemo();
    resetCatalogs();
    resetSpacesRegistry();
    await resetUsersRegistry();
    await resetPartnersPlatform();
    clearDesignOverrides();
    setTick((t) => t + 1);
    await onRefresh();
    logAdminEvent(
      'Réinitialisation globale',
      'Bases locales utilisateurs, espaces, partenaires, catalogues et design restaurées',
      'warning',
    );
    toast('Bases locales réinitialisées aux valeurs de démonstration', 'success');
  };

  const totalThemeCount = Object.values(breakdowns.themesDistribution).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Pilotage exécutif"
        title="Vue d’ensemble de la plateforme"
        description="Indicateurs temps réel multi-applications (Web PWA, iOS SwiftUI, Android Compose) et santé infrastructure."
        actions={
          <>
            <AdminActionButton variant="secondary" onClick={() => void exportFullBackup()} icon={<Download size={13} />}>
              Exporter sauvegarde
            </AdminActionButton>
            <AdminActionButton variant="primary" onClick={() => onGoSection('database')} icon={<Database size={13} />}>
              Explorer les bases
            </AdminActionButton>
          </>
        }
      />

      {/* 1. Bandeau 6 KPIs essentiels */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <AdminKpiCard
          label="Utilisateurs & Espaces"
          value={`${kpis.usersCount} comptes`}
          sub={`${kpis.spacesCount} espaces (${kpis.completeSpaces} complets · ${kpis.openInviteSpaces} ouvert)`}
          icon={Users}
          badge={`${kpis.fillRatePct} % complets`}
          badgeTone={kpis.fillRatePct >= 60 ? 'success' : 'neutral'}
        />
        <AdminKpiCard
          label="Météo 5 axes (Cockpit)"
          value={kpis.avgRelationScore != null ? `${kpis.avgRelationScore}/20` : '—'}
          sub={`${kpis.moodsCount} check-ins · perso moy. ${kpis.avgPersonalScore != null ? `${kpis.avgPersonalScore}/20` : '—'}`}
          icon={HeartPulse}
          badge="5 axes"
          badgeTone="info"
        />
        <AdminKpiCard
          label="Offrir & Douceur"
          value={`${kpis.couponsOfferedCount + kpis.challengesCount} échanges`}
          sub={`${kpis.couponsOfferedCount} coupons · ${kpis.challengesCount} défis (${kpis.challengesPointsAwarded} pts)`}
          icon={Gift}
          badge={`${catalog.total} coupons`}
          badgeTone="neutral"
        />
        <AdminKpiCard
          label="Moments & Médias compressés"
          value={`${kpis.eventsCount} souvenirs`}
          sub={`${mediaAudit.totalPhotos} photo(s) · ${formatMediaBytes(mediaAudit.totalBytes)} (${mediaAudit.complianceRatePct} % <= 180 Ko)`}
          icon={CalendarHeart}
          badge={mediaAudit.complianceRatePct === 100 ? 'Conforme' : 'À vérifier'}
          badgeTone={mediaAudit.complianceRatePct === 100 ? 'success' : 'warning'}
        />
        <AdminKpiCard
          label="Coach (cycle 5 statuts)"
          value={`${kpis.disputesActive} / ${kpis.disputesResolved}`}
          sub={
            kpis.avgDisputeRepairDays != null
              ? `Actives / résolues · délai moy. ${kpis.avgDisputeRepairDays} j`
              : `${kpis.disputesCount} tension(s) enregistrée(s) au total`
          }
          icon={HeartHandshake}
          badge={kpis.disputesActive > 0 ? `${kpis.disputesActive} en cours` : 'Apaisé'}
          badgeTone={kpis.disputesActive > 0 ? 'warning' : 'success'}
        />
        <AdminKpiCard
          label="Partenaires Pro & Revenus"
          value={`${partnerStats.activePartners}/${partnerStats.partnersCount} actifs`}
          sub={`${partnerStats.activeOffers} offres · ${partnerStats.bookingsCount} réservations (${partnerStats.totalRevenue} €)`}
          icon={Store}
          badge={partnerStats.newBookings > 0 ? `${partnerStats.newBookings} nouv.` : 'Stable'}
          badgeTone={partnerStats.newBookings > 0 ? 'info' : 'neutral'}
        />
      </div>

      {/* 2. Santé Infrastructure & Parité Multi-Plateformes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AdminPanel
            title="Santé Infrastructure & Backend unifié"
            subtitle={`Contrat API v${runtime.contractVersion} · ${runtime.storage.engine}`}
            action={
              <AdminStatusBadge tone={source === 'api' ? 'success' : 'warning'} dot>
                {source === 'api' ? `En ligne (${latencyMs} ms)` : 'Repli local'}
              </AdminStatusBadge>
            }
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-[10px] font-medium uppercase text-slate-500">Stockage DB</p>
                <p className="admin-num mt-1 text-base font-semibold text-slate-900">
                  {formatMediaBytes(runtime.storage.dbSizeBytes)}
                </p>
                <p className="font-mono text-[10px] text-slate-500">Mode {runtime.storage.journalMode}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-[10px] font-medium uppercase text-slate-500">Flux SSE live</p>
                <p className="admin-num mt-1 text-base font-semibold text-slate-900">
                  {runtime.sse.totalConnections}
                </p>
                <p className="text-[10px] text-slate-500">{runtime.sse.activeSpaces} espace(s) actif(s)</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-[10px] font-medium uppercase text-slate-500">Mémoire / Uptime</p>
                <p className="admin-num mt-1 text-base font-semibold text-slate-900">
                  {runtime.memoryRssMb > 0 ? `${runtime.memoryRssMb} Mo` : '—'}
                </p>
                <p className="font-mono text-[10px] text-slate-500">Up {formatUptime(runtime.uptimeSec)}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-[10px] font-medium uppercase text-slate-500">Politique photo</p>
                <p className="admin-num mt-1 text-base font-semibold text-slate-900">
                  &lt;= {formatMediaBytes(runtime.mediaPolicy.targetMaxBytes)}
                </p>
                <p className="font-mono text-[10px] text-slate-500">
                  Max {runtime.mediaPolicy.maxDimensionPx}px · Rejet {formatMediaBytes(runtime.mediaPolicy.hardMaxBytes)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono">
                <Server size={11} className="text-slate-400" /> {runtime.nodeVersion}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1">
                <CheckCircle2 size={11} className="text-emerald-600" /> Gzip &amp; ETag/304 actifs
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1">
                <ImageIcon size={11} className="text-emerald-600" /> Compression WebP / ImageIO / BitmapFactory
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono">
                <Radio size={11} className="text-slate-400" /> Cache RAM : {runtime.storage.cachedSnapshots} snapshots
              </span>
            </div>
          </AdminPanel>
        </div>

        <div className="lg:col-span-5">
          <AdminPanel
            title="Parité Multi-Applications (3 apps)"
            subtitle="Contrat unique généré depuis @lovandup/core."
            action={
              <AdminStatusBadge tone="success" dot>
                24 / 24 aligné
              </AdminStatusBadge>
            }
          >
            <div className="space-y-3">
              {runtime.platforms.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Smartphone size={15} className="shrink-0 text-slate-500" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">{p.label}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.featuresImplemented}/{p.featuresTotal} modules fonctionnels
                      </p>
                    </div>
                  </div>
                  <AdminStatusBadge tone="success" dot>
                    Opérationnel
                  </AdminStatusBadge>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
              <span>Feature flag Mode Trouple</span>
              <span className="font-mono font-semibold text-slate-700">
                {runtime.featureFlags.enableTrouple ? 'ACTIVÉ' : 'DÉSACTIVÉ (Couple 2)'}
              </span>
            </div>
          </AdminPanel>
        </div>
      </div>

      {/* 3. Répartition Catalogue 1 500 Coupons & Thèmes / Usages */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AdminPanel
          title="Référentiel Coupons Offrir (1 500 modèles)"
          subtitle="Répartition officielle par typologie et moyenne des points attribués."
          action={
            <AdminActionButton variant="ghost" onClick={() => onGoSection('catalogs')}>
              Ouvrir le catalogue
            </AdminActionButton>
          }
        >
          <div className="space-y-3">
            <AdminBarRow
              label="Coupons Mignons"
              value={catalog.mignon}
              total={catalog.total}
              hint={`moy. ${catalog.avgPointsByCategory.mignon} pts`}
              barClass="bg-emerald-700"
            />
            <AdminBarRow
              label="Coupons Sortie"
              value={catalog.sortie}
              total={catalog.total}
              hint={`moy. ${catalog.avgPointsByCategory.sortie} pts`}
              barClass="bg-slate-800"
            />
            <AdminBarRow
              label="Coupons Coquins (1 à 4 HOT · 125 par niveau)"
              value={catalog.coquin}
              total={catalog.total}
              hint={`moy. ${catalog.avgPointsByCategory.coquin} pts`}
              barClass="bg-amber-700"
            />
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 border-t border-slate-100 pt-3 text-center">
            {[1, 2, 3, 4].map((lvl) => (
              <div key={lvl} className="rounded-lg border border-slate-200 bg-slate-50 py-1.5">
                <p className="text-[10px] font-semibold uppercase text-slate-500">{lvl} HOT</p>
                <p className="admin-num font-mono text-xs font-semibold text-slate-900">
                  {catalog.hotDistribution[lvl] ?? 0}
                </p>
              </div>
            ))}
          </div>
        </AdminPanel>

        <AdminPanel
          title="Répartition des thèmes & activité Coach"
          subtitle="Préférences visuelles des espaces et taux de résolution des tensions."
          action={
            <AdminActionButton variant="ghost" onClick={() => onGoSection('activity')}>
              Voir l’activité
            </AdminActionButton>
          }
        >
          <div className="space-y-3">
            {Object.entries(breakdowns.themesDistribution).map(([themeId, count]) => (
              <AdminBarRow
                key={themeId}
                label={`Thème « ${themeId} »`}
                value={count}
                total={totalThemeCount}
                barClass="bg-slate-700"
              />
            ))}
            <div className="border-t border-slate-100 pt-3 space-y-2.5">
              <AdminBarRow
                label="Tensions Coach résolues"
                value={kpis.disputesResolved}
                total={Math.max(1, kpis.disputesCount)}
                barClass="bg-emerald-700"
              />
              <AdminBarRow
                label="Coupons acceptés ou utilisés"
                value={kpis.couponsAccepted + kpis.couponsUsed}
                total={Math.max(1, kpis.couponsOfferedCount)}
                barClass="bg-slate-900"
              />
            </div>
          </div>
        </AdminPanel>
      </div>

      {/* 4. Aperçu synthétique des espaces couples */}
      <AdminPanel
        title={`Espaces couples (${data.spaces.length})`}
        subtitle="Vue synthétique des comptes actifs sur la plateforme."
        action={
          <AdminActionButton variant="secondary" onClick={() => onGoSection('spaces')}>
            Gérer les espaces
          </AdminActionButton>
        }
        noPadding
      >
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Couple / Membres</th>
                <th>Statut</th>
                <th>Météo moy.</th>
                <th>Souvenirs</th>
                <th>Coupons / Défis</th>
                <th>Photos</th>
              </tr>
            </thead>
            <tbody>
              {data.spaces.slice(0, 8).map((sp) => (
                <tr key={sp.id}>
                  <td>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900">
                      {sp.inviteCode}
                    </span>
                  </td>
                  <td className="font-medium text-slate-900">
                    {sp.members.map((m) => m.name).join(' & ')}
                  </td>
                  <td>
                    <AdminStatusBadge tone={sp.isComplete ? 'success' : 'warning'} dot>
                      {sp.joinedCount}/{sp.capacity} · {sp.isComplete ? 'Complet' : 'Invitation ouverte'}
                    </AdminStatusBadge>
                  </td>
                  <td className="font-mono text-xs">{sp.avgRelation != null ? `${sp.avgRelation}/20` : '—'}</td>
                  <td className="font-mono text-xs">{sp.eventsCount}</td>
                  <td className="font-mono text-xs text-slate-600">
                    {sp.couponsCount} / {sp.challengesCount}
                  </td>
                  <td className="font-mono text-xs text-slate-600">
                    {sp.photosCount > 0 ? `${sp.photosCount} (${formatMediaBytes(sp.mediaBytes)})` : '0'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminPanel>

      {/* 5. Maintenance contrôlée */}
      <AdminPanel
        title="Maintenance & Remise à zéro des données locales"
        subtitle="Restaure uniquement les collections locales navigateur aux données de démonstration (n’altère pas SQLite)."
        action={
          !confirmReset ? (
            <AdminActionButton
              variant="danger"
              onClick={() => setConfirmReset(true)}
              icon={<RotateCcw size={13} />}
            >
              Réinitialiser le local
            </AdminActionButton>
          ) : (
            <div className="flex items-center gap-2">
              <AdminActionButton variant="secondary" onClick={() => setConfirmReset(false)}>
                Annuler
              </AdminActionButton>
              <AdminActionButton
                variant="danger"
                onClick={() => {
                  setConfirmReset(false);
                  void resetAllPlatform();
                }}
              >
                Confirmer la remise à zéro
              </AdminActionButton>
            </div>
          )
        }
      >
        <p className="text-xs text-slate-500">
          Recommandation : téléchargez une sauvegarde complète JSON avant toute opération de maintenance.
        </p>
      </AdminPanel>
    </div>
  );
}
