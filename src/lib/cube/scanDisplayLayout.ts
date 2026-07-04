import type { FaceId, StickerColor } from '../../types';
import { rawEdgeAgreementScore } from './faceAdjacency';
import {
  faceOrientationAtIndex,
  faceOrientationIndexCost,
  inverseFaceOrientationIndex,
  orientedLayoutMatchScore,
} from './faceOrientation';
import { buildFaceletFromMap, faceletToFaceMap, FACELET_ORDER } from './state';

/** Apply one of four scan-orientation variants (90° rotations only). */
export function orientFaceByIndex(colors: StickerColor[], index: number): StickerColor[] {
  return faceOrientationAtIndex(colors, index);
}

/** Inverse index so orient(orient(raw, fwd), inv) restores raw. */
export function inverseOrientationIndex(forwardIndex: number): number {
  return inverseFaceOrientationIndex(forwardIndex);
}

/**
 * Jointly infer per-face rotation indices that map raw scans to the solver facelet.
 * Considers all six faces together (edge agreement + sticker match), not per-face.
 */
export function inferScanOrientationIndices(
  scannedFaces: Map<FaceId, StickerColor[]>,
  solverFacelet: string,
): Record<FaceId, number> {
  const canonical = faceletToFaceMap(solverFacelet);
  const indices = [0, 0, 0, 0, 0, 0];
  let bestEdge = -1;
  let bestScore = -1;
  let bestCost = Number.POSITIVE_INFINITY;
  const best = {} as Record<FaceId, number>;

  for (;;) {
    const edgeScore = rawEdgeAgreementScore(scannedFaces, indices);
    const score = orientedLayoutMatchScore(scannedFaces, canonical, indices);
    const cost = indices.reduce((sum, index) => sum + faceOrientationIndexCost(index), 0);
    const better =
      edgeScore > bestEdge ||
      (edgeScore === bestEdge &&
        (score > bestScore || (score === bestScore && cost < bestCost)));

    if (better) {
      bestEdge = edgeScore;
      bestScore = score;
      bestCost = cost;
      for (let i = 0; i < FACELET_ORDER.length; i++) {
        best[FACELET_ORDER[i]!] = indices[i]!;
      }
    }

    let digit = 0;
    while (digit < FACELET_ORDER.length) {
      indices[digit]! += 1;
      if (indices[digit]! < 4) break;
      indices[digit] = 0;
      digit += 1;
    }
    if (digit >= FACELET_ORDER.length) break;
  }

  return best;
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
