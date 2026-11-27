import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Map, MapPin, PenLine, Plus, X } from 'lucide-react';
import { BottomSheet, Button, Chip, FlatStoryCatIcon, Segmented, useToast } from '../ui';
import { useApp } from '../../store/AppContext';
import {
  CUSTOM_CATEGORY_SWATCHES,
  EVENT_CATEGORY_LIST,
  formatEventLocation,
  getStoryCategoryStyle,
} from '../../data/storyCategories';
import { InteractiveMapPicker } from './InteractiveMapPicker';
import { compressPhotoFile, cx, formatMediaBytes, todayISO, uid } from '../../lib/utils';
import type { EventCategory, EventLocation } from '../../types';

interface AddEventSheetProps {
  open: boolean;
  onClose: () => void;
  initialDate?: string;
}

type LocationMode = 'manual' | 'map';

const EMPTY_LOCATION: EventLocation = {
  place: '',
  city: '',
  country: '',
};

export function AddEventSheet({ open, onClose, initialDate }: AddEventSheetProps) {
  const { state, update } = useApp();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO());
  const [category, setCategory] = useState<EventCategory>('Petit bonheur');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [imageMeta, setImageMeta] = useState<string | undefined>();
  const [loadingImg, setLoadingImg] = useState(false);

  // Création de catégorie personnalisée réutilisable
  const [creatingCat, setCreatingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(CUSTOM_CATEGORY_SWATCHES[0]);

  // Lieu du moment (saisie libre ou carte interactive)
  const [locMode, setLocMode] = useState<LocationMode>('manual');
  const [location, setLocation] = useState<EventLocation>(EMPTY_LOCATION);

  const customCategories = state.customEventCategories ?? [];

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setDate(initialDate ?? todayISO());
    setCategory('Petit bonheur');
    setDescription('');
    setImage(undefined);
    setImageMeta(undefined);
    setCreatingCat(false);
    setNewCatName('');
    setNewCatColor(CUSTOM_CATEGORY_SWATCHES[0]);
    setLocMode('manual');
    setLocation(EMPTY_LOCATION);
  }, [open, initialDate]);

  const onFile = async (file?: File) => {
    if (!file) return;
    setLoadingImg(true);
    try {
      const compressed = await compressPhotoFile(file);
      setImage(compressed.dataUrl);
      setImageMeta(`${compressed.format.toUpperCase()} · ${formatMediaBytes(compressed.bytes)}`);
    } catch {
      toast('Image illisible, essaie un autre fichier', 'warning');
    } finally {
      setLoadingImg(false);
    }
  };

  const handleCreateCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) return;

    const existingNative = EVENT_CATEGORY_LIST.find((c) => c.toLowerCase() === trimmed.toLowerCase());
    if (existingNative) {
      setCategory(existingNative);
      setCreatingCat(false);
      setNewCatName('');
      toast(`Catégorie « ${existingNative} » déjà disponible`);
      return;
    }

    const existingCustom = customCategories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
    if (existingCustom) {
      setCategory(existingCustom.name);
      setCreatingCat(false);
      setNewCatName('');
      toast(`Catégorie « ${existingCustom.name} » sélectionnée`);
      return;
    }

    update((s) => ({
      ...s,
      customEventCategories: [...(s.customEventCategories ?? []), { name: trimmed, color: newCatColor }],
    }));
    setCategory(trimmed);
    setCreatingCat(false);
    setNewCatName('');
    toast(`Catégorie « ${trimmed} » ajoutée pour la suite`, 'success');
  };

  const hasLocation = Boolean(
    location.place?.trim() ||
      location.city?.trim() ||
      location.country?.trim() ||
      (location.lat != null && location.lng != null),
  );

  const formattedLocation = formatEventLocation(location);

  const save = () => {
    const cleanLocation: EventLocation | undefined = hasLocation
      ? {
          place: location.place?.trim() || undefined,
          city: location.city?.trim() || undefined,
          country: location.country?.trim() || undefined,
          lat: location.lat,
          lng: location.lng,
        }
      : undefined;

    update((s) => ({
      ...s,
      events: [
        ...s.events,
        {
          id: uid(),
          title: title.trim(),
          date,
          category,
          description: description.trim(),
          image,
          location: cleanLocation,
        },
      ],
    }));
    toast('Souvenir ajouté à la Storyline', 'success');
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Nouveau souvenir"
      subtitle="Un moment à graver dans votre histoire."
      footer={
        <Button block disabled={!title.trim() || !date} onClick={save}>
          Ajouter à la Storyline
        </Button>
      }
    >
      <div className="space-y-5">
        <div>
          <label className="label" htmlFor="ev-title">
            Titre
          </label>
          <input
            id="ev-title"
            className="input"
            placeholder="Ex : Notre premier concert ensemble"
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label className="label" htmlFor="ev-date">
            Date
          </label>
          <input id="ev-date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        {/* Catégories natives + personnalisées réutilisables */}
        <div>
          <span className="label">Catégorie</span>
          <div className="flex flex-wrap gap-2">
            {EVENT_CATEGORY_LIST.map((c) => (
              <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
                <FlatStoryCatIcon id={c} size={13} /> {c}
              </Chip>
            ))}

            {customCategories.map((c) => {
              const active = category === c.name;
              return (
                <Chip key={c.name} active={active} onClick={() => setCategory(c.name)}>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: active ? 'currentColor' : c.color }}
                    aria-hidden
                  />
                  {c.name}
                </Chip>
              );
            })}

            <button
              type="button"
              onClick={() => setCreatingCat((v) => !v)}
              className={cx(
                'tap inline-flex items-center gap-1 rounded-pill border border-dashed px-3 py-1.5 text-xs font-semibold transition-colors',
                creatingCat
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-line bg-paper text-muted hover:border-primary/50 hover:text-ink',
              )}
            >
              <Plus size={13} /> Nouvelle
            </button>
          </div>

          {creatingCat && (
            <div className="mt-2.5 space-y-3 rounded-control border border-line bg-paper p-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-muted" htmlFor="ev-new-cat">
                  Nom de la catégorie (réutilisable par la suite)
                </label>
                <input
                  id="ev-new-cat"
                  className="input bg-surface py-2 text-xs"
                  placeholder="Ex : Restaurant, Concert, Famille, Tradition…"
                  maxLength={28}
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleCreateCategory();
                    }
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {CUSTOM_CATEGORY_SWATCHES.map((hex) => {
                    const selected = newCatColor === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Couleur ${hex}`}
                        onClick={() => setNewCatColor(hex)}
                        className={cx(
                          'tap grid h-6 w-6 place-items-center rounded-full transition-transform',
                          selected && 'scale-110 ring-2 ring-ink/30 ring-offset-2 ring-offset-paper',
                        )}
                        style={{ backgroundColor: hex }}
                      >
                        {selected && <Check size={12} className="text-white" />}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingCat(false);
                      setNewCatName('');
                    }}
                    className="tap rounded-control px-2.5 py-1.5 text-xs font-semibold text-muted hover:text-ink"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={!newCatName.trim()}
                    onClick={handleCreateCategory}
                    className="tap inline-flex items-center gap-1 rounded-control bg-primary px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
                  >
                    <Check size={12} /> Créer
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Aperçu discret si catégorie personnalisée active */}
          {customCategories.some((c) => c.name === category) && !creatingCat && (
            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: getStoryCategoryStyle(category, customCategories).hex }}
              />
              Catégorie personnalisée enregistrée pour vos prochains souvenirs.
            </p>
          )}
        </div>

        {/* Lieu du moment : saisie libre ou carte interactive */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="label mb-0">Lieu du moment (optionnel)</span>
            {hasLocation && (
              <button
                type="button"
                onClick={() => setLocation(EMPTY_LOCATION)}
                className="tap inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-primary"
              >
                <X size={11} /> Effacer
              </button>
            )}
          </div>

          <Segmented
            size="sm"
            value={locMode}
            onChange={setLocMode}
            options={[
              {
                value: 'manual',
                label: (
                  <>
                    <PenLine size={13} /> Saisie libre
                  </>
                ),
              },
              {
                value: 'map',
                label: (
                  <>
                    <Map size={13} /> Carte interactive
                  </>
                ),
              },
            ]}
          />

          {locMode === 'map' && <InteractiveMapPicker value={location} onChange={setLocation} />}

          <div className="space-y-2 rounded-control border border-line bg-paper/70 p-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-muted" htmlFor="ev-place">
                Restaurant / Lieu précis
              </label>
              <input
                id="ev-place"
                className="input bg-surface py-2 text-xs"
                placeholder="Ex : Bistro Paul Bert, Plage des Sables, Hôtel…"
                maxLength={60}
                value={location.place ?? ''}
                onChange={(e) => setLocation((prev) => ({ ...prev, place: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-muted" htmlFor="ev-city">
                  Ville
                </label>
                <input
                  id="ev-city"
                  className="input bg-surface py-2 text-xs"
                  placeholder="Ex : Paris, Rome…"
                  maxLength={40}
                  value={location.city ?? ''}
                  onChange={(e) => setLocation((prev) => ({ ...prev, city: e.target.value }))}
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-muted" htmlFor="ev-country">
                  Pays
                </label>
                <input
                  id="ev-country"
                  className="input bg-surface py-2 text-xs"
                  placeholder="Ex : France, Italie…"
                  maxLength={40}
                  value={location.country ?? ''}
                  onChange={(e) => setLocation((prev) => ({ ...prev, country: e.target.value }))}
                />
              </div>
            </div>

            {hasLocation && (
              <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-2 text-[11px]">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold text-ink">
                  <MapPin size={12} className="shrink-0 text-primary" />
                  <span className="truncate">
                    {formattedLocation ||
                      (location.lat != null && location.lng != null
                        ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`
                        : '')}
                  </span>
                </span>
                {location.lat != null && location.lng != null && (
                  <span className="shrink-0 rounded-pill bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-primary">
                    GPS OK
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="ev-desc">
            Description
          </label>
          <textarea
            id="ev-desc"
            rows={3}
            className="input resize-none"
            placeholder="Ce qui rend ce moment unique…"
            value={description}
            maxLength={400}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <span className="label">Visuel</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
          {image ? (
            <div className="relative overflow-hidden rounded-card">
              <img src={image} alt="Aperçu" className="h-44 w-full object-cover" />
              {imageMeta && (
                <span className="absolute bottom-2 left-2 rounded-pill bg-ink/70 px-2.5 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur">
                  Compressée · {imageMeta}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setImage(undefined);
                  setImageMeta(undefined);
                }}
                aria-label="Retirer la photo"
                className="tap absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-ink/60 text-white backdrop-blur"
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="tap flex h-24 w-full flex-col items-center justify-center gap-1 rounded-card border-2 border-dashed border-line bg-surface text-xs font-semibold text-muted"
            >
              <ImagePlus size={20} />
              {loadingImg ? 'Compression locale…' : 'Ajouter une photo'}
            </button>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
