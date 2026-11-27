import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, Lock, Save, ShieldCheck, Unlock, Upload } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { Button, Card, Chip, useToast } from '../ui';
import { AdminActionButton, AdminPageHeader } from './AdminPrimitives';
import { loadCatalogs, saveCatalogs, type PlatformCatalogs } from '../../store/catalogStore';
import {
  loadAllSpaceContent,
  loadSpaces,
  saveAllSpaceContent,
  saveSpaces,
  type SpaceContentSnapshot,
} from '../../store/spacesStore';
import { loadUserAccounts, saveUserAccounts, type UserAuthAccount } from '../../lib/userAuth';
import {
  loadBookings,
  loadOffers,
  loadPartners,
  saveBookings,
  saveOffers,
  savePartners,
} from '../../store/partnersStore';
import { loadDesignOverrides, saveDesignOverrides, type DesignOverrides } from '../../theme/customTokens';
import { logAdminEvent } from '../../lib/adminAuth';
import { copyToClipboard, todayISO } from '../../lib/utils';
import type { AppState, PartnerAccount, PartnerBooking, PartnerOffer, SpaceRecord } from '../../types';

type CollectionKey =
  | 'all'
  | 'state'
  | 'users'
  | 'spaces'
  | 'spaceData'
  | 'partners'
  | 'partnerOffers'
  | 'partnerBookings'
  | 'catalogs'
  | 'designOverrides';

const COLLECTIONS: { id: CollectionKey; label: string }[] = [
  { id: 'all', label: 'Tout (9 bases)' },
  { id: 'state', label: 'state (Actif)' },
  { id: 'users', label: 'users (Comptes)' },
  { id: 'spaces', label: 'spaces (Couples)' },
  { id: 'spaceData', label: 'space_data' },
  { id: 'partners', label: 'partners (Pro)' },
  { id: 'partnerOffers', label: 'partner_offers' },
  { id: 'partnerBookings', label: 'partner_bookings' },
  { id: 'catalogs', label: 'catalogs' },
  { id: 'designOverrides', label: 'design_overrides' },
];

interface FullBackup {
  state?: AppState;
  users?: UserAuthAccount[];
  spaces?: SpaceRecord[];
  spaceData?: Record<string, SpaceContentSnapshot>;
  partners?: PartnerAccount[];
  partnerOffers?: PartnerOffer[];
  partnerBookings?: PartnerBooking[];
  catalogs?: PlatformCatalogs;
  designOverrides?: DesignOverrides;
}

