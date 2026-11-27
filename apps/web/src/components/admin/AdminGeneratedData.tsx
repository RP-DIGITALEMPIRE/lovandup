import { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  CalendarHeart,
  Cpu,
  Gamepad2,
  Gift,
  HardDrive,
  HeartHandshake,
  HeartPulse,
  Lock,
  ShieldCheck,
  Store,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Card } from '../ui';
import { computeAppCoupleStatus, getCoupleStatusLabel } from '../../data/coupleStatus';
import { DISPUTE_REASON_META_MAP, DISPUTE_STATUS_META, isDisputeActive } from '../../data/fightclub';
import { QUESTION_CARDS, TRUTH_OR_DARE_CARDS, WOULD_YOU_RATHER_ITEMS } from '../../data/coupleGames';
import { COUPONS_COQUINS, COUPONS_MIGNONS, COUPONS_SORTIE } from '../../data/couponsCatalog';
import { loadCatalogs } from '../../store/catalogStore';
import { loadOffers, loadPartners } from '../../store/partnersStore';
import { getAuditLogs } from '../../lib/adminAuth';
import { cx, daysBetween } from '../../lib/utils';

type GenFeatureId = 'cockpit' | 'moments' | 'jeux' | 'coach' | 'offrir' | 'systeme';

const FEATURES: { id: GenFeatureId; label: string; icon: LucideIcon }[] = [
  { id: 'cockpit', label: 'Cockpit', icon: HeartPulse },
  { id: 'moments', label: 'Moments', icon: CalendarHeart },
  { id: 'jeux', label: 'Douceur', icon: Gamepad2 },
  { id: 'coach', label: 'Coach', icon: HeartHandshake },
  { id: 'offrir', label: 'Offrir', icon: Gift },
  { id: 'systeme', label: 'Système', icon: HardDrive },
];

