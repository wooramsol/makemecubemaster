import type { FaceId, StickerColor } from '../../types';
import { faceOrientationAtIndex, faceOrientationIndexCost, inverseFaceOrientationIndex } from './faceOrientation';
import { buildFaceletFromMap, faceletToFaceMap, FACELET_ORDER } from './state';

/** Apply one of up to eight scan-orientation variants (rotations + mirror). */
export function orientFaceByIndex(colors: StickerColor[], index: number): StickerColor[] {
  return faceOrientationAtIndex(colors, index);
}

/** Inverse index so orient(orient(raw, fwd), inv) restores raw. */
export function inverseOrientationIndex(forwardIndex: number): number {
  return inverseFaceOrientationIndex(forwardIndex);
}

/**
 * For each face, which orientation index maps the scanned grid to the solver facelet.
 * Uses the same face data that was sent to the solver worker.
 */
export function inferScanOrientationIndices(
  scannedFaces: Map<FaceId, StickerColor[]>,
  solverFacelet: string,
): Record<FaceId, number> {
  const resolved = faceletToFaceMap(solverFacelet);
  const result = {} as Record<FaceId, number>;

  for (const faceId of FACELET_ORDER) {
    const raw = scannedFaces.get(faceId);
    const canonical = resolved.get(faceId);
    if (!raw || !canonical) {
      result[faceId] = 0;
      continue;
    }

    let bestIndex = 0;
    let bestScore = -1;
    let bestCost = Number.POSITIVE_INFINITY;
    for (let index = 0; index < 8; index++) {
      const oriented = faceOrientationAtIndex(raw, index);
      let score = 0;
      for (let i = 0; i < 9; i++) {
        if (oriented[i] === canonical[i]) score++;
      }
      const cost = faceOrientationIndexCost(index);
      if (score > bestScore || (score === bestScore && cost < bestCost)) {
        bestScore = score;
        bestCost = cost;
        bestIndex = index;
      }
    }
    result[faceId] = bestIndex;
  }

  return result;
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
