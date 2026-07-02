import type { DetectionFeedback } from '../types';
import { useConfirmKey } from '../hooks/useConfirmKey';

interface ScanReadyOverlayProps {
  visible: boolean;
  feedback: DetectionFeedback;
  savedColors?: boolean;
  onStart: () => void;
  onResetColors?: () => void;
}

export function ScanReadyOverlay({
  visible,
  feedback,
  savedColors = false,
  onStart,
  onResetColors,
}: ScanReadyOverlayProps) {
  const cubeDetected =
    feedback.status === 'detected' && feedback.cellColors.length === 9;

  useConfirmKey(onStart, visible);

  if (!visible) return null;

  return (
    <div className="scan-ready-overlay" aria-live="polite">
      <div className="scan-ready-panel">
        {savedColors && (
          <p className="scan-ready-sub">Using saved color calibration</p>
        )}
        <p className="scan-ready-hint">
          {cubeDetected
            ? 'Cube detected — press Start to scan all 6 faces'
            : 'Hold any face of the cube inside the frame'}
        </p>
        <button type="button" className="capture-button" onClick={onStart}>
          Start scan
        </button>
        {onResetColors && (
          <button type="button" className="scan-ready-reset" onClick={onResetColors}>
            Reset color calibration
          </button>
        )}
      </div>
    </div>
  );
}
