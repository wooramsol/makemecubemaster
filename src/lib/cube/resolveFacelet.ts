import Cube from 'cubejs';
import { findSolvableCubeFromCaptures } from './faceOrientation';
import { isFaceletStructurallyValid } from './faceletStructure';
import { isFaceletColorBalanced } from './faceletValidate';
import { isCubePhysicallySolvable } from './solvability';
import {
  applyRotationIndices,
  enumerateScanOrientations,
  inferOrientationIndicesFromScans,
} from './scanOrientationSearch';
import type { FaceId, StickerColor } from '../../types';
import { buildFaceletFromMap } from './state';

const RESOLVE_BUDGET_MS = 12_000;

export interface ResolvedFacelet {
  facelet: string;
  rotationIndices: Record<FaceId, number>;
}

export function isSolvableFacelet(facelet: string): boolean {
  if (!isFaceletColorBalanced(facelet) || !isFaceletStructurallyValid(facelet)) {
    return false;
  }

  try {
    const cube = Cube.fromString(facelet);
    return isCubePhysicallySolvable(cube as never);
  } catch {
    return false;
  }
}

function facesFromRecord(
  record: Record<FaceId, StickerColor[]> | Map<FaceId, StickerColor[]>,
): Map<FaceId, StickerColor[]> {
  if (record instanceof Map) return record;
  return new Map(Object.entries(record) as [FaceId, StickerColor[]][]);
}

function remainingMs(deadline: number): number {
  return Math.max(0, deadline - Date.now());
}

function isStructurallyValidFacelet(facelet: string): boolean {
  return isFaceletColorBalanced(facelet) && isFaceletStructurallyValid(facelet);
}

/**
 * Align per-face scan grids to a solvable Singmaster facelet.
 * Exhaustively searches 4⁶ rotations on raw scans, then builds the solver
 * facelet from the same raw grids (not colour-reconciled copies).
 */
export function resolveFaceletForSolve(
  scannedFaces: Record<FaceId, StickerColor[]> | Map<FaceId, StickerColor[]>,
  captures: StickerColor[][],
  rawFaces?: Record<FaceId, StickerColor[]> | Map<FaceId, StickerColor[]>,
  budgetMs = RESOLVE_BUDGET_MS,
): ResolvedFacelet | null {
  const deadline = Date.now() + budgetMs;
  const reconciled = facesFromRecord(scannedFaces);
  const raw = rawFaces ? facesFromRecord(rawFaces) : reconciled;

  const tryApply = (rotationIndices: Record<FaceId, number>): ResolvedFacelet | null => {
    const fromRaw = buildFaceletFromMap(applyRotationIndices(raw, rotationIndices));
    if (isSolvableFacelet(fromRaw)) {
      return { facelet: fromRaw, rotationIndices };
    }
    if (raw !== reconciled) {
      const fromReconciled = buildFaceletFromMap(
        applyRotationIndices(reconciled, rotationIndices),
      );
      if (isSolvableFacelet(fromReconciled)) {
        return { facelet: fromReconciled, rotationIndices };
      }
    }
    return null;
  };

  const structural = enumerateScanOrientations(raw, isStructurallyValidFacelet, {
    deadlineMs: remainingMs(deadline),
    requirePerfectAdjacency: true,
  });
  if (structural) {
    const solved = tryApply(structural.rotationIndices);
    if (solved) return solved;
  }

  const rawSolvable = enumerateScanOrientations(raw, isSolvableFacelet, {
    deadlineMs: remainingMs(deadline),
    requirePerfectAdjacency: true,
  });
  if (rawSolvable) {
    const solved = tryApply(rawSolvable.rotationIndices);
    if (solved) return solved;
  }

  const relaxed = enumerateScanOrientations(raw, isSolvableFacelet, {
    deadlineMs: remainingMs(deadline),
    requirePerfectAdjacency: false,
  });
  if (relaxed) {
    const solved = tryApply(relaxed.rotationIndices);
    if (solved) return solved;
  }

  const fallback = findSolvableCubeFromCaptures(
    captures,
    isSolvableFacelet,
    Math.min(3_000, remainingMs(deadline)),
  );
  if (!fallback) return null;
  if (raw.size === 6) {
    return {
      facelet: fallback.facelet,
      rotationIndices: inferOrientationIndicesFromScans(raw, fallback.facelet),
    };
  }
  return fallback;
}
