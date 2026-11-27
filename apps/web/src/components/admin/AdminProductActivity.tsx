/**
 * Vue Pilotage « Activité Produit & Médias » du Back-Office lov&Up.
 * Couvre les 4 moteurs d'engagement réels :
 *  - Offrir (Coupons Mignons / Sortie / Coquins 1–4 HOT & dates)
 *  - Douceur (Actions & Mots doux, points ceil(max/2)..max)
 *  - Coach (Cycle tensions 5 statuts & délais de réparation)
 *  - Audit Médias & Compression locale (<= 180 Ko cible / 350 Ko plafond backend)
 */
import { CheckCircle2, Gift, HeartHandshake, Image as ImageIcon, Sparkles } from 'lucide-react';
import { formatMediaBytes } from '@lovandup/core';
import type { AdminTelemetryResult } from '../../services/adminApi';
import {
  AdminBarRow,
  AdminKpiCard,
  AdminPageHeader,
  AdminPanel,
  AdminStatusBadge,
  type BadgeTone,
} from './AdminPrimitives';

const COUPON_STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  pending: { label: 'En attente', tone: 'warning' },
  accepted: { label: 'Accepté', tone: 'info' },
  used: { label: 'Utilisé', tone: 'success' },
  refused: { label: 'Refusé', tone: 'danger' },
};

const CHALLENGE_STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  pending_answer: { label: 'Attente réponse', tone: 'warning' },
  pending_validation: { label: 'À valider', tone: 'info' },
  validated: { label: 'Validée', tone: 'success' },
  refused: { label: 'Refusée (0 pt)', tone: 'danger' },
};

const DISPUTE_STATUS_META: Record<string, { label: string; tone: BadgeTone }> = {
  draft_1: { label: '1. Brouillon initial', tone: 'neutral' },
  draft_2: { label: '2. Vision partenaire', tone: 'info' },
  open: { label: '3. En réparation', tone: 'warning' },
  resolved: { label: '4. Résolue', tone: 'success' },
  abandoned: { label: '5. Abandonnée', tone: 'danger' },
};

