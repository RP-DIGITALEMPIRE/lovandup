/**
 * Validateurs de charges utiles entrantes pour @lovandup/api.
 *
 * Garantit que toute photo persistée (souvenir Storyline, preuve Douceur ou
 * synchronisation bulk snapshot) a bien été compressée localement et respecte
 * la politique centralisée `IMAGE_UPLOAD_POLICY` de `@lovandup/core`.
 */
import { validateCompressedImageDataUrl, type StoryEvent, type TruthDareChallenge } from '@lovandup/core';

/** Valide et nettoie un champ photo optionnel. Lève une erreur 400 explicite si non compressé. */
export function assertValidOptionalImage(raw: unknown, fieldLabel: string): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== 'string') {
    throw new Error(`${fieldLabel} : chaîne de caractères attendue.`);
  }
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  validateCompressedImageDataUrl(trimmed, fieldLabel);
  return trimmed;
}

/** Valide l'ensemble des médias présents dans un snapshot synchronisé en masse (`PUT /snapshot`). */
export function assertValidSnapshotMedia(payload: {
  events?: StoryEvent[];
  truthDareChallenges?: TruthDareChallenge[];
}): void {
  if (Array.isArray(payload.events)) {
    for (const ev of payload.events) {
      if (ev && typeof ev.image === 'string' && ev.image.trim()) {
        validateCompressedImageDataUrl(ev.image, `Photo du souvenir « ${ev.title || ev.id} »`);
      }
    }
  }
  if (Array.isArray(payload.truthDareChallenges)) {
    for (const ch of payload.truthDareChallenges) {
      if (ch && typeof ch.proofImage === 'string' && ch.proofImage.trim()) {
        validateCompressedImageDataUrl(ch.proofImage, 'Photo preuve Douceur');
      }
    }
  }
}
