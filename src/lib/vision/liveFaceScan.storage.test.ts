import { describe, expect, it } from 'vitest';
import type { FaceId, ReadColor } from '../../types';
import { facesForDisplay, fallbackUncertainFromHistory } from './liveFaceScan';

describe('scan storage vs display', () => {
  it('does not re-apply face guards when rendering the scanned bar', () => {
    const stored = new Map<FaceId, ReadColor[]>([
      ['U', ['W', 'Y', 'W', 'Y', 'W', 'W', 'Y', 'W', 'Y']],
      ['F', ['W', 'W', 'W', 'W', 'G', 'G', 'G', 'G', 'G']],
    ]);

    const displayed = facesForDisplay(stored);
    expect(displayed.get('U')!.filter((c) => c === 'Y').length).toBe(4);
    expect(displayed.get('F')!.filter((c) => c === 'W').length).toBe(4);
    expect(displayed.get('F')![4]).toBe('G');
  });

  it('fills uncertain cells from the latest stable frame', () => {
    const voted: ReadColor[] = ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', '?'];
    const history: ReadColor[][] = [
      ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'W', 'G'],
      ['G', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'G'],
    ];

    const filled = fallbackUncertainFromHistory(voted, history);
    expect(filled[8]).toBe('G');
  });

  it('infers remaining uncertain cells once all six faces are stored', () => {
    const stored = new Map<FaceId, ReadColor[]>([
      ['U', Array(9).fill('W') as ReadColor[]],
      ['D', Array(9).fill('Y') as ReadColor[]],
      ['F', Array(9).fill('G') as ReadColor[]],
      ['B', Array(9).fill('B') as ReadColor[]],
      ['R', Array(9).fill('R') as ReadColor[]],
      ['L', ['O', 'O', 'O', 'O', 'O', 'O', 'O', 'O', '?'] as ReadColor[]],
    ]);

    const displayed = facesForDisplay(stored);
    expect(displayed.get('L')![8]).toBe('O');
  });
});
