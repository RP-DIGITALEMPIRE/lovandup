/**
 * Politique centralisée de compression photo avant upload & stockage backend.
 *
 * Source unique partagée entre :
 *  - apps/web (compression locale WebP/JPEG via Canvas / createImageBitmap)
 *  - apps/ios (downsampling matériel ImageIO + boucle JPEG)
 *  - apps/android (BitmapFactory inSampleSize 2 passes + WEBP_LOSSY/JPEG)
 *  - services/api (validation stricte des charges utiles entrantes)
 */

export const IMAGE_UPLOAD_POLICY = {
  /** Dimension maximale (largeur ou hauteur) en pixels après redimensionnement local. */
  maxDimensionPx: 960,
  /** Dimension de repli utilisée si la compression qualité seule ne suffit pas à passer sous le budget. */
  fallbackDimensionPx: 720,
  /** Budget cible maximal côté client (180 Ko binaires ≈ 240 Ko base64). */
  targetMaxBytes: 180_000,
  /** Plafond strict côté backend au-delà duquel une photo non compressée est refusée (350 Ko binaires). */
  hardMaxBytes: 350_000,
  /** Qualité initiale de compression (0..1). */
  initialQuality: 0.8,
  /** Qualité minimale de compression lors de la boucle adaptative (0..1). */
  minQuality: 0.44,
  /** Types MIME image autorisés pour les data URLs compressées. */
  allowedMimeTypes: ['image/webp', 'image/jpeg', 'image/png'] as const,
} as const;

export type AllowedImageMimeType = (typeof IMAGE_UPLOAD_POLICY.allowedMimeTypes)[number];

export interface ValidatedImagePayload {
  kind: 'data_url' | 'remote_url';
  mime?: AllowedImageMimeType;
  bytes: number;
}

const DATA_URL_RE = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;

/**
 * Estime fidèlement la taille binaire (en octets) d'une image encodée en Data URL base64.
 * Retourne 0 si la chaîne n'est pas une Data URL base64 valide.
 */
export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return 0;
  const b64 = dataUrl.slice(commaIdx + 1).replace(/\s+/g, '');
  if (!b64) return 0;
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

/**
 * Formate une taille en octets sous forme lisible en français (ex: "68 Ko", "1,2 Mo").
 */
export function formatMediaBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 Ko';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}

/**
 * Valide qu'un champ image (`StoryEvent.image`, `TruthDareChallenge.proofImage`, etc.)
 * respecte la politique de compression locale avant persistance en base.
 *
 * Lève une `Error` explicite en français si le format est refusé ou si la photo
 * dépasse le plafond strict (`hardMaxBytes`), protégeant ainsi le backend contre
 * les uploads bruts non compressés.
 */
export function validateCompressedImageDataUrl(
  rawValue: string | undefined | null,
  fieldLabel = 'Photo',
): ValidatedImagePayload | null {
  if (rawValue === undefined || rawValue === null) return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  // Autorise les URLs distantes HTTPS raisonnables (ex: CDN futur)
  if (/^https:\/\//i.test(trimmed)) {
    if (trimmed.length > 2048) {
      throw new Error(`${fieldLabel} : URL distante trop longue.`);
    }
    return { kind: 'remote_url', bytes: trimmed.length };
  }

  const match = trimmed.match(DATA_URL_RE);
  if (!match) {
    throw new Error(`${fieldLabel} : format invalide (image compressée WebP, JPEG ou PNG attendue).`);
  }

  const mime = match[1].toLowerCase() as AllowedImageMimeType;
  if (!(IMAGE_UPLOAD_POLICY.allowedMimeTypes as readonly string[]).includes(mime)) {
    throw new Error(`${fieldLabel} : format ${mime} non supporté (WebP, JPEG ou PNG uniquement).`);
  }

  const bytes = estimateDataUrlBytes(trimmed);
  if (bytes === 0) {
    throw new Error(`${fieldLabel} : contenu image vide.`);
  }
  if (bytes > IMAGE_UPLOAD_POLICY.hardMaxBytes) {
    throw new Error(
      `${fieldLabel} trop volumineuse (${formatMediaBytes(bytes)}). ` +
        `Maximum autorisé : ${formatMediaBytes(IMAGE_UPLOAD_POLICY.hardMaxBytes)} après compression locale.`,
    );
  }

  return { kind: 'data_url', mime, bytes };
}
