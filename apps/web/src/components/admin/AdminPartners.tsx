/**
 * Gestion Partenaires Pro, Offres & Réservations du Back-Office lov&Up.
 * Présentation tabulaire sobre, recherche instantanée et actions de modération directes.
 */
import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  Check,
  Gift,
  RotateCcw,
  Search,
  ShoppingBag,
  Store,
  Trash2,
} from 'lucide-react';
import { IconButton, useToast } from '../ui';
import {
  ensurePartnersSeeded,
  loadBookings,
  loadOffers,
  loadPartners,
  partnerCategoryMeta,
  resetPartnersPlatform,
  saveBookings,
  saveOffers,
  savePartners,
} from '../../store/partnersStore';
import { logAdminEvent } from '../../lib/adminAuth';
import { cx } from '../../lib/utils';
import type { PartnerAccount, PartnerBooking, PartnerOffer } from '../../types';
import {
  AdminActionButton,
  AdminKpiCard,
  AdminPageHeader,
  AdminPanel,
  AdminStatusBadge,
} from './AdminPrimitives';

type SubTab = 'partners' | 'offers' | 'bookings';

export function AdminPartners() {
  const toast = useToast();
  const [subTab, setSubTab] = useState<SubTab>('partners');
  const [query, setQuery] = useState('');
  const [partners, setPartners] = useState<PartnerAccount[]>([]);
  const [offers, setOffers] = useState<PartnerOffer[]>([]);
  const [bookings, setBookings] = useState<PartnerBooking[]>([]);

  const refresh = () => {
    setPartners(loadPartners());
    setOffers(loadOffers());
    setBookings(loadBookings());
  };

  useEffect(() => {
    void ensurePartnersSeeded().then(refresh);
    window.addEventListener('lovandup:partners-updated', refresh);
    return () => window.removeEventListener('lovandup:partners-updated', refresh);
  }, []);

  const partnerName = (id: string) => partners.find((p) => p.id === id)?.businessName ?? id;

  const patchPartner = (id: string, patch: Partial<PartnerAccount>, label: string) => {
    savePartners(loadPartners().map((p) => (p.id === id ? { ...p, ...patch } : p)));
    logAdminEvent('Modération partenaire', `${partnerName(id)} : ${label}`);
    refresh();
  };

  const removePartner = (p: PartnerAccount) => {
    savePartners(loadPartners().filter((x) => x.id !== p.id));
    saveOffers(loadOffers().filter((o) => o.partnerId !== p.id));
    saveBookings(loadBookings().filter((b) => b.partnerId !== p.id));
    logAdminEvent('Suppression partenaire', p.businessName, 'warning');
    toast(`Partenaire « ${p.businessName} » supprimé`);
    refresh();
  };

  const patchOffer = (id: string, patch: Partial<PartnerOffer>, label: string) => {
    saveOffers(loadOffers().map((o) => (o.id === id ? { ...o, ...patch } : o)));
    logAdminEvent('Modération offre', `${id} : ${label}`);
    refresh();
  };

  const deleteOffer = (o: PartnerOffer) => {
    saveOffers(loadOffers().filter((x) => x.id !== o.id));
    logAdminEvent('Suppression offre partenaire', o.title, 'warning');
    toast('Offre supprimée');
    refresh();
  };

  const setBookingStatus = (b: PartnerBooking, status: PartnerBooking['status']) => {
    saveBookings(loadBookings().map((x) => (x.id === b.id ? { ...x, status } : x)));
    logAdminEvent('Statut réservation', `${b.offerTitle} -> ${status}`);
    toast('Statut de réservation mis à jour', 'success');
    refresh();
  };

  const deleteBooking = (b: PartnerBooking) => {
    saveBookings(loadBookings().filter((x) => x.id !== b.id));
    logAdminEvent('Suppression réservation', b.offerTitle, 'warning');
    toast('Réservation supprimée');
    refresh();
  };

  const handleReset = async () => {
    await resetPartnersPlatform();
    logAdminEvent('Réinitialisation partenaires', 'Partenaires, offres et réservations restaurés', 'warning');
    toast('Écosystème partenaires réinitialisé', 'success');
    refresh();
  };

  const q = query.trim().toLowerCase();
  const filteredPartners = useMemo(
    () =>
      partners.filter(
        (p) => !q || p.businessName.toLowerCase().includes(q) || p.city.toLowerCase().includes(q) || p.login.toLowerCase().includes(q),
      ),
    [partners, q],
  );
  const filteredOffers = useMemo(
    () =>
      offers.filter(
        (o) =>
          !q ||
          o.title.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q) ||
          partnerName(o.partnerId).toLowerCase().includes(q),
      ),
    [offers, partners, q],
  );
  const filteredBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          !q ||
          b.offerTitle.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.recipientName.toLowerCase().includes(q) ||
          partnerName(b.partnerId).toLowerCase().includes(q),
      ),
    [bookings, partners, q],
  );

  const activePartnersCount = partners.filter((p) => p.status === 'active').length;
  const activeOffersCount = offers.filter((o) => o.active).length;
  const totalRevenue = bookings.reduce((acc, b) => acc + (b.amount || 0), 0);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Écosystème commercial"
        title="Partenaires Pro, Offres & Réservations"
        description="Modération des enseignes, publication des offres et suivi des réservations couples (portail /partner)."
        actions={
          <AdminActionButton variant="secondary" onClick={() => void handleReset()} icon={<RotateCcw size={13} />}>
            Réinitialiser démo
          </AdminActionButton>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <AdminKpiCard
          label="Enseignes actives"
          value={`${activePartnersCount}/${partners.length}`}
          sub="Partenaires validés sur la plateforme"
          icon={Store}
          badge="Modération"
        />
        <AdminKpiCard
          label="Offres publiées"
          value={`${activeOffersCount}/${offers.length}`}
          sub="Expériences actives visibles côté couples"
          icon={Gift}
        />
        <AdminKpiCard
          label="Réservations & Volume"
          value={`${totalRevenue} €`}
          sub={`${bookings.length} réservation(s) enregistrée(s)`}
          icon={ShoppingBag}
          badgeTone="success"
        />
      </div>

      {/* Onglets sobres + recherche */}
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-0 sm:flex-row sm:items-center">
        <div className="flex gap-1">
          {(
            [
              ['partners', `Enseignes (${partners.length})`, Store],
              ['offers', `Offres (${offers.length})`, Gift],
              ['bookings', `Réservations (${bookings.length})`, Calendar],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = subTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={cx(
                  '-mb-px inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors',
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800',
                )}
              >
                <Icon size={14} /> {label}
              </button>
            );
          })}
        </div>
        <div className="relative mb-2 w-full sm:mb-1.5 sm:w-64">
          <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer…"
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* ─── ENSEIGNES ─── */}
      {subTab === 'partners' && (
        <AdminPanel title={`Enseignes partenaires (${filteredPartners.length})`} noPadding>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Enseigne</th>
                  <th>Catégorie</th>
                  <th>Ville / Login Pro</th>
                  <th>Offres / Réserv.</th>
                  <th>CA estimé</th>
                  <th>Statut &amp; Vérification</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {filteredPartners.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                      Aucun partenaire trouvé.
                    </td>
                  </tr>
                ) : (
                  filteredPartners.map((p) => {
                    const cat = partnerCategoryMeta(p.category);
                    const oCount = offers.filter((o) => o.partnerId === p.id).length;
                    const bCount = bookings.filter((b) => b.partnerId === p.id).length;
                    const rev = bookings.filter((b) => b.partnerId === p.id).reduce((s, b) => s + (b.amount || 0), 0);
                    return (
                      <tr key={p.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: p.accentColor }}
                            />
                            <span className="font-medium text-slate-900">{p.businessName}</span>
                            {p.verified && <BadgeCheck size={14} className="text-emerald-600" />}
                          </div>
                        </td>
                        <td>
                          <AdminStatusBadge tone="neutral">{cat.label}</AdminStatusBadge>
                        </td>
                        <td className="text-xs text-slate-600">
                          {p.city} · <span className="font-mono text-slate-800">{p.login}</span>
                        </td>
                        <td className="font-mono text-xs text-slate-700">
                          {oCount} / {bCount}
                        </td>
                        <td className="font-mono text-xs font-semibold text-slate-900">{rev} €</td>
                        <td>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                patchPartner(
                                  p.id,
                                  { status: p.status === 'active' ? 'paused' : 'active' },
                                  p.status === 'active' ? 'Mis en pause' : 'Activé',
                                )
                              }
                            >
                              <AdminStatusBadge tone={p.status === 'active' ? 'success' : 'warning'} dot>
                                {p.status === 'active' ? 'Actif' : 'Suspendu'}
                              </AdminStatusBadge>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                patchPartner(p.id, { verified: !p.verified }, p.verified ? 'Badge retiré' : 'Badge vérifié')
                              }
                            >
                              <AdminStatusBadge tone={p.verified ? 'info' : 'neutral'}>
                                {p.verified ? 'Vérifié' : 'Non vérifié'}
                              </AdminStatusBadge>
                            </button>
                          </div>
                        </td>
                        <td>
                          <IconButton label="Supprimer" size="sm" onClick={() => removePartner(p)}>
                            <Trash2 size={14} />
                          </IconButton>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </AdminPanel>
      )}

      {/* ─── OFFRES ─── */}
      {subTab === 'offers' && (
        <AdminPanel title={`Offres commerciales (${filteredOffers.length})`} noPadding>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Enseigne</th>
                  <th>Offre</th>
                  <th>Tarif / Promo</th>
                  <th>Réserv.</th>
                  <th>Visibilité</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody>
                {filteredOffers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      Aucune offre trouvée.
                    </td>
                  </tr>
                ) : (
                  filteredOffers.map((o) => (
                    <tr key={o.id}>
                      <td className="font-medium text-slate-900">{partnerName(o.partnerId)}</td>
                      <td className="max-w-sm">
                        <p className="font-medium text-slate-900">{o.title}</p>
                        <p className="truncate text-[11px] text-slate-500">{o.description}</p>
                      </td>
                      <td className="whitespace-nowrap font-mono text-xs text-slate-700">
                        {o.priceLabel}
                        {o.promoCode && (
                          <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                            {o.promoCode}
                          </span>
                        )}
                      </td>
                      <td className="font-mono text-xs">{o.bookingsCount}</td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => patchOffer(o.id, { active: !o.active }, o.active ? 'Masquée' : 'Publiée')}
                          >
                            <AdminStatusBadge tone={o.active ? 'success' : 'neutral'} dot>
                              {o.active ? 'Visible' : 'Masquée'}
                            </AdminStatusBadge>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              patchOffer(
                                o.id,
                                { suggestInGivings: !o.suggestInGivings },
                                o.suggestInGivings ? 'Retirée des suggestions' : 'Ajoutée aux suggestions',
                              )
                            }
                          >
                            <AdminStatusBadge tone={o.suggestInGivings ? 'info' : 'neutral'}>
                              {o.suggestInGivings ? 'Suggérée' : 'Standard'}
                            </AdminStatusBadge>
                          </button>
                        </div>
                      </td>
                      <td>
                        <IconButton label="Supprimer" size="sm" onClick={() => deleteOffer(o)}>
                          <Trash2 size={14} />
                        </IconButton>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </AdminPanel>
      )}

      {/* ─── RÉSERVATIONS ─── */}
      {subTab === 'bookings' && (
        <AdminPanel title={`Réservations clients (${filteredBookings.length})`} noPadding>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Enseigne &amp; Offre</th>
                  <th>Client -&gt; Destinataire</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                      Aucune réservation trouvée.
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id}>
                      <td className="whitespace-nowrap font-mono text-xs text-slate-600">{b.date}</td>
                      <td>
                        <p className="font-medium text-slate-900">{b.offerTitle}</p>
                        <p className="text-[11px] text-slate-500">{partnerName(b.partnerId)}</p>
                      </td>
                      <td className="text-xs text-slate-700">
                        {b.customerName} -&gt; <strong>{b.recipientName}</strong>
                      </td>
                      <td className="font-mono text-xs font-semibold text-slate-900">{b.amount} €</td>
                      <td>
                        <AdminStatusBadge
                          tone={b.status === 'completed' ? 'success' : b.status === 'confirmed' ? 'info' : 'warning'}
                          dot
                        >
                          {b.status === 'new' ? 'Nouvelle' : b.status === 'confirmed' ? 'Confirmée' : 'Terminée'}
                        </AdminStatusBadge>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          {b.status !== 'completed' && (
                            <AdminActionButton
                              variant="secondary"
                              onClick={() => setBookingStatus(b, b.status === 'new' ? 'confirmed' : 'completed')}
                              icon={<Check size={12} />}
                            >
                              {b.status === 'new' ? 'Confirmer' : 'Clôturer'}
                            </AdminActionButton>
                          )}
                          <IconButton label="Supprimer" size="sm" onClick={() => deleteBooking(b)}>
                            <Trash2 size={14} />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </AdminPanel>
      )}
    </div>
  );
}
