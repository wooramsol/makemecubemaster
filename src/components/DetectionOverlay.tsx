import { useMemo } from 'react';
import type { DetectionFeedback, FaceId, ReadColor } from '../types';
import { getNetScanHint, getNextScanFace } from '../lib/cube/scanNet';
import { getGuideOverlayRect, getLiveScanPanelStyle, isCompactViewport } from '../lib/vision/guideOverlay';
import { FaceColorGrid } from './FaceColorGrid';
import { FACE_CENTER_LABEL } from './ScannedFacesBar';

interface DetectionOverlayProps {
  feedback: DetectionFeedback;
  visible: boolean;
  scannedFaces: Partial<Record<FaceId, ReadColor[]>>;
  lastCapturedFace: FaceId | null;
  currentVisibleFace: FaceId | null;
  knownFaceCount: number;
  liveScanProgress: number;
  rescanTargetFace?: FaceId | null;
  frameWidth: number;
  frameHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}

function statusLabel(
  feedback: DetectionFeedback,
  lastCapturedFace: FaceId | null,
  targetFace: FaceId | null,
): string {
  if (feedback.status === 'stabilizing' || feedback.status === 'weak-read') {
    return `Scanning... ${feedback.stableProgress.toFixed(1)}/${feedback.stableTarget}s`;
  }
  if (feedback.status === 'searching') {
    return targetFace
      ? `Align ${FACE_CENTER_LABEL[targetFace]} in frame`
      : 'Align face in frame';
  }
  if (feedback.status === 'rotate') {
    return targetFace
      ? `Show ${FACE_CENTER_LABEL[targetFace]} · ${getNetScanHint(targetFace)}`
      : 'Show the next face in the net';
  }
  if (feedback.status === 'captured') {
    return lastCapturedFace ? `Saved · ${lastCapturedFace}` : 'Saved';
  }
  return 'Hold steady';
}

export function DetectionOverlay({
  feedback,
  visible,
  scannedFaces,
  lastCapturedFace,
  knownFaceCount,
  liveScanProgress,
  rescanTargetFace = null,
  frameWidth,
  frameHeight,
  viewportWidth,
  viewportHeight,
}: DetectionOverlayProps) {
  const compact = isCompactViewport(viewportWidth);
  const scannedIds = Object.keys(scannedFaces).filter(
    (id) => scannedFaces[id as FaceId],
  ) as FaceId[];
  const targetFace = rescanTargetFace ?? getNextScanFace(scannedIds);

  const panelStyle = useMemo(() => {
    const guideRect = getGuideOverlayRect(
      frameWidth,
      frameHeight,
      viewportWidth,
      viewportHeight,
    );
    if (!guideRect || !viewportWidth) return undefined;
    return getLiveScanPanelStyle(guideRect, viewportWidth, viewportHeight);
  }, [frameWidth, frameHeight, viewportWidth, viewportHeight]);

  if (!visible) return null;

  const previewColors =
    feedback.cellColors.length === 9 ? feedback.cellColors : null;

  return (
    <div className="detection-overlay" aria-live="polite">
      <div
        className={`scan-ui-panel scan-ui-panel--live${compact ? ' scan-ui-panel--dock' : ''}`}
        style={panelStyle}
      >
        {compact && (
          <div className="live-scan-dock-meta">
            <p className="live-scan-dock-count">{knownFaceCount} / 6</p>
            <div className="calibration-bar live-scan-dock-bar">
              <div className="calibration-fill" style={{ width: `${liveScanProgress * 100}%` }} />
            </div>
          </div>
        )}

        <div className="scan-live-preview">
          {previewColors ? (
            <FaceColorGrid
              colors={previewColors}
              variant="overlay"
              orientation="mirror"
            />
          ) : (
            <div className="scan-live-preview-empty" aria-hidden="true" />
          )}
        </div>

        <div className={`detection-status ${feedback.status}`}>
          <span className="status-text">
            {statusLabel(feedback, lastCapturedFace, targetFace)}
          </span>
        </div>
      </div>
    </div>
  );
}
