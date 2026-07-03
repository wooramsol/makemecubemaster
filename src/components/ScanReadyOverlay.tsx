import { useMemo } from 'react';
import type { DetectionFeedback } from '../types';
import { useConfirmKey } from '../hooks/useConfirmKey';
import { getGuideOverlayRect, getPanelInsideGuideStyle } from '../lib/vision/guideOverlay';
import { KeyboardHint } from './KeyboardHint';

interface ScanReadyOverlayProps {
  visible: boolean;
  feedback: DetectionFeedback;
  savedColors?: boolean;
  frameWidth: number;
  frameHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  onStart: () => void;
}

export function ScanReadyOverlay({
  visible,
  feedback,
  savedColors = false,
  frameWidth,
  frameHeight,
  viewportWidth,
  viewportHeight,
  onStart,
}: ScanReadyOverlayProps) {
  const cubeDetected =
    feedback.status === 'detected' && feedback.cellColors.length === 9;

  useConfirmKey(onStart, visible);

  const panelStyle = useMemo(() => {
    const guideRect = getGuideOverlayRect(
      frameWidth,
      frameHeight,
      viewportWidth,
      viewportHeight,
    );
    if (!guideRect) return undefined;
    return getPanelInsideGuideStyle(guideRect);
  }, [frameWidth, frameHeight, viewportWidth, viewportHeight]);

  if (!visible) return null;

  return (
    <div className="scan-ready-overlay" aria-live="polite">
      <div className="scan-ready-in-guide" style={panelStyle}>
        {savedColors && (
          <p className="scan-ready-sub">Using saved color calibration</p>
        )}
        {!cubeDetected && (
          <p className="scan-ready-hint">Hold any face of the cube inside the frame</p>
        )}
        <button type="button" className="capture-button" onClick={onStart}>
          Start scan
        </button>
        <KeyboardHint action="start scanning" />
      </div>
    </div>
  );
}
