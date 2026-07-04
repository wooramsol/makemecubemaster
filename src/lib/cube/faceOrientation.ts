import type { FaceId, StickerColor } from '../../types';
import { buildFaceletFromMap, faceletToFaceMap } from './state';
import { isFaceletColorBalanced } from './faceletValidate';
import { isFaceletStructurallyValid } from './faceletStructure';

const FACE_ORDER: FaceId[] = ['U', 'R', 'F', 'D', 'L', 'B'];

const FACE_CENTER: Record<FaceId, StickerColor> = {
  U: 'W',
  D: 'Y',
  F: 'G',
  B: 'B',
  R: 'R',
  L: 'O',
};

export interface FindSolvableOptions {
  /** Stop searching after this timestamp (Date.now() + ms). */
  deadlineMs?: number;
  /** 4 = rotations only; 8 = rotations + mirror. */
  maxOrientations?: 4 | 8;
  /**
   * @deprecated Use default scan-match scoring instead.
   * When true, skips the raw capture if another orientation is also solvable.
   */
  preferOriented?: boolean;
}

/** Rotate a 3×3 face 90° clockwise in the camera/guide frame. */
export function rotateFaceClockwise(colors: StickerColor[]): StickerColor[] {
  const rotated: StickerColor[] = new Array(9);
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      rotated[col * 3 + (2 - row)] = colors[row * 3 + col]!;
    }
  }
  return rotated;
}

/** Mirror a 3×3 face left-right (for solver orientation search). */
export function mirrorFaceHorizontally(colors: StickerColor[]): StickerColor[] {
  if (colors.length !== 9) return colors;

  const mirrored: StickerColor[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 2; col >= 0; col--) {
      mirrored.push(colors[row * 3 + col]!);
    }
  }
  return mirrored;
}

export function allFaceRotations(colors: StickerColor[]): StickerColor[][] {
  const rotations = [colors];
  let current = colors;
  for (let i = 0; i < 3; i++) {
    current = rotateFaceClockwise(current);
    rotations.push(current);
  }
  return rotations;
}

/** Four rotations plus horizontal mirror × four rotations (up to 8 orientations). */
export function allFaceOrientations(colors: StickerColor[]): StickerColor[][] {
  const orientations: StickerColor[][] = [];
  const seen = new Set<string>();

  for (const base of [colors, mirrorFaceHorizontally(colors)]) {
    for (const rotated of allFaceRotations(base)) {
      const key = rotated.join('');
      if (seen.has(key)) continue;
      seen.add(key);
      orientations.push(rotated);
    }
  }

  return orientations;
}

/** Fixed slot: 0–3 = rotate k× CW; 4–7 = mirror then rotate k× CW (always 8 entries). */
export function faceOrientationAtIndex(colors: StickerColor[], index: number): StickerColor[] {
  if (colors.length !== 9) return colors;

  let face = index >= 4 ? mirrorFaceHorizontally(colors) : [...colors];
  for (let turn = 0; turn < index % 4; turn++) {
    face = rotateFaceClockwise(face);
  }
  return face;
}

/** Inverse of faceOrientationAtIndex in the D4 layout used by the solver. */
export function inverseFaceOrientationIndex(forwardIndex: number): number {
  if (forwardIndex === 0 || forwardIndex === 2 || forwardIndex >= 4) return forwardIndex;
  return 4 - forwardIndex;
}

function orientationsFor(colors: StickerColor[], maxOrientations: 4 | 8): StickerColor[][] {
  const count = maxOrientations;
  const orientations: StickerColor[][] = [];
  for (let index = 0; index < count; index++) {
    orientations.push(faceOrientationAtIndex(colors, index));
  }
  return orientations;
}

function isPastDeadline(deadline: number | undefined): boolean {
  return deadline !== undefined && Date.now() >= deadline;
}

function faceStickerMatch(a: StickerColor[], b: StickerColor[]): number {
  let matches = 0;
  for (let i = 0; i < 9; i++) {
    if (a[i] === b[i]) matches++;
  }
  return matches;
}

/** How closely a candidate layout matches the raw scan (higher is better). */
export function scanLayoutMatchScore(
  rawFaces: Map<FaceId, StickerColor[]>,
  candidate: Map<FaceId, StickerColor[]>,
): number {
  let score = 0;
  for (const faceId of FACE_ORDER) {
    const raw = rawFaces.get(faceId);
    const candidateFace = candidate.get(faceId);
    if (!raw || !candidateFace) continue;
    score += faceStickerMatch(raw, candidateFace);
  }
  return score;
}

/** @deprecated Per-face re-orient scoring is too loose — kept for tests only. */
export function scanLayoutMatchScoreLoose(
  rawFaces: Map<FaceId, StickerColor[]>,
  candidate: Map<FaceId, StickerColor[]>,
): number {
  let score = 0;
  for (const faceId of FACE_ORDER) {
    const raw = rawFaces.get(faceId);
    const candidateFace = candidate.get(faceId);
    if (!raw || !candidateFace) continue;

    let best = 0;
    for (const oriented of allFaceOrientations(raw)) {
      best = Math.max(best, faceStickerMatch(oriented, candidateFace));
    }
    score += best;
  }
  return score;
}

