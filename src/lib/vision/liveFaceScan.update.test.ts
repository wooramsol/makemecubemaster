import { describe, expect, it } from 'vitest';
import type { FaceId, ReadColor } from '../../types';
import { LiveFaceAccumulator, STABLE_DURATION_MS } from './liveFaceScan';

const U_FACE: ReadColor[] = ['W', 'G', 'W', 'B', 'W', 'R', 'W', 'O', 'W'];
const U_FACE_WRONG: ReadColor[] = ['W', 'G', 'W', 'B', 'W', 'R', 'W', 'O', '?'];

/** L face — orange center, periphery deferred */
const L_FACE: ReadColor[] = ['?', '?', '?', '?', 'O', '?', '?', '?', '?'];
const L_CENTER_RGB: [number, number, number] = [235, 140, 75];

function seedFaces(acc: LiveFaceAccumulator, entries: [FaceId, ReadColor[]][]): void {
  const internal = acc as unknown as { faces: Map<FaceId, ReadColor[]> };
  for (const [id, colors] of entries) {
    internal.faces.set(id, [...colors]);
  }
}

function holdStable(
  acc: LiveFaceAccumulator,
  colors: ReadColor[],
  medians: [number, number, number][] | null = null,
  startMs = 1_000,
): ReturnType<LiveFaceAccumulator['update']> {
  let snapshot = acc.update(colors, medians, startMs);
  for (let elapsed = 100; elapsed <= STABLE_DURATION_MS + 200; elapsed += 100) {
    snapshot = acc.update(colors, medians, startMs + elapsed);
    if (snapshot.newlyCaptured || snapshot.faceUpdated) break;
  }
  return snapshot;
}

describe('hold to update scanned face', () => {
  it('keeps stabilizing an already-scanned face instead of asking to rotate', () => {
    const acc = new LiveFaceAccumulator();
    seedFaces(acc, [['U', U_FACE]]);

    const snapshot = acc.update(U_FACE, null, 0);

    expect(snapshot.needsNewFace).toBe(false);
    expect(snapshot.holdingScannedFace).toBe(true);
    expect(snapshot.currentFace).toBe('U');
  });

  it('replaces a stored face after a steady hold with clearer reads', () => {
    const acc = new LiveFaceAccumulator();
    seedFaces(acc, [['U', U_FACE_WRONG]]);

    const snapshot = holdStable(acc, U_FACE);

    expect(snapshot.faceUpdated).toBe('U');
    expect(acc.getFaces().get('U')).toEqual(U_FACE);
  });

  it('captures L face from orange center before R is scanned', () => {
    const acc = new LiveFaceAccumulator();
    seedFaces(acc, [
      ['U', ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W']],
      ['F', ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G']],
      ['B', ['B', 'B', 'B', 'B', 'B', 'B', 'B', 'B', 'B']],
      ['D', ['Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y', 'Y']],
    ]);

    const medians = Array.from({ length: 9 }, () => L_CENTER_RGB) as [number, number, number][];
    const snapshot = holdStable(acc, L_FACE, medians);

    expect(snapshot.newlyCaptured).toBe('L');
    expect(snapshot.needsDeferredWarmFace).toBe(false);
    expect(acc.getFaces().has('L')).toBe(true);
  });
});
