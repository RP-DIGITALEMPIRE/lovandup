/**
 * Vue « Système, Sécurité & Audit » du Back-Office lov&Up :
 * - Posture sécurité & paramètres techniques backend (Gzip, ETag, Rate-Limit, MediaPolicy, Feature Flags)
 * - Gestion des identifiants administrateur (SHA-256 salé)
 * - Journal d'audit filtrable
 */
import { useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { formatMediaBytes } from '@lovandup/core';
import { useToast } from '../ui';
import {
  clearAuditLogs,
  getAuditLogs,
  updateAdminCredentials,
  type AdminSession,
  type AuditEntry,
} from '../../lib/adminAuth';
import type { AdminTelemetryResult } from '../../services/adminApi';
import {
  AdminActionButton,
  AdminPageHeader,
  AdminPanel,
  AdminStatusBadge,
} from './AdminPrimitives';

interface AdminSecurityProps {
  session: AdminSession;
  telemetry?: AdminTelemetryResult;
}

export function AdminSecurity({ session, telemetry }: AdminSecurityProps) {
  const toast = useToast();
  const [currentPwd, setCurrentPwd] = useState('');
  const [newLogin, setNewLogin] = useState(session.login);
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [logs, setLogs] = useState<AuditEntry[]>(getAuditLogs);
  const [logQuery, setLogQuery] = useState('');

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPwd !== confirmPwd) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setSaving(true);
    const res = await updateAdminCredentials(currentPwd, newLogin, newPwd);
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      setLogs(getAuditLogs());
      return;
    }
    setCurrentPwd('');
    setNewPwd('');
    setConfirmPwd('');
    setLogs(getAuditLogs());
    toast('Identifiants administrateur mis à jour', 'success');
  };

  const handleClearLogs = () => {
    clearAuditLogs();
    setLogs([]);
    toast('Journal d’audit vidé');
  };

  const q = logQuery.trim().toLowerCase();
  const filteredLogs = logs.filter(
    (entry) =>
      !q ||
      entry.action.toLowerCase().includes(q) ||
      entry.detail.toLowerCase().includes(q) ||
      entry.actor.toLowerCase().includes(q),
  );

  const runtime = telemetry?.data.runtime;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Gouvernance & Technique"
        title="Système, Sécurité & Audit"
        description="Posture cryptographique, garde-fous backend, accès administrateur et journal de traçabilité."
      />

      {/* Posture technique & sécurité */}
      {runtime && (
        <AdminPanel
          title="Posture sécurité & politiques actives"
          subtitle={`Contrat v${runtime.contractVersion} · ${runtime.storage.engine}`}
          action={
            <AdminStatusBadge tone="success" dot>
              <CheckCircle2 size={11} /> Contrôles actifs
            </AdminStatusBadge>
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="font-semibold text-slate-900">Authentification API</p>
              <p className="mt-1 text-slate-600">JWT HS256 signé + mots de passe SHA-256 salés + OTP 6 chiffres (10 min).</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="font-semibold text-slate-900">Anti brute-force &amp; En-têtes</p>
              <p className="mt-1 text-slate-600">Limiteur mémoire glissant, nosniff, Referrer-Policy et verrouillage console.</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="font-semibold text-slate-900">Garde-fou Médias</p>
              <p className="mt-1 text-slate-600">
                Cible &lt;= {formatMediaBytes(runtime.mediaPolicy.targetMaxBytes)} · rejet serveur &gt;{' '}
                {formatMediaBytes(runtime.mediaPolicy.hardMaxBytes)} (WebP/JPEG/PNG).
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
              <p className="font-semibold text-slate-900">Optimisation Réseau</p>
              <p className="mt-1 text-slate-600">
                Compression Gzip (&gt; 1 Ko), ETag/304, SQLite {runtime.storage.journalMode} et cache snapshots RAM.
              </p>
            </div>
          </div>
        </AdminPanel>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Formulaire changement identifiants */}
        <div className="lg:col-span-5">
          <AdminPanel
            title="Identifiants d’accès Back-Office"
            subtitle="Hachage SHA-256 avec sel aléatoire avant enregistrement."
          >
            <form onSubmit={handleUpdate} className="space-y-3.5">
              <div>
                <label className="label" htmlFor="sec-login">
                  Identifiant administrateur
                </label>
                <input
                  id="sec-login"
                  className="input"
                  value={newLogin}
                  onChange={(e) => setNewLogin(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label" htmlFor="sec-cur">
                  Mot de passe actuel
                </label>
                <input
                  id="sec-cur"
                  type="password"
                  className="input"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label" htmlFor="sec-new">
                  Nouveau mot de passe (min. 8 caractères)
                </label>
                <input
                  id="sec-new"
                  type="password"
                  className="input"
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label" htmlFor="sec-confirm">
                  Confirmer le nouveau mot de passe
                </label>
                <input
                  id="sec-confirm"
                  type="password"
                  className="input"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  required
                />
              </div>

              {error && (
                <p className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <AdminActionButton
                type="submit"
                variant="primary"
                className="w-full py-2"
                disabled={saving || !currentPwd || !newPwd || !confirmPwd}
                icon={<KeyRound size={14} />}
              >
                {saving ? 'Mise à jour…' : 'Enregistrer les nouveaux accès'}
              </AdminActionButton>
            </form>
          </AdminPanel>
        </div>

        {/* Journal d'audit en tableau sobre */}
        <div className="lg:col-span-7">
          <AdminPanel
            title={`Journal d’audit (${filteredLogs.length})`}
            subtitle="Traçabilité des connexions, exports, réinitialisations et éditions."
            action={
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={logQuery}
                    onChange={(e) => setLogQuery(e.target.value)}
                    placeholder="Filtrer…"
                    className="w-36 rounded-lg border border-slate-200 bg-white py-1 pl-7 pr-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                {logs.length > 0 && (
                  <AdminActionButton variant="ghost" onClick={handleClearLogs} icon={<Trash2 size={12} />}>
                    Vider
                  </AdminActionButton>
                )}
              </div>
            }
            noPadding
          >
            {filteredLogs.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-1.5 py-12 text-center">
                <ShieldCheck size={20} className="text-slate-300" />
                <p className="text-xs font-medium text-slate-700">Aucun événement enregistré</p>
                <p className="text-[11px] text-slate-400">Les actions administrateur apparaîtront ici en temps réel.</p>
              </div>
            ) : (
              <div className="admin-table-wrap max-h-[440px] overflow-y-auto">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Action</th>
                      <th>Détail</th>
                      <th>Acteur</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLogs.map((entry) => (
                      <tr key={entry.id}>
                        <td className="whitespace-nowrap font-mono text-[11px] text-slate-500">
                          {new Date(entry.at).toLocaleString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="whitespace-nowrap">
                          <AdminStatusBadge
                            tone={
                              entry.level === 'warning'
                                ? 'warning'
                                : entry.level === 'security'
                                  ? 'success'
                                  : 'neutral'
                            }
                          >
                            {entry.action}
                          </AdminStatusBadge>
                        </td>
                        <td className="text-xs text-slate-600">{entry.detail}</td>
                        <td className="whitespace-nowrap font-mono text-[11px] text-slate-500">{entry.actor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </AdminPanel>
        </div>
      </div>
    </div>
  );
}
