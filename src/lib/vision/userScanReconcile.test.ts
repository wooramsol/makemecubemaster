import { describe, it, expect } from 'vitest';
import type { FaceId, StickerColor } from '../../types';
import {
  reconcileLiveScanFaces,
  inferUncertainCells,
  getStickerImbalance,
} from './cubeColorReconcile';
import { applyFaceAwareReads } from './colorClassifier';

describe('scan auto-correction removed', () => {
  it('applyFaceAwareReads returns colors unchanged', () => {
    const colors = ['Y', 'Y', 'Y', 'Y', 'B', 'Y', 'Y', 'Y', 'Y'] as const;
    expect(applyFaceAwareReads([...colors], 'B')).toEqual([...colors]);
  });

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
});
