import type { FaceId, StickerColor } from '../../types';
import { allFaceOrientations } from './faceOrientation';
import { buildFaceletFromMap, faceletToFaceMap, FACELET_ORDER } from './state';

const ORIENTATION_PROBE: StickerColor[] = ['W', 'Y', 'R', 'O', 'G', 'B', 'W', 'Y', 'R'];
const INVERSE_CACHE = new Map<number, number>();

/** Apply one of up to eight scan-orientation variants (rotations + mirror). */
export function orientFaceByIndex(colors: StickerColor[], index: number): StickerColor[] {
  return allFaceOrientations(colors)[index] ?? colors;
}

/** Inverse index so orient(orient(raw, fwd), inv) restores raw. */
export function inverseOrientationIndex(forwardIndex: number): number {
  const cached = INVERSE_CACHE.get(forwardIndex);
  if (cached !== undefined) return cached;

  const oriented = orientFaceByIndex(ORIENTATION_PROBE, forwardIndex);
  for (let candidate = 0; candidate < 8; candidate++) {
    const back = orientFaceByIndex(oriented, candidate);
    if (back.every((color, i) => color === ORIENTATION_PROBE[i])) {
      INVERSE_CACHE.set(forwardIndex, candidate);
      return candidate;
    }
  }

  INVERSE_CACHE.set(forwardIndex, 0);
  return 0;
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
    allFaceOrientations(raw).forEach((oriented, index) => {
      let score = 0;
      for (let i = 0; i < 9; i++) {
        if (oriented[i] === canonical[i]) score++;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    });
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
    display.set(faceId, orientFaceByIndex([...face], inverse));
  }

  return buildFaceletFromMap(display);
}