export function AdminJsonStudio() {
  const { state, update } = useApp();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [collection, setCollection] = useState<CollectionKey>('all');
  const [raw, setRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [writeUnlocked, setWriteUnlocked] = useState(false);

  const readCollection = useCallback(
    (key: CollectionKey): unknown => {
      switch (key) {
        case 'state':
          return state;
        case 'users':
          return loadUserAccounts();
        case 'spaces':
          return loadSpaces();
        case 'spaceData':
          return loadAllSpaceContent();
        case 'partners':
          return loadPartners();
        case 'partnerOffers':
          return loadOffers();
        case 'partnerBookings':
          return loadBookings();
        case 'catalogs':
          return loadCatalogs();
        case 'designOverrides':
          return loadDesignOverrides();
        case 'all':
        default:
          return {
            state,
            users: loadUserAccounts(),
            spaces: loadSpaces(),
            spaceData: loadAllSpaceContent(),
            partners: loadPartners(),
            partnerOffers: loadOffers(),
            partnerBookings: loadBookings(),
            catalogs: loadCatalogs(),
            designOverrides: loadDesignOverrides(),
          };
      }
    },
    [state],
  );

  useEffect(() => {
    setRaw(JSON.stringify(readCollection(collection), null, 2));
    setError(null);
  }, [collection, readCollection]);

  const applyParsed = (key: CollectionKey, parsed: unknown) => {
    if (key === 'all') {
      const bundle = parsed as FullBackup;
      if (bundle.state?.members) update(() => bundle.state!);
      if (Array.isArray(bundle.users)) saveUserAccounts(bundle.users);
      if (Array.isArray(bundle.spaces)) saveSpaces(bundle.spaces);
      if (bundle.spaceData && typeof bundle.spaceData === 'object') saveAllSpaceContent(bundle.spaceData);
      if (Array.isArray(bundle.partners)) savePartners(bundle.partners);
      if (Array.isArray(bundle.partnerOffers)) saveOffers(bundle.partnerOffers);
      if (Array.isArray(bundle.partnerBookings)) saveBookings(bundle.partnerBookings);
      if (bundle.catalogs?.givings && bundle.catalogs?.dates) saveCatalogs(bundle.catalogs);
      if (bundle.designOverrides && typeof bundle.designOverrides === 'object') saveDesignOverrides(bundle.designOverrides);
      return;
    }

    if (key === 'state') {
      const next = parsed as AppState;
      if (!next?.members || !Array.isArray(next.moods)) throw new Error('Structure AppState invalide.');
      update(() => next);
    } else if (key === 'users') {
      if (!Array.isArray(parsed)) throw new Error('Un tableau de comptes utilisateurs est attendu.');
      saveUserAccounts(parsed as UserAuthAccount[]);
    } else if (key === 'spaces') {
      if (!Array.isArray(parsed)) throw new Error('Un tableau d’espaces est attendu.');
      saveSpaces(parsed as SpaceRecord[]);
    } else if (key === 'spaceData') {
      if (!parsed || typeof parsed !== 'object') throw new Error('Objet spaceData attendu.');
      saveAllSpaceContent(parsed as Record<string, SpaceContentSnapshot>);
    } else if (key === 'partners') {
      if (!Array.isArray(parsed)) throw new Error('Un tableau de partenaires est attendu.');
      savePartners(parsed as PartnerAccount[]);
    } else if (key === 'partnerOffers') {
      if (!Array.isArray(parsed)) throw new Error('Un tableau d’offres est attendu.');
      saveOffers(parsed as PartnerOffer[]);
    } else if (key === 'partnerBookings') {
      if (!Array.isArray(parsed)) throw new Error('Un tableau de réservations est attendu.');
      saveBookings(parsed as PartnerBooking[]);
    } else if (key === 'catalogs') {
      const c = parsed as PlatformCatalogs;
      if (!Array.isArray(c?.givings) || !Array.isArray(c?.dates)) throw new Error('Catalogues invalides.');
      saveCatalogs(c);
    } else if (key === 'designOverrides') {
      saveDesignOverrides((parsed ?? {}) as DesignOverrides);
    }
  };

  const applyRaw = () => {
    try {
      const parsed = JSON.parse(raw);
      applyParsed(collection, parsed);
      setError(null);
      logAdminEvent('Édition JSON directe', `Collection « ${collection} » mise à jour`, 'warning');
      toast(`Collection « ${collection} » enregistrée ✓`, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de syntaxe JSON');
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = (ev.target?.result as string) ?? '';
      setRaw(text);
      try {
        const parsed = JSON.parse(text);
        applyParsed(collection, parsed);
        setError(null);
        logAdminEvent('Import JSON', `Fichier « ${file.name} » restauré dans ${collection}`, 'warning');
        toast(`Sauvegarde « ${file.name} » importée ✓`, 'success');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Fichier JSON invalide');
        toast('Fichier JSON invalide', 'warning');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleExport = () => {
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lovandup-${collection}-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    logAdminEvent('Export JSON', `Collection « ${collection} » téléchargée`);
    toast('Fichier JSON téléchargé', 'success');
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(raw);
    setCopied(ok);
    toast(ok ? 'JSON copié' : 'Copie impossible', ok ? 'success' : 'warning');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Export & Restauration · 9 collections"
        title="JSON Studio & Backups"
        description="Inspection brute, sauvegarde complète et restauration contrôlée par verrou d’écriture."
        actions={
          <>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleImport} />
            <AdminActionButton
              variant="secondary"
              disabled={!writeUnlocked}
              onClick={() => fileRef.current?.click()}
              icon={<Upload size={13} />}
            >
              Importer
            </AdminActionButton>
            <AdminActionButton variant="secondary" onClick={handleExport} icon={<Download size={13} />}>
              Exporter JSON
            </AdminActionButton>
            <AdminActionButton variant="secondary" onClick={handleCopy} icon={copied ? <Check size={13} /> : <Copy size={13} />}>
              {copied ? 'Copié' : 'Copier'}
            </AdminActionButton>
          </>
        }
      />

      {/* Verrou anti-altération JSON */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line bg-surface px-3.5 py-2.5 text-xs">
        <span className="flex items-center gap-2 text-muted">
          <ShieldCheck size={15} className={writeUnlocked ? 'text-primary' : 'text-success'} />
          {writeUnlocked
            ? 'Écriture JSON déverrouillée — vérifie toujours le contenu avant d’appliquer.'
            : 'Mode lecture seule actif pour protéger les bases utilisateurs contre toute altération.'}
        </span>
        <Button
          variant={writeUnlocked ? 'primary' : 'ghost'}
          size="sm"
          onClick={() => {
            setWriteUnlocked((v) => !v);
            logAdminEvent('Sécurité JSON Studio', writeUnlocked ? 'Mode lecture seule réactivé' : 'Écriture JSON déverrouillée', 'warning');
          }}
          icon={writeUnlocked ? <Lock size={13} /> : <Unlock size={13} />}
        >
          {writeUnlocked ? 'Verrouiller' : 'Déverrouiller l’écriture'}
        </Button>
      </div>

      {/* Sélecteur de collection */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {COLLECTIONS.map((c) => (
          <Chip key={c.id} active={collection === c.id} onClick={() => setCollection(c.id)}>
            {c.label}
          </Chip>
        ))}
      </div>

      <Card className="space-y-3">
        <p className="text-xs text-muted">
          Inspection et édition directe de la collection sélectionnée (validation JSON avant sauvegarde).
        </p>
        <textarea
          value={raw}
          readOnly={!writeUnlocked}
          onChange={(e) => {
            setRaw(e.target.value);
            setError(null);
          }}
          rows={18}
          spellCheck={false}
          className="input font-mono text-xs leading-relaxed read-only:bg-paper read-only:text-muted"
        />
        {error && (
          <p className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 font-mono text-xs text-primary">
            <AlertTriangle size={14} className="shrink-0" />
            <span>{error}</span>
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={!writeUnlocked}
            onClick={() => {
              setRaw(JSON.stringify(readCollection(collection), null, 2));
              setError(null);
            }}
          >
            Annuler
          </Button>
          <Button size="sm" disabled={!writeUnlocked} onClick={applyRaw} icon={<Save size={15} />}>
            Appliquer à la base
          </Button>
        </div>
      </Card>
    </div>
  );
}
