import { describe, expect, it } from 'vitest';
import { CALIBRATION_ORDER } from './colors';
import { getNextScanFace, getScanStepHint } from './scanNet';

describe('scanNet', () => {
  it('uses W R Y O G B scan order', () => {
    expect(CALIBRATION_ORDER).toEqual(['U', 'R', 'D', 'L', 'F', 'B']);
  });

  it('returns the next face in W R Y O G B order', () => {
    expect(getNextScanFace([])).toBe('U');
    expect(getNextScanFace(['U'])).toBe('R');
    expect(getNextScanFace(['U', 'R', 'D'])).toBe('L');
    expect(getNextScanFace(['U', 'R', 'D', 'L', 'F', 'B'])).toBeNull();
  });

  it('formats step hints', () => {
    expect(getScanStepHint('U')).toBe('1 of 6');
    expect(getScanStepHint('B')).toBe('6 of 6');
  });
});
