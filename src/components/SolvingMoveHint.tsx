import { useMemo } from 'react';
import type { Move } from '../types';
import { getMoveGuidanceView } from '../lib/cube/moveGuidanceView';
import { getSelfieHoldPose } from '../lib/cube/selfieHoldPose';
import { getCenterRightPanelStyle } from '../lib/vision/guideOverlay';
import { useConfirmKey } from '../hooks/useConfirmKey';
import { KeyboardHint } from './KeyboardHint';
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
  const guidance = useMemo(() => getMoveGuidanceView(move), [move]);
  const holdPose = useMemo(() => getSelfieHoldPose(move), [move]);

  const panelStyle = useMemo(() => {
    if (!viewportWidth || !viewportHeight) return undefined;
    return getCenterRightPanelStyle(viewportWidth, viewportHeight);
  }, [viewportWidth, viewportHeight]);

  useConfirmKey(onNext ?? (() => undefined), visible && Boolean(onNext));

  const wrong = Boolean(wrongMove);

  if (!visible) return null;

  let statusText = holdPose.holdLine;
  if (wrong) {
    statusText = `Wrong turn — need ${move}`;
  }

  return (
    <div className="solving-move-hint" style={panelStyle} aria-live="polite">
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
          <span className="solving-move-hint-move">
            {move} {guidance.symbol}
          </span>
        </div>

        <div className="solving-move-hint-stage">
          <SolvingCubeGuide
            facelet={facelet}
            moves={moves}
            currentIndex={currentIndex}
            wrongMove={wrongMove}
          />
        </div>

        <p className="solving-move-hint-status">{statusText}</p>
        {onNext && <KeyboardHint action="go to the next move" />}
      </div>
    </div>
  );
}
