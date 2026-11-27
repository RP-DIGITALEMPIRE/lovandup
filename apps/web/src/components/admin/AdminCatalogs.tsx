/**
 * Gestion & Consultation des Catalogues de la plateforme :
 *  1. Catalogue Officiel des 1 500 Coupons Offrir (500 Mignons · 500 Sortie · 500 Coquins 1–4 HOT)
 *  2. Référentiels éditoriaux locaux (Givings & Idées RDV)
 */
import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Dices,
  Download,
  Flame,
  Gift,
  Plus,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  X,
} from 'lucide-react';
import { ALL_COUPONS, type CouponCategory, type CouponHotLevel } from '@lovandup/core';
import { downloadCsv } from '../../services/adminApi';
import { cx, todayISO, uid } from '../../lib/utils';
import { Button, Card, Chip, FlatAmbianceIcon, FlatGivingCatIcon, IconButton, useToast } from '../ui';
import { GIVING_CATEGORIES, CLICHE_PATTERN } from '../../data/givingsCatalog';
import { AMBIANCES, BUDGETS, DURATIONS } from '../../data/dateIdeas';
import { loadCatalogs, resetCatalogs, saveCatalogs, type PlatformCatalogs } from '../../store/catalogStore';
import { logAdminEvent } from '../../lib/adminAuth';
import { ENABLE_TROUPLE } from '../../config/features';
import type { Ambiance, Budget, DateIdea, Duration, GivingCategory, GivingIdea } from '../../types';
import {
  AdminActionButton,
  AdminKpiCard,
  AdminPageHeader,
  AdminPanel,
  AdminStatusBadge,
} from './AdminPrimitives';

type CatalogTab = 'coupons' | 'givings' | 'dates';
const PAGE_SIZE = 25;

