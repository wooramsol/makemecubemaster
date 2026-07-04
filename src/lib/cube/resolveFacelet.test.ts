import Cube from 'cubejs';
import { describe, expect, it } from 'vitest';
import { rotateFaceClockwise } from './faceOrientation';
import { resolveFaceletForSolve, isSolvableFacelet } from './resolveFacelet';
import { buildFaceletFromMap, faceletToFaceMap } from './state';
import type { FaceId, StickerColor } from '../../types';

function rotateScannedFaces(
  faces: Map<FaceId, StickerColor[]>,
  turns: Partial<Record<FaceId, number>>,
): Map<FaceId, StickerColor[]> {
  const rotated = new Map<FaceId, StickerColor[]>();
  for (const [faceId, colors] of faces) {
    let grid = [...colors];
    const count = turns[faceId] ?? 0;
    for (let i = 0; i < count; i++) {
      grid = rotateFaceClockwise(grid);
    }
    rotated.set(faceId, grid);
  }
  return rotated;
}

describe('resolveFaceletForSolve', () => {
  it('recovers canonical layout from per-face rotated scans', () => {
    const canonical = Cube.random().asString();
    const canonicalMap = faceletToFaceMap(canonical);
    const scanned = rotateScannedFaces(canonicalMap, {
      U: 1,
      R: 2,
      F: 3,
      D: 1,
      L: 2,
      B: 3,
    });
    const record = Object.fromEntries(scanned) as Record<FaceId, StickerColor[]>;
    const captures = [...scanned.values()];

    expect(isSolvableFacelet(buildFaceletFromMap(scanned))).toBe(false);
    expect(resolveFaceletForSolve(record, captures)?.facelet).toBe(canonical);
  });

  it('prefers raw rotated scans over reconciled colour fixes for the solver', () => {
    const canonical = Cube.random().asString();
    const canonicalMap = faceletToFaceMap(canonical);
    const raw = rotateScannedFaces(canonicalMap, {
      U: 1,
      R: 2,
      F: 3,
      D: 1,
      L: 2,
      B: 3,
    });
    const reconciled = new Map(raw);
    const f = reconciled.get('F')!;
    reconciled.set('F', [...f.slice(0, 3), 'R', ...f.slice(4)] as StickerColor[]);

    const captures = [...raw.values()];
    const resolved = resolveFaceletForSolve(
      Object.fromEntries(reconciled) as Record<FaceId, StickerColor[]>,
      captures,
      raw,
    );

    expect(resolved?.facelet).toBe(canonical);
  });
});
