import type { FaceId, StickerColor } from '../../types';
import { faceOrientationAtIndex, inverseFaceOrientationIndex } from './faceOrientation';
import { inferOrientationIndicesFromScans } from './scanOrientationSearch';
import { buildFaceletFromMap, faceletToFaceMap, FACELET_ORDER } from './state';

/** Apply one of four scan-orientation variants (90° rotations only). */
export function orientFaceByIndex(colors: StickerColor[], index: number): StickerColor[] {
  return faceOrientationAtIndex(colors, index);
}

/** Inverse index so orient(orient(raw, fwd), inv) restores raw. */
export function inverseOrientationIndex(forwardIndex: number): number {
  return inverseFaceOrientationIndex(forwardIndex);
}

/** Joint 4⁶ search: map raw scan grids onto the solver facelet. */
export function inferScanOrientationIndices(
  scannedFaces: Map<FaceId, StickerColor[]>,
  solverFacelet: string,
): Record<FaceId, number> {
  return inferOrientationIndicesFromScans(scannedFaces, solverFacelet);
}

/** Map solver facelet stickers back to the scanned per-face grid layout. */
export function faceletInScanLayout(
  solverFacelet: string,
  orientationIndices: Partial<Record<FaceId, number>>,
): string {
  if (!solverFacelet || solverFacelet.length !== 54) return solverFacelet;

  const canonical = faceletToFaceMap(solverFacelet);
  const display = new Map<FaceId, StickerColor[]>();

  for (const faceId of FACELET_ORDER) {
    const face = canonical.get(faceId);
    if (!face) continue;
    const forward = orientationIndices[faceId] ?? 0;
    const inverse = inverseOrientationIndex(forward);
    display.set(faceId, faceOrientationAtIndex([...face], inverse));
  }

  return buildFaceletFromMap(display);
}