export function AdminCatalogs() {
  const toast = useToast();
  const [catalogs, setCatalogs] = useState<PlatformCatalogs>(loadCatalogs);
  const [tab, setTab] = useState<CatalogTab>('coupons');
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);

  // Filtres & pagination Catalogue 1 500 coupons
  const [couponCat, setCouponCat] = useState<CouponCategory | 'all'>('all');
  const [couponHot, setCouponHot] = useState<CouponHotLevel | 'all'>('all');
  const [couponSort, setCouponSort] = useState<'default' | 'points_desc' | 'points_asc'>('default');
  const [page, setPage] = useState(1);

  // Formulaire nouvelle idée Giving
  const [gCat, setGCat] = useState<GivingCategory>('express');
  const [gText, setGText] = useState('');
  const [gUsesKiff, setGUsesKiff] = useState(false);

  // Formulaire nouvelle idée RDV
  const [dTitle, setDTitle] = useState('');
  const [dDesc, setDDesc] = useState('');
  const [dBudget, setDBudget] = useState<Budget>('€€');
  const [dAmbiance, setDAmbiance] = useState<Ambiance>('Cocooning');
  const [dDuration, setDDuration] = useState<Duration>('Soirée');
  const [dTip, setDTip] = useState('');

  const persist = (next: PlatformCatalogs, logAction: string, logDetail: string) => {
    setCatalogs(next);
    saveCatalogs(next);
    logAdminEvent(logAction, logDetail);
  };

  const addGiving = () => {
    if (!gText.trim()) return;
    if (CLICHE_PATTERN.test(gText)) {
      toast('Attention : cette idée contient un mot bloqué par la règle anti-cliché.', 'warning');
      return;
    }
    const idea: GivingIdea = {
      id: `custom-${uid()}`,
      category: gCat,
      text: gText.trim(),
      languages: ['mots', 'temps', 'cadeaux', 'services', 'toucher'],
      usesKiff: gUsesKiff || gText.includes('{kiff}'),
    };
    persist({ ...catalogs, givings: [idea, ...catalogs.givings] }, 'Catalogue Givings', `Idée ajoutée (${gCat})`);
    setGText('');
    setGUsesKiff(false);
    setAdding(false);
    toast('Idée ajoutée au référentiel', 'success');
  };

  const deleteGiving = (id: string) => {
    if (catalogs.givings.length <= 1) {
      toast('Le catalogue doit contenir au moins 1 idée', 'warning');
      return;
    }
    persist(
      { ...catalogs, givings: catalogs.givings.filter((g) => g.id !== id) },
      'Catalogue Givings',
      `Idée supprimée (${id})`,
    );
    toast('Idée supprimée');
  };

  const addDate = () => {
    if (!dTitle.trim() || !dDesc.trim()) return;
    const idea: DateIdea = {
      id: `custom-${uid()}`,
      title: dTitle.trim(),
      description: dDesc.trim(),
      emoji: dAmbiance,
      budget: dBudget,
      ambiance: dAmbiance,
      duration: dDuration,
      troupleTip: dTip.trim() || undefined,
    };
    persist({ ...catalogs, dates: [idea, ...catalogs.dates] }, 'Catalogue RDV', `Idée ajoutée : ${idea.title}`);
    setDTitle('');
    setDDesc('');
    setDTip('');
    setAdding(false);
    toast('Idée de RDV ajoutée', 'success');
  };

  const deleteDate = (id: string) => {
    if (catalogs.dates.length <= 3) {
      toast('Le catalogue nécessite au moins 3 idées', 'warning');
      return;
    }
    persist(
      { ...catalogs, dates: catalogs.dates.filter((d) => d.id !== id) },
      'Catalogue RDV',
      `Idée supprimée (${id})`,
    );
    toast('Idée supprimée');
  };

  const handleReset = () => {
    const def = resetCatalogs();
    setCatalogs(def);
    logAdminEvent('Réinitialisation catalogues', 'Référentiels Givings & RDV restaurés par défaut', 'warning');
    toast('Catalogues restaurés par défaut', 'success');
  };

  const q = query.trim().toLowerCase();

  const filteredCoupons = useMemo(() => {
    let list = ALL_COUPONS.filter((c) => {
      if (couponCat !== 'all' && c.category !== couponCat) return false;
      if (couponCat === 'coquin' && couponHot !== 'all' && c.hotLevel !== couponHot) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
    if (couponSort === 'points_desc') list = [...list].sort((a, b) => b.points - a.points);
    if (couponSort === 'points_asc') list = [...list].sort((a, b) => a.points - b.points);
    return list;
  }, [couponCat, couponHot, couponSort, q]);

  const totalPages = Math.max(1, Math.ceil(filteredCoupons.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageCoupons = filteredCoupons.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const filteredGivings = catalogs.givings.filter((g) => !q || g.text.toLowerCase().includes(q) || g.category.includes(q));
  const filteredDates = catalogs.dates.filter(
    (d) =>
      !q ||
      d.title.toLowerCase().includes(q) ||
      d.description.toLowerCase().includes(q) ||
      d.ambiance.toLowerCase().includes(q),
  );

  const exportCouponsCsv = () => {
    downloadCsv(
      `lovandup-coupons-${todayISO()}.csv`,
      ['ID', 'Catégorie', 'Niveau HOT', 'Points', 'Titre', 'Description'],
      filteredCoupons.map((c) => [c.id, c.category, c.hotLevel ?? '', c.points, c.title, c.description]),
    );
    logAdminEvent('Export CSV coupons', `${filteredCoupons.length} coupon(s) exporté(s)`);
    toast(`${filteredCoupons.length} coupons exportés en CSV`, 'success');
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Contenus & Référentiels"
        title="Catalogues de la plateforme"
        description="Base officielle des 1 500 coupons Offrir (@lovandup/core) et référentiels éditoriaux locaux."
        actions={
          tab === 'coupons' ? (
            <AdminActionButton variant="secondary" onClick={exportCouponsCsv} icon={<Download size={13} />}>
              Exporter CSV ({filteredCoupons.length})
            </AdminActionButton>
          ) : (
            <>
              <AdminActionButton variant="secondary" onClick={handleReset} icon={<RotateCcw size={13} />}>
                Restaurer défaut
              </AdminActionButton>
              <AdminActionButton
                variant="primary"
                onClick={() => setAdding((v) => !v)}
                icon={adding ? <X size={13} /> : <Plus size={13} />}
              >
                {adding ? 'Fermer' : 'Nouvelle entrée'}
              </AdminActionButton>
            </>
          )
        }
      />

      {/* Onglets sobres */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200">
        {(
          [
            ['coupons', `Coupons Offrir (${ALL_COUPONS.length})`, Ticket],
            ['givings', `Idées Givings (${catalogs.givings.length})`, Gift],
            ['dates', `Idées RDV (${catalogs.dates.length})`, Dices],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setAdding(false);
                setQuery('');
                setPage(1);
              }}
              className={cx(
                '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors',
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

      {/* ── ONGLET 1 : 1 500 COUPONS OFFICIELS ───────────────────────────── */}
      {tab === 'coupons' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <AdminKpiCard
              label="Total catalogue"
              value={`${ALL_COUPONS.length}`}
              sub="Servi de manière identique sur Web, iOS & Android"
              icon={Ticket}
              badge="Sync core"
              badgeTone="success"
            />
            <AdminKpiCard
              label="Coupons Mignons"
              value="500"
              sub="Attentions douces & complicité quotidienne"
              icon={Gift}
            />
            <AdminKpiCard
              label="Coupons Sortie"
              value="500"
              sub="Escapades, gastronomie & découvertes"
              icon={Dices}
            />
            <AdminKpiCard
              label="Coupons Coquins"
              value="500"
              sub="125 par palier de 1 HOT à 4 HOT"
              icon={Flame}
              badge="1–4 HOT"
              badgeTone="warning"
            />
          </div>

          {/* Barre de filtres */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                {(
                  [
                    ['all', 'Toutes'],
                    ['mignon', 'Mignons'],
                    ['sortie', 'Sortie'],
                    ['coquin', 'Coquins'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setCouponCat(id);
                      if (id !== 'coquin') setCouponHot('all');
                      setPage(1);
                    }}
                    className={cx(
                      'rounded-md px-2.5 py-1 font-medium transition-colors',
                      couponCat === id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {couponCat === 'coquin' && (
                <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                  {(['all', 1, 2, 3, 4] as const).map((lvl) => (
                    <button
                      key={String(lvl)}
                      type="button"
                      onClick={() => {
                        setCouponHot(lvl);
                        setPage(1);
                      }}
                      className={cx(
                        'rounded-md px-2.5 py-1 font-medium transition-colors',
                        couponHot === lvl ? 'bg-amber-700 text-white' : 'text-slate-600 hover:text-slate-900',
                      )}
                    >
                      {lvl === 'all' ? 'Tous HOT' : `${lvl} HOT`}
                    </button>
                  ))}
                </div>
              )}

              <select
                value={couponSort}
                onChange={(e) => {
                  setCouponSort(e.target.value as typeof couponSort);
                  setPage(1);
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                <option value="default">Ordre du catalogue</option>
                <option value="points_desc">Points décroissants</option>
                <option value="points_asc">Points croissants</option>
              </select>
            </div>

            <div className="relative w-full sm:w-72">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Filtrer par titre, texte ou ID…"
                className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <AdminPanel
            title={`Catalogue filtré (${filteredCoupons.length} / ${ALL_COUPONS.length})`}
            subtitle={`Page ${safePage} sur ${totalPages} · 25 entrées par page`}
            action={
              <div className="flex items-center gap-1.5">
                <AdminActionButton
                  variant="secondary"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  icon={<ChevronLeft size={13} />}
                >
                  Précédent
                </AdminActionButton>
                <AdminActionButton
                  variant="secondary"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  icon={<ChevronRight size={13} />}
                >
                  Suivant
                </AdminActionButton>
              </div>
            }
            noPadding
          >
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Catégorie</th>
                    <th>Titre</th>
                    <th>Description</th>
                    <th className="text-right">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {pageCoupons.map((c) => (
                    <tr key={c.id}>
                      <td className="font-mono text-[11px] text-slate-400">{c.id}</td>
                      <td>
                        <AdminStatusBadge
                          tone={c.category === 'coquin' ? 'warning' : c.category === 'mignon' ? 'success' : 'info'}
                        >
                          {c.category}
                          {c.hotLevel ? ` · ${c.hotLevel} HOT` : ''}
                        </AdminStatusBadge>
                      </td>
                      <td className="font-medium text-slate-900">{c.title}</td>
                      <td className="max-w-md text-xs text-slate-600">{c.description}</td>
                      <td className="text-right font-mono text-xs font-semibold text-slate-900">{c.points} pts</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AdminPanel>
        </div>
      )}

      {/* ── ONGLET 2 & 3 : RÉFÉRENTIELS ÉDITORIAUX LOCAUX ────────────────── */}
      {tab !== 'coupons' && (
        <div className="space-y-4">
          {adding && tab === 'givings' && (
            <Card className="space-y-3">
              <p className="text-xs font-semibold text-slate-900">
                Nouvelle micro-attention (variables : <code>{'{name}'}</code>, <code>{'{kiff}'}</code>)
              </p>
              <div className="flex flex-wrap gap-2">
                {GIVING_CATEGORIES.map((c) => (
                  <Chip key={c.id} active={gCat === c.id} onClick={() => setGCat(c.id)}>
                    <FlatGivingCatIcon id={c.id} size={13} /> {c.label}
                  </Chip>
                ))}
              </div>
              <textarea
                rows={2}
                className="input text-sm"
                placeholder="Ex : Prépare à {name} une surprise rapide autour de « {kiff} » ce soir."
                value={gText}
                onChange={(e) => setGText(e.target.value)}
              />
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <input type="checkbox" checked={gUsesKiff} onChange={(e) => setGUsesKiff(e.target.checked)} />
                Utilise un petit kiff du profil ciblé ({'{kiff}'})
              </label>
              <Button variant="primary" size="sm" disabled={!gText.trim()} onClick={addGiving}>
                Ajouter au catalogue
              </Button>
            </Card>
          )}

          {adding && tab === 'dates' && (
            <Card className="space-y-3">
              <p className="text-xs font-semibold text-slate-900">Nouvelle idée de rendez-vous</p>
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                  <FlatAmbianceIcon id={dAmbiance} size={16} />
                </span>
                <input className="input flex-1 text-sm" placeholder="Titre du RDV" value={dTitle} onChange={(e) => setDTitle(e.target.value)} />
              </div>
              <textarea className="input text-sm" rows={2} placeholder="Description de l’expérience…" value={dDesc} onChange={(e) => setDDesc(e.target.value)} />
              <div className="grid grid-cols-3 gap-2">
                <select className="input py-2 text-xs" value={dBudget} onChange={(e) => setDBudget(e.target.value as Budget)}>
                  {BUDGETS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
                <select className="input py-2 text-xs" value={dAmbiance} onChange={(e) => setDAmbiance(e.target.value as Ambiance)}>
                  {AMBIANCES.map((a) => (
                    <option key={a.id} value={a.id}>{a.id}</option>
                  ))}
                </select>
                <select className="input py-2 text-xs" value={dDuration} onChange={(e) => setDDuration(e.target.value as Duration)}>
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              {ENABLE_TROUPLE && (
                <input className="input text-sm" placeholder="Astuce Trouple (optionnel)" value={dTip} onChange={(e) => setDTip(e.target.value)} />
              )}
              <Button variant="primary" size="sm" disabled={!dTitle.trim() || !dDesc.trim()} onClick={addDate}>
                Ajouter au catalogue
              </Button>
            </Card>
          )}

          <div className="relative max-w-md">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              placeholder="Filtrer les entrées…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {tab === 'givings' ? (
            <AdminPanel title={`Idées Givings (${filteredGivings.length})`} noPadding>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Catégorie</th>
                      <th>Contenu</th>
                      <th>Variables</th>
                      <th className="w-12" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredGivings.map((g) => (
                      <tr key={g.id}>
                        <td>
                          <AdminStatusBadge tone="neutral">{g.category}</AdminStatusBadge>
                        </td>
                        <td className="text-xs text-slate-800">{g.text}</td>
                        <td>
                          {g.usesKiff ? (
                            <AdminStatusBadge tone="success">kiff</AdminStatusBadge>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td>
                          <IconButton label="Supprimer" size="sm" onClick={() => deleteGiving(g.id)}>
                            <Trash2 size={14} />
                          </IconButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminPanel>
          ) : (
            <AdminPanel title={`Idées RDV (${filteredDates.length})`} noPadding>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Titre</th>
                      <th>Description</th>
                      <th>Paramètres</th>
                      <th className="w-12" />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDates.map((d) => (
                      <tr key={d.id}>
                        <td className="font-medium text-slate-900">{d.title}</td>
                        <td className="max-w-md text-xs text-slate-600">{d.description}</td>
                        <td className="whitespace-nowrap">
                          <div className="flex gap-1">
                            <AdminStatusBadge tone="neutral">{d.budget}</AdminStatusBadge>
                            <AdminStatusBadge tone="neutral">{d.ambiance}</AdminStatusBadge>
                            <AdminStatusBadge tone="neutral">{d.duration}</AdminStatusBadge>
                          </div>
                        </td>
                        <td>
                          <IconButton label="Supprimer" size="sm" onClick={() => deleteDate(d.id)}>
                            <Trash2 size={14} />
                          </IconButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AdminPanel>
          )}
        </div>
      )}
    </div>
  );
}
