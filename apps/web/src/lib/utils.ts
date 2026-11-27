/**
 * Pont utilitaire Web : ré-exporte les fonctions pures de `@lovandup/core`
 * et les helpers navigateur de `./browserUtils`.
 */
export {
  IMAGE_UPLOAD_POLICY,
  addDays,
  clamp,
  cx,
  daysBetween,
  estimateDataUrlBytes,
  formatDate,
  formatMediaBytes,
  genInviteCode,
  isThisMonth,
  mulberry32,
  normalize,
  parseISO,
  pick,
  shuffle,
  todayISO,
  toISO,
  uid,
} from '@lovandup/core';
export {
  compressPhotoFile,
  copyToClipboard,
  resizeImage,
  type CompressedPhotoResult,
} from './browserUtils';
