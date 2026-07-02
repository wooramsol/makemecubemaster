import { useEffect, useMemo } from 'react';
import type { Move } from '../types';
import { getMoveGuidanceView } from '../lib/cube/moveGuidanceView';
import { getSelfieHoldPose } from '../lib/cube/selfieHoldPose';
import { getCenterRightPanelStyle } from '../lib/vision/guideOverlay';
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
}: SolvingMoveHintProps) {
  const guidance = useMemo(() => getMoveGuidanceView(move), [move]);
  const holdPose = useMemo(() => getSelfieHoldPose(move), [move]);

  const panelStyle = useMemo(() => {
    if (!viewportWidth || !viewportHeight) return undefined;
    return getCenterRightPanelStyle(viewportWidth, viewportHeight);
  }, [viewportWidth, viewportHeight]);

  useEffect(() => {
    if (!visible || !onNext) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      onNext();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [visible, onNext]);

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
          <span className="solving-move-hint-step">
            {currentStep}/{totalSteps}
          </span>
          <span className="solving-move-hint-move">
            {move} {guidance.symbol}
          </span>
          {onNext && (
            <button type="button" className="solving-move-hint-next" onClick={onNext}>
              Next
            </button>
          )}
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
      </div>
    </div>
  );
}
