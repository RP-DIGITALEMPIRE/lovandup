import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Loader2, MapPin, Minus, Navigation, Plus, Search, X } from 'lucide-react';
import { clamp, cx } from '../../lib/utils';
import type { EventLocation } from '../../types';

const TILE_SIZE = 256;
const MIN_ZOOM = 2;
const MAX_ZOOM = 17;

const QUICK_PLACES: { label: string; city: string; country: string; lat: number; lng: number; zoom: number }[] = [
  { label: 'Paris', city: 'Paris', country: 'France', lat: 48.8566, lng: 2.3522, zoom: 12 },
  { label: 'Lyon', city: 'Lyon', country: 'France', lat: 45.764, lng: 4.8357, zoom: 12 },
  { label: 'Bordeaux', city: 'Bordeaux', country: 'France', lat: 44.8378, lng: -0.5792, zoom: 12 },
  { label: 'Rome', city: 'Rome', country: 'Italie', lat: 41.9028, lng: 12.4964, zoom: 12 },
  { label: 'Lisbonne', city: 'Lisbonne', country: 'Portugal', lat: 38.7223, lng: -9.1393, zoom: 12 },
];

function latLngToWorld(lat: number, lng: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const clampedLat = clamp(lat, -85.0511, 85.0511);
  const sinLat = Math.sin((clampedLat * Math.PI) / 180);
  const x = ((lng + 180) / 360) * scale;
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
  return { x, y };
}

function worldToLatLng(x: number, y: number, zoom: number) {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { lat: clamp(lat, -85.0511, 85.0511), lng: ((lng + 540) % 360) - 180 };
}

interface NominatimAddress {
  amenity?: string;
  restaurant?: string;
  cafe?: string;
  hotel?: string;
  tourism?: string;
  leisure?: string;
  building?: string;
  road?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  country?: string;
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: NominatimAddress;
}

function parseAddress(res: { name?: string; display_name?: string; address?: NominatimAddress }): {
  place?: string;
  city?: string;
  country?: string;
} {
  const a = res.address ?? {};
  const city = a.city ?? a.town ?? a.village ?? a.municipality;
  const country = a.country;
  const poi = a.restaurant ?? a.cafe ?? a.hotel ?? a.amenity ?? a.tourism ?? a.leisure ?? a.building;
  let place = poi ?? res.name;
  if (place && (place === city || place === country)) {
    place = undefined;
  }
  return { place, city, country };
}

interface InteractiveMapPickerProps {
  value: EventLocation;
  onChange: (next: EventLocation) => void;
}

