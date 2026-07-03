import type { FaceId } from '../../types';
import { CALIBRATION_ORDER } from './colors';

/**
 * Cube net (scan order W R Y O G B = ①–⑥):
 *
 *       [⑤ F]
 * [① U] [② R] [③ D] [④ L]
 *       [⑥ B]
 */
export interface ScanNetSlot {
  faceId: FaceId;
  gridColumn: number;
  gridRow: number;
}

export const SCAN_NET_SLOTS: ScanNetSlot[] = [
  { faceId: 'U', gridColumn: 1, gridRow: 2 },
  { faceId: 'R', gridColumn: 2, gridRow: 2 },
  { faceId: 'D', gridColumn: 3, gridRow: 2 },
  { faceId: 'L', gridColumn: 4, gridRow: 2 },
  { faceId: 'F', gridColumn: 4, gridRow: 1 },
  { faceId: 'B', gridColumn: 4, gridRow: 3 },
];

export const SCAN_NET_HINT: Record<FaceId, string> = {
  U: '① left',
  R: '② center-left',
  D: '③ center',
  L: '④ right',
  F: '⑤ top',
  B: '⑥ bottom',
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
