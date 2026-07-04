import Cube from 'cubejs';
import { describe, expect, it } from 'vitest';
import { mirrorFaceHorizontally, rotateFaceClockwise } from './faceOrientation';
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
    expect(resolveFaceletForSolve(record, captures)).toBe(canonical);
  });

  it('prefers rotation-only alignment before mirror variants', () => {
    const canonical = Cube.random().asString();
    const canonicalMap = faceletToFaceMap(canonical);
    const scanned = new Map(canonicalMap);
    scanned.set('F', mirrorFaceHorizontally([...canonicalMap.get('F')!]));
    const record = Object.fromEntries(scanned) as Record<FaceId, StickerColor[]>;
    const captures = [...scanned.values()];

    const resolved = resolveFaceletForSolve(record, captures);
    expect(resolved).toBeTruthy();
    expect(resolved).not.toBe(buildFaceletFromMap(scanned));
  });
});
