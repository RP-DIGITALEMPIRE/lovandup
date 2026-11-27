import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Check,
  Gift,
  KeyRound,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Mail,
  Plus,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Button, Card, EmptyState, FlatPartnerCatIcon, IconButton, useToast } from '../ui';
import { Logo } from '../layout/Logo';
import {
  PARTNER_CATEGORIES,
  loadBookings,
  loadOffers,
  loadPartners,
  saveBookings,
  saveOffers,
  savePartners,
} from '../../store/partnersStore';
import { GIVING_CATEGORIES } from '../../data/givingsCatalog';
import { changePartnerPassword, type PartnerSession } from '../../lib/partnerAuth';
import { cx, uid } from '../../lib/utils';
import type { GivingCategory, PartnerAccount, PartnerBooking, PartnerCategory, PartnerOffer } from '../../types';

type Section = 'overview' | 'offers' | 'bookings' | 'profile';

const NAV: { id: Section; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Performances', icon: LayoutDashboard },
  { id: 'offers', label: 'Mes offres', icon: Gift },
  { id: 'bookings', label: 'Réservations', icon: ShoppingBag },
  { id: 'profile', label: 'Ma boutique', icon: Store },
];

interface PartnerDashboardProps {
  session: PartnerSession;
  onLogout: () => void;
  onExit: () => void;
}

