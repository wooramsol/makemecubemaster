import type { FaceId } from '../../types';
import { CALIBRATION_ORDER } from './colors';

/**
 * Cube net (T-shape, hinge at B):
 *
 *       [U]
 * [L] [F] [R] [B]
 *       [D]
 */
export interface ScanNetSlot {
  faceId: FaceId;
  gridColumn: number;
  gridRow: number;
}

export const SCAN_NET_SLOTS: ScanNetSlot[] = [
  { faceId: 'U', gridColumn: 4, gridRow: 1 },
  { faceId: 'L', gridColumn: 1, gridRow: 2 },
  { faceId: 'F', gridColumn: 2, gridRow: 2 },
  { faceId: 'R', gridColumn: 3, gridRow: 2 },
  { faceId: 'B', gridColumn: 4, gridRow: 2 },
  { faceId: 'D', gridColumn: 4, gridRow: 3 },
];

export const SCAN_NET_HINT: Record<FaceId, string> = {
  U: 'top of net',
  F: 'center-left',
  R: 'center',
  B: 'hinge (right)',
  L: 'far left',
  D: 'bottom',
};

export function getNextScanFace(scanned: Iterable<FaceId>): FaceId | null {
  const done = new Set(scanned);
  for (const faceId of CALIBRATION_ORDER) {
    if (!done.has(faceId)) return faceId;
  }
  return null;
}

export function getNetScanHint(faceId: FaceId): string {
  return SCAN_NET_HINT[faceId];
}