export function AdminGeneratedData({ query }: { query: string }) {
  const { state, activeMembers } = useApp();
  const [feature, setFeature] = useState<GenFeatureId>('cockpit');

  const q = query.trim().toLowerCase();

  // 1. Cockpit : Statut relationnel calculé & moyennes 5 axes
  const computedStatus = useMemo(() => computeAppCoupleStatus(state), [state]);

  const moodAverages = useMemo(() => {
    const withCheckin = state.moods.filter((m) => m.checkin);
    const avg = (vals: number[]) => (vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '–');
    return {
      count: state.moods.length,
      checkinCount: withCheckin.length,
      personalAvg: avg(state.moods.map((m) => m.personal)),
      relationAvg: avg(state.moods.map((m) => m.relation)),
      somaticAvg: avg(withCheckin.map((m) => Number(m.checkin?.somatic ?? 0)).filter(Boolean)),
      relationalAvg: avg(withCheckin.map((m) => Number(m.checkin?.relational ?? 0)).filter(Boolean)),
    };
  }, [state.moods]);

  // 2. Jeux : Classement calculé du Quiz du jour
  const quizLeaderboard = useMemo(() => {
    return activeMembers
      .map((m) => {
        let points = 0;
        let correct = 0;
        let answered = 0;
        for (const qq of state.quizQuestions) {
          const ans = qq.answers[m.id];
          if (ans) {
            answered++;
            if (ans.isCorrect) {
              correct++;
              points += qq.points;
            }
          }
        }
        return {
          member: m,
          points,
          correct,
          answered,
          accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
        };
      })
      .sort((a, b) => b.points - a.points);
  }, [activeMembers, state.quizQuestions]);

  // 3. Coach : Statistiques calculées FightClub
  const coachStats = useMemo(() => {
    const byStatus: Record<string, number> = { draft_1: 0, draft_2: 0, open: 0, resolved: 0, abandoned: 0 };
    const byReason: Record<string, number> = {};
    for (const d of state.disputes) {
      byStatus[d.status] = (byStatus[d.status] ?? 0) + 1;
      byReason[d.reason] = (byReason[d.reason] ?? 0) + 1;
    }
    const repairTimes = state.disputes
      .filter((d) => d.status === 'resolved' && d.resolvedAt)
      .map((d) => Math.max(0, daysBetween(d.date, d.resolvedAt!)));
    const avgRepair = repairTimes.length
      ? `${(repairTimes.reduce((a, b) => a + b, 0) / repairTimes.length).toFixed(1)} j`
      : '–';
    const activeCount = state.disputes.filter((d) => isDisputeActive(d.status)).length;
    return { byStatus, byReason, avgRepair, activeCount, total: state.disputes.length };
  }, [state.disputes]);

  // 4. Catalogues & Partenaires générés/référentiels
  const catalogs = useMemo(() => loadCatalogs(), []);
  const partners = useMemo(() => loadPartners(), []);
  const offers = useMemo(() => loadOffers(), []);
  const logs = useMemo(() => getAuditLogs(), []);

  // 5. Système : Registre localStorage lovandup_*
  const storageEntries = useMemo(() => {
    const rows: { key: string; bytes: number; type: 'utilisateur' | 'app' }[] = [];
    const userKeys = new Set(['lovandup_v1', 'lovandup_users', 'lovandup_spaces', 'lovandup_space_data', 'lovandup_partner_bookings']);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith('lovandup_')) continue;
      const val = localStorage.getItem(key) ?? '';
      rows.push({
        key,
        bytes: (key.length + val.length) * 2,
        type: userKeys.has(key) ? 'utilisateur' : 'app',
      });
    }
    return rows.sort((a, b) => b.bytes - a.bytes);
  }, []);

  return (
    <div className="space-y-4">
      {/* Bandeau explicatif lecture seule */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-line bg-surface px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-muted">
          <Cpu size={15} className="shrink-0 text-primary" />
          <span>
            <b className="text-ink">Données générées par l’application :</b> scores calculés, classements, référentiels intégrés et journaux système.
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-pill bg-track px-2.5 py-0.5 text-[10px] font-bold text-muted">
          <Lock size={10} /> Lecture seule
        </span>
      </div>

      {/* Navigation par fonctionnalité */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
        {FEATURES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setFeature(id)}
            className={cx(
              'tap inline-flex shrink-0 items-center gap-1.5 rounded-control border px-3 py-1.5 text-xs font-semibold transition-colors',
              feature === id
                ? 'border-ink bg-ink text-on-ink'
                : 'border-line bg-surface text-muted hover:text-ink',
            )}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {/* ───────── COCKPIT ───────── */}
      {feature === 'cockpit' && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Indice de vitalité calculé</p>
              <span className="rounded-pill bg-primary/10 px-2 py-0.5 font-mono text-xs font-bold text-primary">
                {computedStatus.vitalityScore}/100
              </span>
            </div>
            <div>
              <p className="font-serif text-lg font-semibold text-ink">{computedStatus.label}</p>
              <p className="text-xs text-muted">{computedStatus.subtitle}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <span className="rounded-pill bg-paper px-2.5 py-0.5 font-semibold text-ink">
                Tendance : {computedStatus.trend}
              </span>
              <span className="rounded-pill bg-paper px-2.5 py-0.5 font-semibold text-ink">
                Statut déclaré :{' '}
                {state.coupleStatus?.confirmed
                  ? getCoupleStatusLabel(state.coupleStatus.confirmed.status, state.coupleStatus.confirmed.customLabel)
                  : 'Non défini'}
              </span>
            </div>
            <div className="border-t border-line pt-2 text-[11px] text-muted">
              Métriques dérivées : {computedStatus.metrics.join(' · ')}
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Agrégats Pouls du jour (calculés)</p>
            <div className="grid grid-cols-2 gap-2 text-center">
              {[
                { label: 'Entrées analysées', val: `${moodAverages.count}` },
                { label: 'Avec 5 axes', val: `${moodAverages.checkinCount}` },
                { label: 'Moy. Personnel', val: `${moodAverages.personalAvg}/20` },
                { label: 'Moy. Relation', val: `${moodAverages.relationAvg}/20` },
              ].map((k) => (
                <div key={k.label} className="rounded-control bg-paper p-2.5">
                  <p className="font-mono text-base font-bold text-ink">{k.val}</p>
                  <p className="text-[10px] font-semibold text-muted">{k.label}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ───────── MOMENTS ───────── */}
      {feature === 'moments' && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">
              Catalogue Idées RDV · Date Roulette ({catalogs.dates.length} entrées système)
            </p>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted">
              <BookOpen size={12} /> Géré dans « Catalogues »
            </span>
          </div>
          <div className="max-h-72 divide-y divide-line overflow-y-auto rounded-control border border-line">
            {catalogs.dates
              .filter((d) => !q || d.title.toLowerCase().includes(q) || d.ambiance.toLowerCase().includes(q))
              .slice(0, 25)
              .map((d) => (
                <div key={d.id} className="flex items-center justify-between gap-2 bg-surface px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{d.title}</p>
                    <p className="truncate text-[11px] text-muted">{d.description}</p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-muted">
                    {d.budget} · {d.ambiance} · {d.duration}
                  </span>
                </div>
              ))}
          </div>
        </Card>
      )}

      {/* ───────── JEUX ───────── */}
      {feature === 'jeux' && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Classement Quiz du jour (calculé)
              </p>
              <Trophy size={14} className="text-accent" />
            </div>
            <div className="divide-y divide-line rounded-control border border-line">
              {quizLeaderboard.map((row, idx) => (
                <div key={row.member.id} className="flex items-center justify-between bg-surface px-3 py-2 text-xs">
                  <span className="font-semibold text-ink">
                    #{idx + 1} · {row.member.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted">
                    <b className="text-ink">{row.points} pts</b> · {row.correct}/{row.answered} ({row.accuracy}%)
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Contenus jeux intégrés (référentiel app)</p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-control bg-paper px-3 py-2">
                <span className="font-semibold text-ink">Cartes Questions (3 niveaux)</span>
                <span className="font-mono font-bold text-primary">{QUESTION_CARDS.length} cartes</span>
              </div>
              <div className="flex items-center justify-between rounded-control bg-paper px-3 py-2">
                <span className="font-semibold text-ink">Tu préfères ? (Dilemmes)</span>
                <span className="font-mono font-bold text-primary">{WOULD_YOU_RATHER_ITEMS.length} dilemmes</span>
              </div>
              <div className="flex items-center justify-between rounded-control bg-paper px-3 py-2">
                <span className="font-semibold text-ink">Action ou Vérité (2 tons)</span>
                <span className="font-mono font-bold text-primary">{TRUTH_OR_DARE_CARDS.length} cartes</span>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ───────── COACH ───────── */}
      {feature === 'coach' && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Cycle de vie FightClub (calculé)</p>
              <Activity size={14} className="text-primary" />
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(['draft_1', 'draft_2', 'open', 'resolved', 'abandoned'] as const).map((st) => (
                <div key={st} className="flex items-center justify-between rounded-control bg-paper px-3 py-2">
                  <span className="text-muted">{DISPUTE_STATUS_META[st].shortLabel}</span>
                  <span className="font-mono font-bold text-ink">{coachStats.byStatus[st] ?? 0}</span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-control bg-success/10 px-3 py-2">
                <span className="font-semibold text-success">Délai réparation</span>
                <span className="font-mono font-bold text-success">{coachStats.avgRepair}</span>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Répartition par motif</p>
            {Object.keys(coachStats.byReason).length === 0 ? (
              <p className="text-xs text-muted">Aucune tension enregistrée pour le moment.</p>
            ) : (
              <div className="space-y-1.5 text-xs">
                {Object.entries(coachStats.byReason)
                  .sort((a, b) => b[1] - a[1])
                  .map(([reason, count]) => (
                    <div key={reason} className="flex items-center justify-between rounded-control bg-paper px-3 py-1.5">
                      <span className="font-semibold text-ink">
                        {DISPUTE_REASON_META_MAP[reason as keyof typeof DISPUTE_REASON_META_MAP]?.label ?? reason}
                      </span>
                      <span className="font-mono font-bold text-primary">{count}</span>
                    </div>
                  ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ───────── OFFRIR ───────── */}
      {feature === 'offrir' && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Base Coupons intégrée (1 500)</p>
              <Gift size={14} className="text-primary" />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between rounded-control bg-paper px-3 py-1.5">
                <span className="font-semibold text-ink">Coupons mignons</span>
                <span className="font-mono font-bold text-primary">{COUPONS_MIGNONS.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-control bg-paper px-3 py-1.5">
                <span className="font-semibold text-ink">Coupons sortie</span>
                <span className="font-mono font-bold text-primary">{COUPONS_SORTIE.length}</span>
              </div>
              <div className="flex items-center justify-between rounded-control bg-paper px-3 py-1.5">
                <span className="font-semibold text-ink">Coupons coquins (1 à 4 HOT)</span>
                <span className="font-mono font-bold text-primary">{COUPONS_COQUINS.length}</span>
              </div>
            </div>
          </Card>

          <Card className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Écosystème Partenaires &amp; Givings</p>
              <Store size={14} className="text-success" />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-control bg-paper p-2">
                <p className="font-mono text-base font-bold text-ink">{catalogs.givings.length}</p>
                <p className="text-[10px] text-muted">Givings</p>
              </div>
              <div className="rounded-control bg-paper p-2">
                <p className="font-mono text-base font-bold text-ink">{partners.length}</p>
                <p className="text-[10px] text-muted">Partenaires</p>
              </div>
              <div className="rounded-control bg-paper p-2">
                <p className="font-mono text-base font-bold text-ink">{offers.length}</p>
                <p className="text-[10px] text-muted">Offres</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* ───────── SYSTÈME ───────── */}
      {feature === 'systeme' && (
        <div className="space-y-3">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Registre localStorage ({storageEntries.length} clés)
              </p>
              <HardDrive size={14} className="text-muted" />
            </div>
            <div className="divide-y divide-line rounded-control border border-line">
              {storageEntries
                .filter((r) => !q || r.key.toLowerCase().includes(q))
                .map((row) => (
                  <div key={row.key} className="flex items-center justify-between gap-2 bg-surface px-3 py-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-mono font-semibold text-ink">{row.key}</span>
                      <span
                        className={cx(
                          'shrink-0 rounded-pill px-2 py-0.5 text-[10px] font-bold',
                          row.type === 'utilisateur' ? 'bg-primary/10 text-primary' : 'bg-track text-muted',
                        )}
                      >
                        {row.type === 'utilisateur' ? 'Données utilisateur' : 'Système / App'}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-muted">{(row.bytes / 1024).toFixed(1)} Ko</span>
                  </div>
                ))}
            </div>
          </Card>

          <Card className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">
                Derniers événements d’audit ({logs.length})
              </p>
              <ShieldCheck size={14} className="text-primary" />
            </div>
            <div className="max-h-52 divide-y divide-line overflow-y-auto rounded-control border border-line">
              {logs.slice(0, 15).map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-2 bg-surface px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-semibold text-ink">{l.action}</span>
                    <span className="ml-2 text-muted">{l.detail}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-muted">
                    {new Date(l.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
