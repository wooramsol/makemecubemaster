import Cube from 'cubejs';
import {
  findSolvableCubeFromCaptures,
  findSolvableFacelet,
} from './faceOrientation';
import { isFaceletStructurallyValid } from './faceletStructure';
import { isFaceletColorBalanced } from './faceletValidate';
import { isCubePhysicallySolvable } from './solvability';
import type { FaceId, StickerColor } from '../../types';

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

/**
 * Align per-face scan grids to a solvable Singmaster facelet.
 * Tries per-face rotations only, then capture reassignment as a fallback.
 */
export function resolveFaceletForSolve(
  scannedFaces: Record<FaceId, StickerColor[]> | Map<FaceId, StickerColor[]>,
  captures: StickerColor[][],
  rawFaces?: Record<FaceId, StickerColor[]> | Map<FaceId, StickerColor[]>,
  budgetMs = RESOLVE_BUDGET_MS,
): ResolvedFacelet | null {
  const deadline = Date.now() + budgetMs;
  const faces = facesFromRecord(scannedFaces);
  const raw = rawFaces ? facesFromRecord(rawFaces) : faces;

  const resolved = findSolvableFacelet(faces, isSolvableFacelet, {
    deadlineMs: remainingMs(deadline),
    rawFaces: raw,
  });
  if (resolved) return resolved;

  const fallback = findSolvableCubeFromCaptures(
    captures,
    isSolvableFacelet,
    Math.min(3_000, remainingMs(deadline)),
  );
  return fallback;
}