export function AdminProductActivity({ telemetry }: { telemetry: AdminTelemetryResult }) {
  const { kpis, mediaAudit, breakdowns, recentCoupons, recentChallenges, recentDisputes, runtime } = telemetry.data;

  const disputeTotal = Math.max(1, kpis.disputesCount);
  const reasonEntries = Object.entries(breakdowns.disputesByReason).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Opérations produit"
        title="Activité Offrir, Douceur, Coach & Médias"
        description="Suivi temps réel des usages sur l’ensemble des espaces Web, iOS et Android."
      />

      {/* Bandeau KPI 4 moteurs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AdminKpiCard
          label="Coupons Offrir échangés"
          value={`${kpis.couponsOfferedCount}`}
          sub={`${kpis.couponsAccepted} acceptés · ${kpis.couponsUsed} utilisés · ${kpis.couponsDateChanged} date(s) ajustée(s)`}
          icon={Gift}
          badge={kpis.couponsPending > 0 ? `${kpis.couponsPending} en attente` : 'À jour'}
          badgeTone={kpis.couponsPending > 0 ? 'warning' : 'success'}
        />
        <AdminKpiCard
          label="Demandes Douceur"
          value={`${kpis.challengesCount}`}
          sub={`${kpis.challengesValidated} validées · ${kpis.challengesPointsAwarded} pts distribués`}
          icon={Sparkles}
          badge={`${kpis.challengesPending} en cours`}
          badgeTone={kpis.challengesPending > 0 ? 'info' : 'neutral'}
        />
        <AdminKpiCard
          label="Tensions Coach (5 statuts)"
          value={`${kpis.disputesCount}`}
          sub={
            kpis.avgDisputeRepairDays != null
              ? `${kpis.disputesResolved} résolues · délai moy. ${kpis.avgDisputeRepairDays} j`
              : `${kpis.disputesActive} active(s) · ${kpis.disputesResolved} résolue(s)`
          }
          icon={HeartHandshake}
          badge={kpis.disputesActive > 0 ? `${kpis.disputesActive} actives` : 'Calme'}
          badgeTone={kpis.disputesActive > 0 ? 'warning' : 'success'}
        />
        <AdminKpiCard
          label="Conformité photos locales"
          value={`${mediaAudit.complianceRatePct} %`}
          sub={`${mediaAudit.totalPhotos} photo(s) · ${formatMediaBytes(mediaAudit.totalBytes)} cumulés`}
          icon={ImageIcon}
          badge={`<= ${formatMediaBytes(runtime.mediaPolicy.targetMaxBytes)}`}
          badgeTone={mediaAudit.complianceRatePct === 100 ? 'success' : 'warning'}
        />
      </div>

      {/* Audit compression média & Entonnoir Coach */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AdminPanel
          title="Audit Médias & Compression locale"
          subtitle="Politique appliquée en local (WebP/ImageIO/BitmapFactory) et verrouillée côté backend."
          action={
            <AdminStatusBadge tone={mediaAudit.complianceRatePct === 100 ? 'success' : 'warning'} dot>
              <CheckCircle2 size={11} /> {mediaAudit.compliantHardCount}/{mediaAudit.totalPhotos} sous plafond serveur
            </AdminStatusBadge>
          }
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[10px] font-medium uppercase text-slate-500">Photos totales</p>
              <p className="admin-num mt-1 text-lg font-semibold text-slate-900">{mediaAudit.totalPhotos}</p>
              <p className="text-[10px] text-slate-500">
                {mediaAudit.eventPhotos} Moments · {mediaAudit.challengeProofPhotos} Douceur
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[10px] font-medium uppercase text-slate-500">Poids moyen</p>
              <p className="admin-num mt-1 text-lg font-semibold text-slate-900">
                {mediaAudit.totalPhotos > 0 ? formatMediaBytes(mediaAudit.avgBytes) : '0 Ko'}
              </p>
              <p className="text-[10px] text-slate-500">Cible : &lt;= {formatMediaBytes(runtime.mediaPolicy.targetMaxBytes)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[10px] font-medium uppercase text-slate-500">Pic maximal</p>
              <p className="admin-num mt-1 text-lg font-semibold text-slate-900">
                {mediaAudit.maxBytes > 0 ? formatMediaBytes(mediaAudit.maxBytes) : '0 Ko'}
              </p>
              <p className="text-[10px] text-slate-500">Plafond : {formatMediaBytes(runtime.mediaPolicy.hardMaxBytes)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="text-[10px] font-medium uppercase text-slate-500">Résolution max</p>
              <p className="admin-num mt-1 text-lg font-semibold text-slate-900">
                {runtime.mediaPolicy.maxDimensionPx} px
              </p>
              <p className="text-[10px] text-slate-500">Repli : {runtime.mediaPolicy.fallbackDimensionPx} px</p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3">
            <AdminBarRow
              label="Photos conformes à la cible optimale (<= 180 Ko)"
              value={mediaAudit.compliantTargetCount}
              total={Math.max(1, mediaAudit.totalPhotos)}
              barClass="bg-emerald-700"
            />
            <AdminBarRow
              label="Photos sous le plafond de rejet serveur (<= 350 Ko)"
              value={mediaAudit.compliantHardCount}
              total={Math.max(1, mediaAudit.totalPhotos)}
              barClass="bg-slate-800"
            />
          </div>
        </AdminPanel>

        <AdminPanel
          title="Entonnoir Coach (cycle 5 statuts)"
          subtitle="Progression des tensions jusqu’à la clôture mutuelle des deux partenaires."
        >
          <div className="space-y-3">
            {(['draft_1', 'draft_2', 'open', 'resolved', 'abandoned'] as const).map((statusKey) => (
              <AdminBarRow
                key={statusKey}
                label={DISPUTE_STATUS_META[statusKey].label}
                value={breakdowns.disputesByStatus[statusKey] ?? 0}
                total={disputeTotal}
                barClass={
                  statusKey === 'resolved'
                    ? 'bg-emerald-700'
                    : statusKey === 'abandoned'
                      ? 'bg-rose-600'
                      : statusKey === 'open'
                        ? 'bg-amber-600'
                        : 'bg-slate-700'
                }
              />
            ))}
          </div>
          {reasonEntries.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
              {reasonEntries.map(([reason, count]) => (
                <AdminStatusBadge key={reason} tone="neutral">
                  {reason} · <strong className="font-mono">{count}</strong>
                </AdminStatusBadge>
              ))}
            </div>
          )}
        </AdminPanel>
      </div>

      {/* Derniers coupons Offrir */}
      <AdminPanel
        title={`Derniers coupons Offrir (${recentCoupons.length})`}
        subtitle="Flux chronologique des coupons générés, acceptés, replanifiés ou utilisés."
        noPadding
      >
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Espace</th>
                <th>Coupon</th>
                <th>Catégorie</th>
                <th>Points</th>
                <th>Date d’activation</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {recentCoupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-xs text-slate-500">
                    Aucun coupon offert pour le moment sur les espaces suivis.
                  </td>
                </tr>
              ) : (
                recentCoupons.map((cp) => {
                  const st = COUPON_STATUS_META[cp.status] ?? { label: cp.status, tone: 'neutral' as BadgeTone };
                  return (
                    <tr key={cp.id}>
                      <td>
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold">
                          {cp.spaceCode}
                        </span>
                      </td>
                      <td className="font-medium text-slate-900">{cp.title}</td>
                      <td className="text-xs capitalize text-slate-600">
                        {cp.category}
                        {cp.hotLevel ? ` · ${cp.hotLevel} HOT` : ''}
                      </td>
                      <td className="font-mono text-xs font-semibold">{cp.points} pts</td>
                      <td className="font-mono text-xs text-slate-600">
                        {cp.acceptedDate || cp.proposedDate}
                        {cp.dateChangedByPartner && (
                          <span className="ml-1.5 text-[10px] font-sans font-medium text-amber-700">(ajustée)</span>
                        )}
                      </td>
                      <td>
                        <AdminStatusBadge tone={st.tone} dot>
                          {st.label}
                        </AdminStatusBadge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </AdminPanel>

      {/* Dernières demandes Douceur & Tensions Coach */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AdminPanel
          title={`Dernières demandes Douceur (${recentChallenges.length})`}
          subtitle="Actions & Mots doux avec validation discrétionnaire ceil(max/2)..max."
          noPadding
        >
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Espace</th>
                  <th>Demande</th>
                  <th>Points</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentChallenges.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                      Aucune demande Douceur enregistrée.
                    </td>
                  </tr>
                ) : (
                  recentChallenges.map((ch) => {
                    const st = CHALLENGE_STATUS_META[ch.status] ?? { label: ch.status, tone: 'neutral' as BadgeTone };
                    return (
                      <tr key={ch.id}>
                        <td className="font-mono text-xs font-semibold">{ch.spaceCode}</td>
                        <td className="max-w-[220px] truncate text-xs text-slate-800">
                          <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                            {ch.type === 'action' ? 'Action' : 'Mot doux'}
                          </span>
                          {ch.prompt}
                        </td>
                        <td className="font-mono text-xs">
                          {ch.awardedPoints != null ? `${ch.awardedPoints}/${ch.points}` : `${ch.points}`} pts
                        </td>
                        <td>
                          <AdminStatusBadge tone={st.tone}>{st.label}</AdminStatusBadge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </AdminPanel>

        <AdminPanel
          title={`Dernières tensions Coach (${recentDisputes.length})`}
          subtitle="Motif, intensité (1–5) et état d’avancement."
          noPadding
        >
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Espace</th>
                  <th>Motif</th>
                  <th>Intensité</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {recentDisputes.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-500">
                      Aucune tension enregistrée.
                    </td>
                  </tr>
                ) : (
                  recentDisputes.map((d) => {
                    const st = DISPUTE_STATUS_META[d.status] ?? { label: d.status, tone: 'neutral' as BadgeTone };
                    return (
                      <tr key={d.id}>
                        <td className="font-mono text-xs font-semibold">{d.spaceCode}</td>
                        <td className="text-xs font-medium text-slate-800">{d.reason}</td>
                        <td className="font-mono text-xs">{d.tension}/5</td>
                        <td>
                          <AdminStatusBadge tone={st.tone}>{st.label}</AdminStatusBadge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </AdminPanel>
      </div>
    </div>
  );
}
