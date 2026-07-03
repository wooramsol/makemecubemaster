import type { FaceId } from '../../types';
import { CALIBRATION_ORDER, getFaceNumber } from './colors';

export function getNextScanFace(scanned: Iterable<FaceId>): FaceId | null {
  const done = new Set(scanned);
  for (const faceId of CALIBRATION_ORDER) {
    if (!done.has(faceId)) return faceId;
  }
  return null;
}

export function getScanStepHint(faceId: FaceId): string {
  return `${getFaceNumber(faceId)} of 6`;
}

/** @deprecated Use getScanStepHint */
export function getNetScanHint(faceId: FaceId): string {
  return getScanStepHint(faceId);
}
