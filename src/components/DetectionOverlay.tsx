import { useMemo } from 'react';
import type { DetectionFeedback, FaceId, ReadColor } from '../types';
import { getGuideOverlayRect, getPanelBesideGuideStyle } from '../lib/vision/guideOverlay';
import { FaceColorGrid } from './FaceColorGrid';

interface DetectionOverlayProps {
  feedback: DetectionFeedback;
  visible: boolean;
  scannedFaces: Partial<Record<FaceId, ReadColor[]>>;
  lastCapturedFace: FaceId | null;
  currentVisibleFace: FaceId | null;
  frameWidth: number;
  frameHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}

function statusLabel(feedback: DetectionFeedback): string {
  if (feedback.status === 'stabilizing' || feedback.status === 'weak-read') {
    return `Scanning... ${feedback.stableProgress.toFixed(1)}/${feedback.stableTarget}s`;
  }
  if (feedback.status === 'searching') {
    return 'Align face in frame';
  }
  if (feedback.status === 'rotate') {
    return 'Show a different face';
  }
  if (feedback.status === 'captured') {
    return 'Saved';
  }
  return 'Hold steady';
}

export function DetectionOverlay({
  feedback,
  visible,
  lastCapturedFace,
  frameWidth,
  frameHeight,
  viewportWidth,
  viewportHeight,
}: DetectionOverlayProps) {
  const panelStyle = useMemo(() => {
    const guideRect = getGuideOverlayRect(
      frameWidth,
      frameHeight,
      viewportWidth,
      viewportHeight,
    );
    if (!guideRect || !viewportWidth) return undefined;
    return getPanelBesideGuideStyle(guideRect, viewportWidth, viewportHeight, 200);
  }, [frameWidth, frameHeight, viewportWidth, viewportHeight]);

  if (!visible) return null;

  const previewColors =
    feedback.cellColors.length === 9 ? feedback.cellColors : null;

  return (
    <div className="detection-overlay" aria-live="polite">
      <div className="scan-ui-panel scan-ui-panel--live" style={panelStyle}>
        {previewColors && (
          <div className="scan-live-preview">
            <FaceColorGrid
              colors={previewColors}
              variant="overlay"
              orientation="mirror"
            />
          </div>
        )}

        <div className={`detection-status ${feedback.status}`}>
          <span className="status-text">{statusLabel(feedback)}</span>
          {feedback.status === 'captured' && lastCapturedFace && (
            <span className="status-progress">{lastCapturedFace}</span>
          )}
        </div>
      </div>
    </div>
  );
}
