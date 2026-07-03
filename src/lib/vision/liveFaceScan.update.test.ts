import { describe, expect, it } from 'vitest';
import type { FaceId, ReadColor } from '../../types';
import { LiveFaceAccumulator, STABLE_DURATION_MS } from './liveFaceScan';

const U_FACE: ReadColor[] = ['W', 'G', 'W', 'B', 'W', 'R', 'W', 'O', 'W'];
const U_FACE_WRONG: ReadColor[] = ['W', 'G', 'W', 'B', 'W', 'R', 'W', 'O', '?'];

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
  it('asks to rotate when an already-scanned face is held during guided scan', () => {
    const acc = new LiveFaceAccumulator();
    seedFaces(acc, [['U', U_FACE]]);

    const snapshot = acc.update(U_FACE, null, 0);

    expect(snapshot.needsNewFace).toBe(true);
    expect(snapshot.currentFace).toBe('U');
  });

  it('replaces a stored face after a steady hold with clearer reads', () => {
    const acc = new LiveFaceAccumulator();
    seedFaces(acc, [['U', U_FACE_WRONG]]);
    acc.setRescanTarget('U');

    const snapshot = holdStable(acc, U_FACE);

    expect(snapshot.faceUpdated).toBe('U');
    expect(acc.getFaces().get('U')).toEqual(U_FACE);
  });

  it('captures R face even when white corners resemble a scanned U face', () => {
    const acc = new LiveFaceAccumulator();
    const uStored: ReadColor[] = ['W', 'W', 'W', 'W', 'W', 'W', 'W', 'W', 'W'];
    seedFaces(acc, [
      ['U', uStored],
      ['F', ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G']],
    ]);

    const rView: ReadColor[] = ['W', 'R', 'W', 'R', 'R', 'R', 'W', 'R', 'W'];
    const snapshot = holdStable(acc, rView);

    expect(snapshot.holdingScannedFace).toBe(false);
    expect(snapshot.newlyCaptured).toBe('R');
    expect(acc.getFaces().has('R')).toBe(true);
  });

  it('rejects out-of-order capture during guided scan', () => {
    const acc = new LiveFaceAccumulator();
    seedFaces(acc, [['U', U_FACE]]);

    const fView: ReadColor[] = ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G'];
    const blocked = holdStable(acc, fView);

    expect(blocked.newlyCaptured).toBeNull();
    expect(acc.getFaces().has('F')).toBe(false);

    const rView: ReadColor[] = ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'];
    const snapshot = holdStable(acc, rView);

    expect(snapshot.newlyCaptured).toBe('R');
    expect(acc.getFaces().has('R')).toBe(true);
  });

  it('waits for the next face center color before stabilizing capture', () => {
    const acc = new LiveFaceAccumulator();
    seedFaces(acc, [['U', U_FACE]]);

    const transitional: ReadColor[] = ['Y', 'Y', 'Y', 'Y', 'G', 'Y', 'Y', 'Y', 'Y'];
    const tooEarly = holdStable(acc, transitional);

    expect(tooEarly.newlyCaptured).toBeNull();
    expect(tooEarly.stableProgress).toBe(0);
    expect(acc.getFaces().has('R')).toBe(false);

    const rView: ReadColor[] = ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R'];
    const snapshot = holdStable(acc, rView);

    expect(snapshot.newlyCaptured).toBe('R');
  });
});
