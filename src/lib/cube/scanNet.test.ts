import { describe, expect, it } from 'vitest';
import { getNextScanFace, SCAN_NET_SLOTS } from './scanNet';

describe('scanNet', () => {
  it('defines six slots in a T-shaped net', () => {
    expect(SCAN_NET_SLOTS).toHaveLength(6);
    expect(SCAN_NET_SLOTS.map((slot) => slot.faceId)).toEqual(['U', 'R', 'D', 'L', 'F', 'B']);
  });

  it('returns the next face in W R Y O G B order', () => {
    expect(getNextScanFace([])).toBe('U');
    expect(getNextScanFace(['U'])).toBe('R');
    expect(getNextScanFace(['U', 'R', 'D'])).toBe('L');
    expect(getNextScanFace(['U', 'R', 'D', 'L', 'F', 'B'])).toBeNull();
  });
});
