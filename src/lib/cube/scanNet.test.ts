import { describe, expect, it } from 'vitest';
import { getNextScanFace, SCAN_NET_SLOTS } from './scanNet';

describe('scanNet', () => {
  it('defines six slots in a T-shaped net', () => {
    expect(SCAN_NET_SLOTS).toHaveLength(6);
    expect(SCAN_NET_SLOTS.map((slot) => slot.faceId)).toEqual(['U', 'L', 'F', 'R', 'B', 'D']);
  });

  it('returns the next face in calibration order', () => {
    expect(getNextScanFace([])).toBe('U');
    expect(getNextScanFace(['U'])).toBe('F');
    expect(getNextScanFace(['U', 'F', 'R'])).toBe('B');
    expect(getNextScanFace(['U', 'F', 'R', 'B', 'L', 'D'])).toBeNull();
  });
});
