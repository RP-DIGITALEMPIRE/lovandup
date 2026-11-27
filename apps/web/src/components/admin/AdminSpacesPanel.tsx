/**
 * Vue Pilotage « Espaces & Comptes » du Back-Office lov&Up.
 * Permet de suivre tous les espaces couples (SQLite live ou registre local),
 * inspecter l'activité détaillée par couple et contrôler les comptes inscrits.
 */
import { Fragment, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Database,
  Download,
  HeartPulse,
  Lock,
  Radio,
  Search,
  Unlock,
  Users,
} from 'lucide-react';
import { formatMediaBytes } from '@lovandup/core';
import { downloadCsv, type AdminSpaceRow, type AdminTelemetryResult } from '../../services/adminApi';
import { logAdminEvent } from '../../lib/adminAuth';
import { cx, todayISO } from '../../lib/utils';
import {
  AdminActionButton,
  AdminKpiCard,
  AdminPageHeader,
  AdminPanel,
  AdminStatusBadge,
} from './AdminPrimitives';

type SpaceFilter = 'all' | 'complete' | 'open';

interface AdminSpacesPanelProps {
  telemetry: AdminTelemetryResult;
  onOpenDatabase: () => void;
}

export function AdminSpacesPanel({ telemetry, onOpenDatabase }: AdminSpacesPanelProps) {
  const { data, source } = telemetry;
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<SpaceFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(data.spaces[0]?.id ?? null);

  const q = query.trim().toLowerCase();

  const filteredSpaces = useMemo(() => {
    return data.spaces.filter((sp) => {
      if (statusFilter === 'complete' && !sp.isComplete) return false;
      if (statusFilter === 'open' && sp.isComplete) return false;
      if (!q) return true;
      return (
        sp.inviteCode.toLowerCase().includes(q) ||
        sp.id.toLowerCase().includes(q) ||
        sp.coupleStatusLabel.toLowerCase().includes(q) ||
        sp.members.some(
          (m) => m.name.toLowerCase().includes(q) || (m.email?.toLowerCase().includes(q) ?? false),
        )
      );
    });
  }, [data.spaces, statusFilter, q]);

  const spaceCodeById = useMemo(() => {
    const map = new Map<string, string>();
    for (const sp of data.spaces) map.set(sp.id, sp.inviteCode);
    return map;
  }, [data.spaces]);

  const filteredUsers = useMemo(() => {
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (spaceCodeById.get(u.spaceId)?.toLowerCase().includes(q) ?? false),
    );
  }, [data.users, q, spaceCodeById]);

  const toggleExpand = (sp: AdminSpaceRow) => {
    setExpandedId((prev) => (prev === sp.id ? null : sp.id));
  };

  const exportSpacesCsv = () => {
    downloadCsv(
      `lovandup-espaces-${todayISO()}.csv`,
      ['Code', 'ID', 'Membres', 'Statut couple', 'Remplissage', 'Thème', 'Météo moy', 'Souvenirs', 'Défis Douceur', 'Coupons Offrir', 'Tensions Coach', 'Photos', 'Poids médias (octets)'],
      filteredSpaces.map((sp) => [
        sp.inviteCode,
        sp.id,
        sp.members.map((m) => m.name).join(' & '),
        sp.coupleStatusLabel,
        `${sp.joinedCount}/${sp.capacity}`,
        sp.theme,
        sp.avgRelation ?? '',
        sp.eventsCount,
        sp.challengesCount,
        sp.couponsCount,
        sp.disputesCount,
        sp.photosCount,
        sp.mediaBytes,
      ]),
    );
    logAdminEvent('Export CSV espaces', `${filteredSpaces.length} espace(s) exporté(s)`);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Pilotage utilisateurs"
        title="Espaces couples & Comptes"
        description={`Source active : ${source === 'api' ? 'Base SQLite unifiée (Web, iOS et Android)' : 'Stockage local navigateur'}`}
        actions={
          <>
            <AdminActionButton variant="secondary" onClick={exportSpacesCsv} icon={<Download size={13} />}>
              Exporter CSV
            </AdminActionButton>
            <AdminActionButton variant="secondary" onClick={onOpenDatabase} icon={<Database size={13} />}>
              Édition CRUD avancée
            </AdminActionButton>
          </>
        }
      />

      {/* Indicateurs synthétiques */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AdminKpiCard
          label="Espaces actifs"
          value={`${data.kpis.spacesCount}`}
          sub={`${data.kpis.completeSpaces} complets · ${data.kpis.openInviteSpaces} invitation(s) ouverte(s)`}
          icon={Users}
          badge={`${data.kpis.fillRatePct} % remplis`}
          badgeTone={data.kpis.fillRatePct >= 60 ? 'success' : 'neutral'}
        />
        <AdminKpiCard
          label="Comptes inscrits"
          value={`${data.kpis.usersCount}`}
          sub="Authentification JWT HS256 + SHA-256 salé"
          icon={Lock}
        />
        <AdminKpiCard
          label="Météo relation moyenne"
          value={data.kpis.avgRelationScore != null ? `${data.kpis.avgRelationScore}/20` : '—'}
          sub={`${data.kpis.moodsCount} check-ins 5 axes enregistrés`}
          icon={HeartPulse}
          badgeTone="info"
        />
        <AdminKpiCard
          label="Sessions temps réel (SSE)"
          value={`${data.runtime.sse.totalConnections}`}
          sub={`${data.runtime.sse.activeSpaces} espace(s) synchronisé(s) en direct`}
          icon={Radio}
          badge={data.runtime.sse.totalConnections > 0 ? 'Live' : 'Veille'}
          badgeTone={data.runtime.sse.totalConnections > 0 ? 'success' : 'neutral'}
        />
      </div>

      {/* Barre de recherche & filtres */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher par prénom, e-mail, code d’invitation (ex. RH2026)…"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          {(
            [
              ['all', `Tous (${data.spaces.length})`],
              ['complete', `Complets (${data.kpis.completeSpaces})`],
              ['open', `Ouverts (${data.kpis.openInviteSpaces})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={cx(
                'rounded-md px-3 py-1 font-medium transition-colors',
                statusFilter === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table principale des espaces couples */}
      <AdminPanel
        title={`Registre des espaces (${filteredSpaces.length})`}
        subtitle="Cliquez sur une ligne pour inspecter l’activité détaillée, les membres et l’empreinte média."
        noPadding
      >
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="w-8" />
                <th>Code</th>
                <th>Membres</th>
                <th>Statut couple</th>
                <th>Remplissage</th>
                <th>Météo moy.</th>
                <th>Souvenirs</th>
                <th>Douceur / Offrir</th>
                <th>Médias</th>
                <th>SSE</th>
              </tr>
            </thead>
            <tbody>
              {filteredSpaces.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-xs text-slate-500">
                    Aucun espace ne correspond aux filtres courants.
                  </td>
                </tr>
              ) : (
                filteredSpaces.map((sp) => {
                  const isExpanded = expandedId === sp.id;
                  return (
                    <Fragment key={sp.id}>
                      <tr
                        onClick={() => toggleExpand(sp)}
                        className="cursor-pointer transition-colors"
                      >
                        <td className="text-slate-400">
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </td>
                        <td>
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900">
                            {sp.inviteCode}
                          </span>
                        </td>
                        <td>
                          <p className="font-medium text-slate-900">
                            {sp.members.map((m) => m.name).join(' & ') || 'Aucun membre'}
                          </p>
                          <p className="font-mono text-[10px] text-slate-400">{sp.id}</p>
                        </td>
                        <td className="text-xs text-slate-700">{sp.coupleStatusLabel}</td>
                        <td>
                          <AdminStatusBadge tone={sp.isComplete ? 'success' : 'warning'} dot>
                            {sp.isComplete ? (
                              <>
                                <Lock size={10} /> {sp.joinedCount}/{sp.capacity} Complet
                              </>
                            ) : (
                              <>
                                <Unlock size={10} /> {sp.joinedCount}/{sp.capacity} Ouvert
                              </>
                            )}
                          </AdminStatusBadge>
                        </td>
                        <td className="font-mono text-xs">
                          {sp.avgRelation != null ? `${sp.avgRelation}/20` : '—'}
                        </td>
                        <td className="font-mono text-xs">{sp.eventsCount}</td>
                        <td className="font-mono text-xs text-slate-600">
                          {sp.challengesCount} / {sp.couponsCount}
                        </td>
                        <td className="font-mono text-xs text-slate-600">
                          {sp.photosCount > 0 ? `${sp.photosCount} (${formatMediaBytes(sp.mediaBytes)})` : '0'}
                        </td>
                        <td>
                          <AdminStatusBadge tone={sp.sseConnections > 0 ? 'success' : 'neutral'} dot>
                            {sp.sseConnections}
                          </AdminStatusBadge>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${sp.id}-detail`}>
                          <td colSpan={10} className="bg-slate-50/80 px-6 py-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                              <div className="space-y-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                  Membres reliés
                                </p>
                                {sp.members.map((m) => (
                                  <div
                                    key={m.id}
                                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{ backgroundColor: m.color }}
                                      />
                                      <span className="font-medium text-slate-900">{m.name}</span>
                                    </div>
                                    <span className="font-mono text-[11px] text-slate-500">
                                      {m.email || `slot:${m.id}`}
                                    </span>
                                  </div>
                                ))}
                              </div>
                              <div className="space-y-1.5 text-xs">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                  Paramètres &amp; dates
                                </p>
                                <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1.5">
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Thème actif</span>
                                    <span className="font-mono font-medium text-slate-900">{sp.theme}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Date de départ</span>
                                    <span className="font-mono text-slate-800">{sp.startDate}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Créé le</span>
                                    <span className="font-mono text-slate-800">{sp.createdAt}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-slate-500">Mode relationnel</span>
                                    <span className="font-mono text-slate-800">{sp.mode}</span>
                                  </div>
                                </div>
                              </div>
                              <div className="space-y-1.5 text-xs">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                  Volumétrie fonctionnelle
                                </p>
                                <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-white p-3">
                                  <div>
                                    <p className="text-[10px] text-slate-500">Check-ins météo</p>
                                    <p className="font-mono text-sm font-semibold text-slate-900">{sp.moodsCount}</p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-slate-500">Souvenirs</p>
                                    <p className="font-mono text-sm font-semibold text-slate-900">{sp.eventsCount}</p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-slate-500">Douceur / Offrir</p>
                                    <p className="font-mono text-sm font-semibold text-slate-900">
                                      {sp.challengesCount} / {sp.couponsCount}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] text-slate-500">Tensions Coach</p>
                                    <p className="font-mono text-sm font-semibold text-slate-900">{sp.disputesCount}</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </AdminPanel>

      {/* Table des comptes utilisateurs (lecture sécurisée sans hash) */}
      <AdminPanel
        title={`Annuaire des comptes (${filteredUsers.length})`}
        subtitle="Mots de passe strictement masqués (hachage SHA-256 salé côté serveur)."
        noPadding
      >
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Adresse e-mail</th>
                <th>Espace (Code)</th>
                <th>Slot membre</th>
                <th>Identifiant</th>
                <th>Inscrit le</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium text-slate-900">{u.name}</td>
                  <td className="font-mono text-xs text-slate-700">{u.email}</td>
                  <td>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                      {spaceCodeById.get(u.spaceId) ?? u.spaceId}
                    </span>
                  </td>
                  <td className="font-mono text-xs text-slate-600">{u.memberId}</td>
                  <td className="font-mono text-[11px] text-slate-400">{u.id}</td>
                  <td className="font-mono text-xs text-slate-500">{u.createdAt ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminPanel>
    </div>
  );
}