/** Lower is closer to the raw scan grid (0 = unchanged; 4–7 = mirrored). */
export function faceOrientationIndexCost(index: number): number {
  if (index === 0) return 0;
  return index >= 4 ? index + 12 : index;
}

function orientationIndexCost(indices: number[]): number {
  return indices.reduce((sum, index) => sum + faceOrientationIndexCost(index), 0);
}

/**
 * Each scanned face may be rotated or mirrored. Scan order does not matter —
 * this tries orientations until a physically valid layout is found.
 * Picks the solvable layout that best matches what the user actually scanned.
 */
export function findSolvableFacelet(
  faces: Map<FaceId, StickerColor[]>,
  isSolvableFacelet: (facelet: string) => boolean,
  options: FindSolvableOptions = {},
): string | null {
  const maxOrientations = options.maxOrientations ?? 8;
  const deadline =
    options.deadlineMs !== undefined ? Date.now() + options.deadlineMs : undefined;

  const orientationsByFace = FACE_ORDER.map((faceId) => {
    const colors = faces.get(faceId);
    if (!colors || colors.length !== 9) {
      throw new Error(`Missing face data for ${faceId}`);
    }
    return orientationsFor(colors, maxOrientations);
  });

  const indices = [0, 0, 0, 0, 0, 0];
  let bestFacelet: string | null = null;
  let bestScore = -1;
  let bestCost = Number.POSITIVE_INFINITY;

  for (;;) {
    if (isPastDeadline(deadline)) break;

    const trial = new Map<FaceId, StickerColor[]>();
    for (let i = 0; i < FACE_ORDER.length; i++) {
      trial.set(FACE_ORDER[i]!, orientationsByFace[i]![indices[i]!]!);
    }

    const facelet = buildFaceletFromMap(trial);
    if (
      isFaceletColorBalanced(facelet) &&
      isFaceletStructurallyValid(facelet) &&
      isSolvableFacelet(facelet)
    ) {
      const score = scanLayoutMatchScore(faces, trial);
      const cost = orientationIndexCost(indices);
      if (score > bestScore || (score === bestScore && cost < bestCost)) {
        bestFacelet = facelet;
        bestScore = score;
        bestCost = cost;
      }
    }

    let digit = 0;
    while (digit < FACE_ORDER.length) {
      indices[digit]! += 1;
      if (indices[digit]! < orientationsByFace[digit]!.length) break;
      indices[digit] = 0;
      digit += 1;
    }
    if (digit >= FACE_ORDER.length) break;
  }

  return bestFacelet;
}

function permutations(items: FaceId[]): FaceId[][] {
  const result: FaceId[][] = [];
  const arr = [...items];

  function permute(left: number): void {
    if (left >= arr.length) {
      result.push([...arr]);
      return;
    }
    for (let i = left; i < arr.length; i++) {
      [arr[left], arr[i]] = [arr[i]!, arr[left]!];
      permute(left + 1);
      [arr[left], arr[i]] = [arr[i]!, arr[left]!];
    }
  }

  permute(0);
  return result;
}

function assignmentCost(captures: StickerColor[][], faceOrder: FaceId[]): number {
  let cost = 0;
  for (let i = 0; i < captures.length; i++) {
    const center = captures[i]![4]!;
    if (center !== FACE_CENTER[faceOrder[i]!]) {
      cost += 5;
    }
  }
  return cost;
}

/**
 * Last resort when face IDs were mis-assigned during scan. Limited to avoid
 * multi-minute searches on mobile.
 */
export function findSolvableCubeFromCaptures(
  captures: StickerColor[][],
  isSolvableFacelet: (facelet: string) => boolean,
  deadlineMs = 3000,
): string | null {
  if (captures.length !== 6 || captures.some((c) => c.length !== 9)) {
    return null;
  }

  const deadline = Date.now() + deadlineMs;
  const faceOrders = permutations(FACE_ORDER)
    .sort((a, b) => assignmentCost(captures, a) - assignmentCost(captures, b))
    .slice(0, 24);

  let bestFacelet: string | null = null;
  let bestScore = -1;

  for (const faceOrder of faceOrders) {
    if (Date.now() >= deadline) break;

    const trial = new Map<FaceId, StickerColor[]>();
    for (let i = 0; i < 6; i++) {
      trial.set(faceOrder[i]!, captures[i]!);
    }

    const remaining = deadline - Date.now();
    if (remaining <= 0) break;

    const facelet =
      findSolvableFacelet(trial, isSolvableFacelet, {
        deadlineMs: remaining,
        maxOrientations: 8,
      }) ??
      findSolvableFacelet(trial, isSolvableFacelet, {
        deadlineMs: deadline - Date.now(),
        maxOrientations: 4,
      });

    if (!facelet) continue;

    const score = scanLayoutMatchScoreLoose(trial, faceletToFaceMap(facelet));
    if (score > bestScore) {
      bestFacelet = facelet;
      bestScore = score;
    }
  }

  return bestFacelet;
}