export function PartnerDashboard({ session, onLogout, onExit }: PartnerDashboardProps) {
  const toast = useToast();
  const [section, setSection] = useState<Section>('overview');
  const [partners, setPartners] = useState<PartnerAccount[]>(loadPartners);
  const [offers, setOffers] = useState<PartnerOffer[]>(loadOffers);
  const [bookings, setBookings] = useState<PartnerBooking[]>(loadBookings);

  // Formulaire nouvelle offre
  const [addingOffer, setAddingOffer] = useState(false);
  const [oTitle, setOTitle] = useState('');
  const [oDesc, setODesc] = useState('');
  const [oPrice, setOPrice] = useState('35');
  const [oPriceLabel, setOPriceLabel] = useState('35 €');
  const [oPromoCode, setOPromoCode] = useState('');
  const [oPromoLabel, setOPromoLabel] = useState('');
  const [oCta, setOCta] = useState('Offrir ce service');
  const [oGivingCat, setOGivingCat] = useState<GivingCategory>('surprise');
  const [oInGivings, setOInGivings] = useState(true);
  const [oPitch, setOPitch] = useState('');

  // Mot de passe
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');

  useEffect(() => {
    const sync = () => {
      setPartners(loadPartners());
      setOffers(loadOffers());
      setBookings(loadBookings());
    };
    window.addEventListener('lovandup:partners-updated', sync);
    return () => window.removeEventListener('lovandup:partners-updated', sync);
  }, []);

  const me = partners.find((p) => p.id === session.partnerId);
  const myOffers = useMemo(() => offers.filter((o) => o.partnerId === session.partnerId), [offers, session.partnerId]);
  const myBookings = useMemo(
    () => bookings.filter((b) => b.partnerId === session.partnerId),
    [bookings, session.partnerId],
  );

  const stats = useMemo(() => {
    const activeOffers = myOffers.filter((o) => o.active).length;
    const inGivings = myOffers.filter((o) => o.active && o.suggestInGivings).length;
    const totalBookings = myBookings.length;
    const newBookings = myBookings.filter((b) => b.status === 'new').length;
    const revenue = myBookings.reduce((sum, b) => sum + (b.amount || 0), 0);
    return { activeOffers, inGivings, totalBookings, newBookings, revenue };
  }, [myOffers, myBookings]);

  if (!me) {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper p-6 text-center">
        <Card className="max-w-sm space-y-3">
          <p className="font-serif text-xl font-semibold">Compte partenaire introuvable</p>
          <Button block onClick={onLogout}>
            Se reconnecter
          </Button>
        </Card>
      </div>
    );
  }

  const updateMe = (patch: Partial<PartnerAccount>) => {
    const next = partners.map((p) => (p.id === me.id ? { ...p, ...patch } : p));
    setPartners(next);
    savePartners(next);
  };

  const createOffer = () => {
    if (!oTitle.trim() || !oDesc.trim()) return;
    const priceNum = Math.max(0, Number(oPrice) || 0);
    const offer: PartnerOffer = {
      id: `o-${uid()}`,
      partnerId: me.id,
      title: oTitle.trim(),
      description: oDesc.trim(),
      category: me.category,
      givingCategory: oGivingCat,
      priceLabel: oPriceLabel.trim() || `${priceNum} €`,
      priceValue: priceNum,
      promoCode: oPromoCode.trim().toUpperCase() || undefined,
      promoLabel: oPromoLabel.trim() || undefined,
      ctaLabel: oCta.trim() || 'Offrir ce service',
      suggestInGivings: oInGivings,
      givingPitch:
        oPitch.trim() || `Surprends {name} avec « ${oTitle.trim()} » proposé par ${me.businessName}.`,
      active: true,
      bookingsCount: 0,
    };
    const next = [offer, ...offers];
    setOffers(next);
    saveOffers(next);
    setOTitle('');
    setODesc('');
    setOPromoCode('');
    setOPromoLabel('');
    setOPitch('');
    setAddingOffer(false);
    toast('Offre publiée en direct sur lov&Up', 'success');
  };

  const patchOffer = (id: string, patch: Partial<PartnerOffer>) => {
    const next = offers.map((o) => (o.id === id ? { ...o, ...patch } : o));
    setOffers(next);
    saveOffers(next);
  };

  const removeOffer = (id: string) => {
    const next = offers.filter((o) => o.id !== id);
    setOffers(next);
    saveOffers(next);
    toast('Offre supprimée');
  };

  const setBookingStatus = (id: string, status: PartnerBooking['status']) => {
    const next = bookings.map((b) => (b.id === id ? { ...b, status } : b));
    setBookings(next);
    saveBookings(next);
    toast(status === 'confirmed' ? 'Réservation confirmée ✓' : 'Commande marquée terminée', 'success');
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    const res = await changePartnerPassword(me.id, curPwd, newPwd);
    if (!res.ok) {
      toast(res.error, 'warning');
      return;
    }
    setCurPwd('');
    setNewPwd('');
    toast('Mot de passe partenaire mis à jour', 'success');
  };

  return (
    <div className="min-h-dvh bg-paper text-ink">
      {/* Header Pro */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo className="shrink-0 text-2xl leading-none" />
            <span className="shrink-0 rounded-full bg-success px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Espace Partenaire
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1 text-xs font-semibold sm:inline-flex">
              <FlatPartnerCatIcon id={me.category} size={14} className="text-success" />
              {me.businessName}
              {me.verified && <BadgeCheck size={13} className="text-success" />}
            </span>
            <Button variant="ghost" size="sm" onClick={onExit} icon={<ArrowLeft size={14} />}>
              <span className="hidden sm:inline">Voir l’app</span>
              <span className="sm:hidden">App</span>
            </Button>
            <Button variant="danger" size="sm" onClick={onLogout} icon={<LogOut size={14} />}>
              <span className="hidden sm:inline">Déconnexion</span>
            </Button>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-line/70 px-4 py-2 md:hidden">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={cx(
                'tap inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold',
                section === id ? 'bg-success text-white' : 'bg-paper text-muted',
              )}
            >
              <Icon size={14} /> {label}
              {id === 'bookings' && stats.newBookings > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-[10px] text-white">{stats.newBookings}</span>
              )}
            </button>
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        {/* Sidebar desktop */}
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="sticky top-20 space-y-1">
            {NAV.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={cx(
                  'tap flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors',
                  section === id ? 'bg-success text-white' : 'text-muted hover:bg-surface hover:text-ink',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={17} /> {label}
                </span>
                {id === 'bookings' && stats.newBookings > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                    {stats.newBookings}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <main key={section} className="animate-fade-up min-w-0 flex-1 pb-12">
          {/* ─── 1. PERFORMANCES ─── */}
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow text-success">Portail Partenaire</p>
                  <h1 className="flex items-center gap-2 font-serif text-2xl font-semibold sm:text-3xl">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-control bg-success/15 text-success">
                      <FlatPartnerCatIcon id={me.category} size={20} />
                    </span>
                    Bonjour {me.businessName}
                  </h1>
                </div>
                <span
                  className={cx(
                    'rounded-full px-3 py-1 text-xs font-bold',
                    me.status === 'active'
                      ? 'bg-success/15 text-success'
                      : me.status === 'pending'
                        ? 'bg-accent/25 text-on-accent'
                        : 'bg-primary/15 text-primary',
                  )}
                >
                  Statut : {me.status === 'active' ? 'En ligne ✓' : me.status === 'pending' ? 'En validation' : 'En pause'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Offres actives', value: `${stats.activeOffers}/${myOffers.length}`, icon: Gift, tone: 'bg-success/15 text-success' },
                  { label: 'Proposées dans Givings', value: `${stats.inGivings}`, icon: Sparkles, tone: 'bg-primary/12 text-primary' },
                  { label: 'Réservations reçues', value: `${stats.totalBookings}`, icon: ShoppingBag, tone: 'bg-accent/20 text-on-accent' },
                  { label: 'Volume estimé', value: `${stats.revenue} €`, icon: TrendingUp, tone: 'bg-track text-ink' },
                ].map(({ label, value, icon: Icon, tone }) => (
                  <Card key={label} className="flex items-start gap-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${tone}`}>
                      <Icon size={18} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-muted">{label}</p>
                      <p className="font-serif text-2xl font-semibold text-ink">{value}</p>
                    </div>
                  </Card>
                ))}
              </div>

              <Card className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Dernières demandes clients</h2>
                  <Button variant="ghost" size="sm" onClick={() => setSection('bookings')}>
                    Tout voir
                  </Button>
                </div>
                {myBookings.length === 0 ? (
                  <p className="text-sm text-muted">Aucune réservation pour le moment. Publie une offre pour démarrer !</p>
                ) : (
                  <div className="space-y-2">
                    {myBookings.slice(0, 3).map((b) => (
                      <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-3.5 py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-ink">{b.offerTitle}</p>
                          <p className="text-muted">
                            {b.customerName} → pour <b>{b.recipientName}</b> · le {b.date}
                          </p>
                        </div>
                        <span className="font-serif text-base font-semibold text-primary">{b.amount} €</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* ─── 2. MES OFFRES & SERVICES ─── */}
          {section === 'offers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow text-success">Catalogue Boutique</p>
                  <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Mes offres &amp; services à offrir</h1>
                </div>
                <Button variant="success" size="sm" onClick={() => setAddingOffer((v) => !v)} icon={addingOffer ? <X size={15} /> : <Plus size={15} />}>
                  {addingOffer ? 'Fermer' : 'Nouvelle offre'}
                </Button>
              </div>

              {addingOffer && (
                <Card className="animate-fade-up space-y-4 border-success/40">
                  <h2 className="text-lg font-semibold">Publier une nouvelle offre</h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label">Titre de l’offre *</label>
                      <input className="input py-2.5 text-sm" placeholder="Ex : Bouquet surprise du matin" value={oTitle} onChange={(e) => setOTitle(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="label">Prix (€)</label>
                        <input
                          type="number"
                          min={0}
                          className="input py-2.5 text-sm"
                          value={oPrice}
                          onChange={(e) => {
                            setOPrice(e.target.value);
                            setOPriceLabel(`${e.target.value} €`);
                          }}
                        />
                      </div>
                      <div>
                        <label className="label">Affichage prix</label>
                        <input className="input py-2.5 text-sm" placeholder="35 €" value={oPriceLabel} onChange={(e) => setOPriceLabel(e.target.value)} />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="label">Description *</label>
                    <textarea rows={2} className="input resize-none text-sm" placeholder="Décris ce qui est inclus pour le couple…" value={oDesc} onChange={(e) => setODesc(e.target.value)} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="label">Code promo lov&amp;Up</label>
                      <input className="input py-2 text-sm font-mono uppercase" placeholder="LOVUP15" value={oPromoCode} onChange={(e) => setOPromoCode(e.target.value)} />
                    </div>
                    <div>
                      <label className="label">Libellé avantage</label>
                      <input className="input py-2 text-sm" placeholder="-15 % ou coupe offerte" value={oPromoLabel} onChange={(e) => setOPromoLabel(e.target.value)} />
                    </div>
                    <div>
                      <label className="label">Bouton d’action</label>
                      <input className="input py-2 text-sm" placeholder="Réserver / Offrir" value={oCta} onChange={(e) => setOCta(e.target.value)} />
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-success/30 bg-success/5 p-3.5">
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
                      <input type="checkbox" checked={oInGivings} onChange={(e) => setOInGivings(e.target.checked)} className="h-4 w-4 accent-success" />
                      Proposer automatiquement cette offre dans les idées « Petites Attentions » (Givings)
                    </label>
                    {oInGivings && (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[180px_1fr]">
                        <select className="input py-2 text-xs" value={oGivingCat} onChange={(e) => setOGivingCat(e.target.value as GivingCategory)}>
                          {GIVING_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          className="input py-2 text-xs"
                          placeholder="Phrase de suggestion (utilise {name} pour le prénom du partenaire)…"
                          value={oPitch}
                          onChange={(e) => setOPitch(e.target.value)}
                        />
                      </div>
                    )}
                  </div>

                  <Button variant="success" size="sm" disabled={!oTitle.trim() || !oDesc.trim()} onClick={createOffer}>
                    Publier l’offre
                  </Button>
                </Card>
              )}

              {myOffers.length === 0 ? (
                <EmptyState icon={<Gift size={22} />} title="Aucune offre publiée">
                  Ajoute ta première offre pour apparaître dans l’Espace Partenaires et les idées Givings.
                </EmptyState>
              ) : (
                <div className="space-y-3">
                  {myOffers.map((o) => (
                    <Card key={o.id} className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-serif text-lg font-semibold">{o.title}</h3>
                            <span className="font-serif font-semibold text-primary">{o.priceLabel}</span>
                            {o.promoCode && (
                              <span className="rounded-full bg-accent/25 px-2 py-0.5 font-mono text-[10px] font-bold text-on-accent">
                                {o.promoCode}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-muted">{o.description}</p>
                        </div>
                        <IconButton label="Supprimer" size="sm" onClick={() => removeOffer(o.id)}>
                          <Trash2 size={14} />
                        </IconButton>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => patchOffer(o.id, { active: !o.active })}
                            className={cx(
                              'tap rounded-full px-3 py-1 font-bold',
                              o.active ? 'bg-success/15 text-success' : 'bg-track text-muted',
                            )}
                          >
                            {o.active ? '● Visible sur l’app' : '○ Masquée'}
                          </button>
                          <button
                            type="button"
                            onClick={() => patchOffer(o.id, { suggestInGivings: !o.suggestInGivings })}
                            className={cx(
                              'tap inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold',
                              o.suggestInGivings ? 'bg-primary/12 text-primary' : 'bg-track text-muted',
                            )}
                          >
                            {o.suggestInGivings ? (
                              <>
                                <Lightbulb size={12} /> Proposée dans Givings
                              </>
                            ) : (
                              'Hors Givings'
                            )}
                          </button>
                        </div>
                        <span className="font-semibold text-muted">{o.bookingsCount} réservations</span>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── 3. RÉSERVATIONS & COMMANDES ─── */}
          {section === 'bookings' && (
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-success">Commandes lov&amp;Up</p>
                <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Réservations reçues ({myBookings.length})</h1>
              </div>

              {myBookings.length === 0 ? (
                <EmptyState icon={<Calendar size={22} />} title="Aucune réservation reçue">
                  Les commandes passées depuis lov&amp;Up apparaîtront ici en temps réel.
                </EmptyState>
              ) : (
                <div className="space-y-3">
                  {myBookings.map((b) => (
                    <Card key={b.id} className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              className={cx(
                                'rounded-full px-2.5 py-0.5 font-bold',
                                b.status === 'new' && 'bg-primary text-white',
                                b.status === 'confirmed' && 'bg-accent/25 text-on-accent',
                                b.status === 'completed' && 'bg-success/15 text-success',
                              )}
                            >
                              {b.status === 'new' ? 'Nouvelle' : b.status === 'confirmed' ? 'Confirmée' : 'Terminée ✓'}
                            </span>
                            <span className="font-mono text-muted">Prévue le {b.date}</span>
                            {b.promoCode && <span className="font-mono font-bold text-primary">Code {b.promoCode}</span>}
                          </div>
                          <h3 className="mt-1 font-serif text-lg font-semibold">{b.offerTitle}</h3>
                          <p className="text-xs text-muted">
                            Commandé par <b>{b.customerName}</b> pour <b>{b.recipientName}</b>
                          </p>
                        </div>
                        <span className="font-serif text-xl font-semibold text-ink">{b.amount} €</span>
                      </div>

                      {b.note && (
                        <p className="flex items-start gap-2 rounded-xl bg-paper px-3 py-2 text-xs italic text-ink/85">
                          <Mail size={13} className="mt-0.5 shrink-0 text-primary" />
                          <span>Mot / consigne : « {b.note} »</span>
                        </p>
                      )}

                      {b.status !== 'completed' && (
                        <div className="flex gap-2 border-t border-line pt-3">
                          {b.status === 'new' && (
                            <Button size="sm" variant="accent" onClick={() => setBookingStatus(b.id, 'confirmed')} icon={<Check size={14} />}>
                              Confirmer la demande
                            </Button>
                          )}
                          <Button size="sm" variant="success" onClick={() => setBookingStatus(b.id, 'completed')} icon={<Check size={14} />}>
                            Marquer comme honorée
                          </Button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── 4. MA BOUTIQUE & SÉCURITÉ ─── */}
          {section === 'profile' && (
            <div className="space-y-5">
              <div>
                <p className="eyebrow text-success">Identité Pro</p>
                <h1 className="font-serif text-2xl font-semibold sm:text-3xl">Ma fiche boutique &amp; accès</h1>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <Card className="space-y-4">
                  <h2 className="text-lg font-semibold">Informations publiques</h2>
                  <div className="flex items-center gap-3">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-control bg-success/15 text-success">
                      <FlatPartnerCatIcon id={me.category} size={24} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <label className="label">Nom de l’enseigne</label>
                      <input className="input" value={me.businessName} onChange={(e) => updateMe({ businessName: e.target.value })} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label">Catégorie</label>
                      <select
                        className="input py-3 text-sm"
                        value={me.category}
                        onChange={(e) => {
                          const cat = e.target.value as PartnerCategory;
                          updateMe({ category: cat, emoji: cat });
                        }}
                      >
                        {PARTNER_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label">Ville / Zone</label>
                      <input className="input" value={me.city} onChange={(e) => updateMe({ city: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="label">Accroche</label>
                    <input className="input" value={me.tagline} onChange={(e) => updateMe({ tagline: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Description</label>
                    <textarea rows={3} className="input resize-none text-sm" value={me.description} onChange={(e) => updateMe({ description: e.target.value })} />
                  </div>
                  <div>
                    <label className="label">Site web (optionnel)</label>
                    <input className="input text-sm" placeholder="https://…" value={me.website ?? ''} onChange={(e) => updateMe({ website: e.target.value })} />
                  </div>
                </Card>

                <Card className="space-y-4">
                  <div className="flex items-center gap-2">
                    <KeyRound size={18} className="text-success" />
                    <h2 className="text-lg font-semibold">Sécurité de votre compte Pro</h2>
                  </div>
                  <p className="text-xs text-muted">
                    Identifiant actuel : <b className="font-mono text-ink">{me.login}</b>
                  </p>
                  <form onSubmit={handlePasswordChange} className="space-y-3">
                    <div>
                      <label className="label">Mot de passe actuel</label>
                      <input type="password" className="input" value={curPwd} onChange={(e) => setCurPwd(e.target.value)} required />
                    </div>
                    <div>
                      <label className="label">Nouveau mot de passe (min. 6 car.)</label>
                      <input type="password" className="input" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required />
                    </div>
                    <Button type="submit" variant="success" block disabled={!curPwd || newPwd.length < 6}>
                      Mettre à jour mon mot de passe
                    </Button>
                  </form>
                </Card>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
