/**
 * Utilitaires strictement dépendants du navigateur (DOM / Canvas / ImageBitmap / Clipboard).
 * Toutes les fonctions métier et la politique média (`IMAGE_UPLOAD_POLICY`) vivent dans `@lovandup/core`.
 */
import { IMAGE_UPLOAD_POLICY, estimateDataUrlBytes } from '@lovandup/core';

export interface CompressedPhotoResult {
  dataUrl: string;
  /** Taille binaire estimée après compression locale (en octets). */
  bytes: number;
  /** Taille originale du fichier sélectionné par l'utilisateur (en octets). */
  originalBytes: number;
  width: number;
  height: number;
  format: 'webp' | 'jpeg';
}

let cachedWebpSupport: boolean | null = null;

/** Détecte une seule fois si le navigateur encode nativement en WebP sur `<canvas>`. */
function supportsCanvasWebp(): boolean {
  if (cachedWebpSupport !== null) return cachedWebpSupport;
  try {
    const probe = document.createElement('canvas');
    probe.width = 2;
    probe.height = 2;
    cachedWebpSupport = probe.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

interface DecodedSource {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

/** Décode efficacement une image via `createImageBitmap` (EXIF respecté, RAM réduite) avec repli `Image`. */
async function decodeImageFile(file: File): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback vers Image + ObjectURL si le codec navigateur échoue sur createImageBitmap
    }
  }

  return new Promise<DecodedSource>((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Image illisible'));
    };
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.src = objectUrl;
  });
}

function renderCompressedCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  maxDim: number,
  mime: 'image/webp' | 'image/jpeg',
  quality: number,
): { dataUrl: string; bytes: number; width: number; height: number } {
  const ratio = Math.min(1, maxDim / Math.max(srcW, srcH, 1));
  const width = Math.max(1, Math.round(srcW * ratio));
  const height = Math.max(1, Math.round(srcH * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  const dataUrl = canvas.toDataURL(mime, quality);
  return { dataUrl, bytes: estimateDataUrlBytes(dataUrl), width, height };
}

/**
 * Compresse localement une photo avant tout stockage ou envoi réseau :
 * - Redimensionnement borné à `IMAGE_UPLOAD_POLICY.maxDimensionPx` (960 px)
 * - Encodage WebP prioritaire (repli JPEG automatique)
 * - Boucle adaptative sur la qualité puis sur la dimension (720 px) garantissant
 *   un poids final <= `IMAGE_UPLOAD_POLICY.targetMaxBytes` (180 Ko).
 */
export async function compressPhotoFile(
  file: File,
  opts?: { maxDimensionPx?: number; targetMaxBytes?: number },
): Promise<CompressedPhotoResult> {
  const maxDim = opts?.maxDimensionPx ?? IMAGE_UPLOAD_POLICY.maxDimensionPx;
  const targetBytes = opts?.targetMaxBytes ?? IMAGE_UPLOAD_POLICY.targetMaxBytes;
  const useWebp = supportsCanvasWebp();
  const mime: 'image/webp' | 'image/jpeg' = useWebp ? 'image/webp' : 'image/jpeg';
  const format: 'webp' | 'jpeg' = useWebp ? 'webp' : 'jpeg';

  const decoded = await decodeImageFile(file);
  try {
    const qualitySteps = [IMAGE_UPLOAD_POLICY.initialQuality, 0.68, 0.56, IMAGE_UPLOAD_POLICY.minQuality];
    let best = renderCompressedCanvas(decoded.source, decoded.width, decoded.height, maxDim, mime, qualitySteps[0]);

    if (best.bytes > targetBytes) {
      for (const q of qualitySteps.slice(1)) {
        best = renderCompressedCanvas(decoded.source, decoded.width, decoded.height, maxDim, mime, q);
        if (best.bytes <= targetBytes) break;
      }
    }

    // Second palier dimensionnel si la photo est très dense (ex: texture complexe haute fréquence)
    if (best.bytes > targetBytes && maxDim > IMAGE_UPLOAD_POLICY.fallbackDimensionPx) {
      for (const q of [0.68, 0.54, IMAGE_UPLOAD_POLICY.minQuality]) {
        best = renderCompressedCanvas(
          decoded.source,
          decoded.width,
          decoded.height,
          IMAGE_UPLOAD_POLICY.fallbackDimensionPx,
          mime,
          q,
        );
        if (best.bytes <= targetBytes) break;
      }
    }

    return {
      dataUrl: best.dataUrl,
      bytes: best.bytes,
      originalBytes: file.size,
      width: best.width,
      height: best.height,
      format,
    };
  } finally {
    decoded.cleanup();
  }
}

/** Raccourci rétrocompatible retournant directement la Data URL compressée. */
export async function resizeImage(file: File, maxSize = IMAGE_UPLOAD_POLICY.maxDimensionPx): Promise<string> {
  const result = await compressPhotoFile(file, { maxDimensionPx: maxSize });
  return result.dataUrl;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}
