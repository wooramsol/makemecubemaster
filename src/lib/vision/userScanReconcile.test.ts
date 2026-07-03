import { describe, it, expect } from 'vitest';
import type { FaceId, StickerColor } from '../../types';
import {
  reconcileLiveScanFaces,
  inferUncertainCells,
  getStickerImbalance,
  suggestRescanFaces,
  formatColourMismatchError,
} from './cubeColorReconcile';

describe('scan reconcile helpers', () => {
  it('reconcileLiveScanFaces can still infer ? cells for solver prep', () => {
    const faces = new Map<FaceId, StickerColor[]>([
      ['U', Array(9).fill('W') as StickerColor[]],
      ['D', Array(9).fill('Y') as StickerColor[]],
      ['F', Array(9).fill('G') as StickerColor[]],
      ['B', Array(9).fill('B') as StickerColor[]],
      ['R', Array(9).fill('R') as StickerColor[]],
      ['L', ['O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', '?'] as StickerColor[]],
    ]);

    const reconciled = reconcileLiveScanFaces(faces);
    expect(reconciled.get('L')![8]).toBe('O');
    expect(getStickerImbalance(reconciled as Map<FaceId, StickerColor[]>).W).toBe(0);
  });

  it('inferUncertainCells fills a lone missing sticker', () => {
    const faces = new Map<FaceId, StickerColor[]>([
      ['U', Array(9).fill('W') as StickerColor[]],
      ['F', ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', '?'] as StickerColor[]],
      ['R', Array(9).fill('R') as StickerColor[]],
    ]);
    const result = inferUncertainCells(faces);
    expect(result.get('F')![8]).toBe('G');
  });

  it('suggests the yellow face when one white sticker should be blue', () => {
    const faces = new Map<FaceId, StickerColor[]>([
      ['U', Array(9).fill('W') as StickerColor[]],
      ['D', ['Y', 'Y', 'W', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y'] as StickerColor[]],
      ['F', Array(9).fill('G') as StickerColor[]],
      ['B', ['B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'Y'] as StickerColor[]],
      ['R', Array(9).fill('R') as StickerColor[]],
      ['L', Array(9).fill('O') as StickerColor[]],
    ]);

    const imbalance = getStickerImbalance(faces);
    expect(imbalance.W).toBe(1);
    expect(imbalance.B).toBe(-1);

    const suggested = suggestRescanFaces(faces);
    expect(suggested).toEqual(['D']);
    expect(formatColourMismatchError(faces)).toContain('Y face');
    expect(formatColourMismatchError(faces)).toContain('palette');
  });
});