export function InteractiveMapPicker({ value, onChange }: InteractiveMapPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 340, h: 210 });
  const [center, setCenter] = useState({
    lat: value.lat ?? 46.603354,
    lng: value.lng ?? 1.888334,
  });
  const [zoom, setZoom] = useState(value.lat != null ? 13 : 5);

  // Recherche de lieu (OpenStreetMap Nominatim)
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<NominatimResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [resolvingPin, setResolvingPin] = useState(false);

  // État du drag pour distinguer pan vs clic
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startWorldX: number;
    startWorldY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, startWorldX: 0, startWorldY: 0, moved: false });

  useEffect(() => {
    const el = mapRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const searchPlaces = async () => {
    const q = query.trim();
    if (q.length < 2) return;
    setSearching(true);
    setSearchError(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=fr&q=${encodeURIComponent(q)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('network');
      const data = (await res.json()) as NominatimResult[];
      setResults(data);
      if (data.length === 0) setSearchError('Aucun lieu trouvé. Essaie une ville, un pays ou un restaurant.');
    } catch {
      setSearchError('Recherche carte indisponible hors ligne — tu peux cliquer sur la carte ou saisir le lieu à la main.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectSearchResult = (item: NominatimResult) => {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    const parsed = parseAddress(item);
    const targetZoom =
      item.class === 'amenity' || item.class === 'tourism' || item.class === 'leisure'
        ? 15
        : item.type === 'country'
          ? 5
          : 12;
    setCenter({ lat, lng });
    setZoom(targetZoom);
    setResults([]);
    setQuery('');
    onChange({
      ...value,
      place: parsed.place ?? value.place,
      city: parsed.city ?? value.city,
      country: parsed.country ?? value.country,
      lat,
      lng,
    });
  };

  const dropPinAt = async (lat: number, lng: number) => {
    onChange({ ...value, lat, lng });
    setResolvingPin(true);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=${Math.min(18, Math.max(10, zoom))}&accept-language=fr`;
      const res = await fetch(url);
      if (res.ok) {
        const data = (await res.json()) as { name?: string; display_name?: string; address?: NominatimAddress };
        const parsed = parseAddress(data);
        onChange({
          place: parsed.place ?? value.place,
          city: parsed.city ?? value.city,
          country: parsed.country ?? value.country,
          lat,
          lng,
        });
      }
    } catch {
      /* hors ligne : on garde les coordonnées */
    } finally {
      setResolvingPin(false);
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const world = latLngToWorld(center.lat, center.lng, zoom);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startWorldX: world.x,
      startWorldY: world.y,
      moved: false,
    };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 5) dragRef.current.moved = true;
    if (!dragRef.current.moved) return;
    const nextLatLng = worldToLatLng(dragRef.current.startWorldX - dx, dragRef.current.startWorldY - dy, zoom);
    setCenter(nextLatLng);
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved && mapRef.current) {
      const rect = mapRef.current.getBoundingClientRect();
      const offsetX = e.clientX - rect.left - rect.width / 2;
      const offsetY = e.clientY - rect.top - rect.height / 2;
      const world = latLngToWorld(center.lat, center.lng, zoom);
      const clicked = worldToLatLng(world.x + offsetX, world.y + offsetY, zoom);
      void dropPinAt(clicked.lat, clicked.lng);
    }
  };

  // Calcul des tuiles visibles
  const centerWorld = latLngToWorld(center.lat, center.lng, zoom);
  const topLeftX = centerWorld.x - size.w / 2;
  const topLeftY = centerWorld.y - size.h / 2;
  const nTiles = Math.pow(2, zoom);
  const minTx = Math.floor(topLeftX / TILE_SIZE);
  const maxTx = Math.floor((topLeftX + size.w) / TILE_SIZE);
  const minTy = Math.max(0, Math.floor(topLeftY / TILE_SIZE));
  const maxTy = Math.min(nTiles - 1, Math.floor((topLeftY + size.h) / TILE_SIZE));

  const tiles: { key: string; url: string; left: number; top: number }[] = [];
  for (let tx = minTx; tx <= maxTx; tx++) {
    const wrappedX = ((tx % nTiles) + nTiles) % nTiles;
    for (let ty = minTy; ty <= maxTy; ty++) {
      const sub = ['a', 'b', 'c'][Math.abs(tx + ty) % 3];
      tiles.push({
        key: `${zoom}-${tx}-${ty}`,
        url: `https://${sub}.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${wrappedX}/${ty}.png`,
        left: tx * TILE_SIZE - topLeftX,
        top: ty * TILE_SIZE - topLeftY,
      });
    }
  }

  // Position écran du pin s'il existe
  const pinPos =
    value.lat != null && value.lng != null
      ? (() => {
          const pw = latLngToWorld(value.lat, value.lng, zoom);
          return { x: pw.x - topLeftX, y: pw.y - topLeftY };
        })()
      : null;

  return (
    <div className="space-y-2.5">
      {/* Barre de recherche de lieu / ville / pays / restaurant */}
      <div className="flex gap-1.5">
        <div className="relative flex-1">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            className="input py-2 pl-8 pr-8 text-xs"
            placeholder="Rechercher un restaurant, ville, pays…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void searchPlaces();
              }
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
              }}
              aria-label="Effacer"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              <X size={13} />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => void searchPlaces()}
          disabled={searching || query.trim().length < 2}
          className="tap inline-flex shrink-0 items-center gap-1 rounded-control bg-primary px-3 py-2 text-xs font-bold text-white disabled:opacity-45"
        >
          {searching ? <Loader2 size={13} className="animate-spin" /> : 'Chercher'}
        </button>
      </div>

      {/* Résultats de recherche */}
      {results.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-control border border-line bg-surface text-xs shadow-sm">
          {results.map((item) => (
            <li key={item.place_id}>
              <button
                type="button"
                onClick={() => selectSearchResult(item)}
                className="tap flex w-full items-start gap-2 px-3 py-2 text-left hover:bg-paper"
              >
                <MapPin size={13} className="mt-0.5 shrink-0 text-primary" />
                <span className="line-clamp-2 text-ink">{item.display_name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {searchError && <p className="text-[11px] font-medium text-primary">{searchError}</p>}

      {/* Raccourcis rapides */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
        {QUICK_PLACES.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setCenter({ lat: p.lat, lng: p.lng });
              setZoom(p.zoom);
              onChange({ ...value, city: p.city, country: p.country, lat: p.lat, lng: p.lng });
            }}
            className="tap inline-flex shrink-0 items-center gap-1 rounded-pill border border-line bg-paper px-2.5 py-0.5 text-[11px] font-semibold text-muted hover:border-primary/40 hover:text-ink"
          >
            <Navigation size={10} /> {p.label}
          </button>
        ))}
      </div>

      {/* Carte interactive tactile (glisser pour déplacer, toucher pour poser le repère) */}
      <div
        ref={mapRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className="relative h-[210px] w-full cursor-grab overflow-hidden rounded-control border border-line bg-[#EFECE6] touch-none select-none active:cursor-grabbing"
      >
        {/* Tuiles cartographiques Carto Voyager */}
        {tiles.map((t) => (
          <img
            key={t.key}
            src={t.url}
            alt=""
            draggable={false}
            className="pointer-events-none absolute max-w-none select-none"
            style={{ width: TILE_SIZE, height: TILE_SIZE, left: t.left, top: t.top }}
          />
        ))}

        {/* Repère posé */}
        {pinPos && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left: pinPos.x, top: pinPos.y }}
          >
            <div className="flex flex-col items-center">
              <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-primary text-white shadow-lift">
                <MapPin size={16} />
              </span>
              <span className="h-1.5 w-1.5 -mt-0.5 rounded-full bg-primary/60" />
            </div>
          </div>
        )}

        {/* Contrôles Zoom + / - */}
        <div
          className="absolute right-2.5 top-2.5 z-20 flex flex-col overflow-hidden rounded-control border border-line bg-surface/95 shadow-sm backdrop-blur-sm"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label="Zoomer"
            onClick={() => setZoom((z) => clamp(z + 1, MIN_ZOOM, MAX_ZOOM))}
            className="tap grid h-8 w-8 place-items-center text-ink hover:bg-paper"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            aria-label="Dézoomer"
            onClick={() => setZoom((z) => clamp(z - 1, MIN_ZOOM, MAX_ZOOM))}
            className="tap grid h-8 w-8 place-items-center border-t border-line text-ink hover:bg-paper"
          >
            <Minus size={14} />
          </button>
        </div>

        {/* Bandeau d'instruction discret en bas */}
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-20 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-pill bg-surface/92 px-2.5 py-1 text-[10px] font-semibold text-ink shadow-sm backdrop-blur-sm">
            {resolvingPin ? (
              <>
                <Loader2 size={11} className="animate-spin text-primary" /> Identification du lieu…
              </>
            ) : (
              'Glisse la carte · Touche pour placer le repère'
            )}
          </span>
          <span
            className={cx(
              'rounded-pill bg-surface/85 px-2 py-0.5 text-[9px] font-medium text-muted backdrop-blur-sm',
            )}
          >
            © OSM · CARTO
          </span>
        </div>
      </div>
    </div>
  );
}
