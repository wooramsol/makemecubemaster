import { useMemo, type CSSProperties } from 'react';
import type { Move } from '../types';
import { getMoveAngleLabel } from '../lib/cube/moveRotationDisplay';
import { getSolvingMoveHintPanelStyle, isCompactViewport } from '../lib/vision/guideOverlay';
import { useConfirmKey } from '../hooks/useConfirmKey';
import { SolvingCubeGuide } from './SolvingCubeGuide';

interface SolvingMoveHintProps {
  visible: boolean;
  move: Move;
  facelet: string;
  moves: Move[];
  currentIndex: number;
  wrongMove: Move | null;
  currentStep: number;
  totalSteps: number;
  viewportWidth: number;
  viewportHeight: number;
  onNext?: () => void;
  onPrev?: () => void;
  canGoPrev?: boolean;
}

export function SolvingMoveHint({
  visible,
  move,
  facelet,
  moves,
  currentIndex,
  wrongMove,
  currentStep,
  totalSteps,
  viewportWidth,
  viewportHeight,
  onNext,
  onPrev,
  canGoPrev = false,
}: SolvingMoveHintProps) {
  const angleLabel = useMemo(() => getMoveAngleLabel(move), [move]);

  const compact = isCompactViewport(viewportWidth);

  const panelStyle = useMemo(() => {
    if (!viewportWidth || !viewportHeight) return undefined;
    const base = getSolvingMoveHintPanelStyle(viewportWidth, viewportHeight);
    if (!compact) return base;
    return {
      ...base,
      '--solving-cube-height': `${Math.round(viewportHeight * 0.26)}px`,
    } as CSSProperties;
  }, [viewportWidth, viewportHeight, compact]);

  useConfirmKey(onNext ?? (() => undefined), visible && Boolean(onNext));

  const wrong = Boolean(wrongMove);

  if (!visible) return null;

  return (
    <div
      className={`solving-move-hint${compact ? ' solving-move-hint--compact' : ''}`}
      style={panelStyle}
      aria-live="polite"
    >
      <div className={`solving-move-hint-card${wrong ? ' solving-move-hint-card--wrong' : ''}`}>
        <div className="solving-move-hint-header">
          <div className="solving-move-hint-header-row">
            <div className="solving-move-hint-step-badge" aria-label={`Step ${currentStep} of ${totalSteps}`}>
              <span className="solving-move-hint-step-current">{currentStep}</span>
              <span className="solving-move-hint-step-sep">/</span>
              <span className="solving-move-hint-step-total">{totalSteps}</span>
            </div>
            {(onPrev || onNext) && (
              <div className="solving-move-hint-nav">
                {onPrev && (
                  <button
                    type="button"
                    className="solving-move-hint-prev"
                    onClick={onPrev}
                    disabled={!canGoPrev}
                  >
                    Prev
                  </button>
                )}
                {onNext && (
                  <button type="button" className="solving-move-hint-next" onClick={onNext}>
                    Next
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="solving-move-hint-stage">
          <p className="solving-move-hint-move" aria-label={`${move} ${angleLabel}`}>
            {move} {angleLabel}
          </p>
          <SolvingCubeGuide
            facelet={facelet}
            moves={moves}
            currentIndex={currentIndex}
            wrongMove={wrongMove}
            compact={compact}
          />
        </div>

        {wrong && (
          <p className="solving-move-hint-status">Wrong turn — need {move}</p>
        )}
      </div>
    </div>
  );
}
