import { describe, it, expect } from 'vitest';
import type { FaceId, StickerColor, ReadColor } from '../../types';
import {
  reconcileLiveScanFaces,
  detectSuspiciousScanFaces,
  recoverSuspiciousFaces,
  getStickerImbalance,
} from './cubeColorReconcile';
import { applyFaceAwareReads } from './colorClassifier';

describe('warm light misread recovery', () => {
  const warmLightScan = new Map<FaceId, StickerColor[]>([
    ['U', ['O', 'W', 'O', 'G', 'W', 'G', 'G', 'B', 'G']],
    ['F', ['W', 'G', 'R', 'W', 'G', 'R', 'W', 'W', 'W']],
    ['R', ['B', 'Y', 'B', 'R', 'R', 'R', 'R', 'W', 'R']],
    ['B', ['Y', 'Y', 'Y', 'Y', 'B', 'Y', 'Y', 'Y', 'Y']],
    ['L', ['B', 'G', 'R', 'W', 'O', 'O', 'B', 'O', 'B']],
    ['D', ['R', 'Y', 'R', 'B', 'G', 'B', 'B', 'Y', 'B']],
  ]);

  it('applyFaceAwareReads caps yellow on blue face', () => {
    const colors = warmLightScan.get('B')!;
    const adjusted = applyFaceAwareReads(colors, 'B');
    const yellows = adjusted.filter((c) => c === 'Y').length;
    expect(yellows).toBeLessThanOrEqual(3);
  });

  it('keeps four yellow corner stickers on the white face', () => {
    const colors: ReadColor[] = ['W', 'Y', 'W', 'Y', 'W', 'W', 'Y', 'W', 'Y'];
    const adjusted = applyFaceAwareReads(colors, 'U');
    expect(adjusted[8]).toBe('Y');
    expect(adjusted.filter((c) => c === 'Y').length).toBe(4);
  });

  it('keeps four white corner stickers on the yellow face', () => {
    const colors: ReadColor[] = ['Y', 'W', 'Y', 'W', 'Y', 'Y', 'W', 'Y', 'W'];
    const adjusted = applyFaceAwareReads(colors, 'D');
    expect(adjusted[8]).toBe('W');
    expect(adjusted.filter((c) => c === 'W').length).toBe(4);
  });

  it('still caps a fifth opposite-color read on white/yellow faces', () => {
    const tooManyYellow: ReadColor[] = ['Y', 'Y', 'Y', 'Y', 'W', 'Y', 'Y', 'Y', 'Y'];
    const cappedYellow = applyFaceAwareReads(tooManyYellow, 'U');
    expect(cappedYellow.filter((c) => c === 'Y').length).toBeLessThanOrEqual(4);

    const tooManyWhite: ReadColor[] = ['W', 'W', 'W', 'W', 'Y', 'W', 'W', 'W', 'W'];
    const cappedWhite = applyFaceAwareReads(tooManyWhite, 'D');
    expect(cappedWhite.filter((c) => c === 'W').length).toBeLessThanOrEqual(4);
  });

  it('clears suspicious face patterns after recovery pass', () => {
    let reconciled = reconcileLiveScanFaces(warmLightScan);
    let solveMap = new Map<FaceId, StickerColor[]>();
    for (const [id, colors] of reconciled) {
      solveMap.set(id, colors as StickerColor[]);
    }

    const issues = detectSuspiciousScanFaces(solveMap);
    expect(issues.length).toBeGreaterThan(0);

    reconciled = reconcileLiveScanFaces(recoverSuspiciousFaces(reconciled, issues));
    solveMap = new Map<FaceId, StickerColor[]>();
    for (const [id, colors] of reconciled) {
      solveMap.set(id, colors as StickerColor[]);
    }

    expect(detectSuspiciousScanFaces(solveMap).length).toBe(0);
    expect(getStickerImbalance(solveMap).W).toBeLessThanOrEqual(2);
  });
});
