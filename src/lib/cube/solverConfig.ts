/** God's number in half-turn metric (U2 counts as one move). */
export const GODS_NUMBER_HTM = 20;

/**
 * cubejs Kociemba search depth. The library default is 22, which often yields
 * 20–22-move solutions. 21 avoids 22-step guides while staying fast enough for
 * the solve worker timeout (optimal ≤20 is not guaranteed by this heuristic).
 */
export const KOCIEMBA_SOLVE_MAX_DEPTH = 21;
