import { useMemo } from 'react';
import type { DetectionFeedback, FaceId, ReadColor } from '../types';
import { FACE_COLOR_NAME } from '../lib/cube/colors';
import { getGuideOverlayRect, getLiveScanPanelStyle } from '../lib/vision/guideOverlay';
import { FaceColorGrid } from './FaceColorGrid';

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
  activeFace: FaceId | null,
): string {
  if (feedback.status === 'stabilizing' || feedback.status === 'weak-read') {
    return `Scanning... ${feedback.stableProgress.toFixed(1)}/${feedback.stableTarget}s`;
  }
  if (feedback.status === 'searching') {
    return activeFace
      ? `Align ${FACE_COLOR_NAME[activeFace]} center in frame`
      : 'Align any cube face in frame';
  }
  if (feedback.status === 'rotate') {
    if (activeFace) {
      return `Show ${FACE_COLOR_NAME[activeFace]} center`;
    }
    return 'Show another face';
  }
  if (feedback.status === 'captured') {
    return lastCapturedFace ? `Saved · ${FACE_COLOR_NAME[lastCapturedFace]}` : 'Saved';
  }
  return 'Hold steady';
}

function scanTargetHint(
  activeFace: FaceId | null,
  rescanTargetFace: FaceId | null,
): string | null {
  if (rescanTargetFace && activeFace) {
    return `Re-scanning ${FACE_COLOR_NAME[activeFace]}`;
  }
  if (activeFace) {
    return `Scanning ${FACE_COLOR_NAME[activeFace]}`;
  }
  return null;
}

export function DetectionOverlay({
  feedback,
  visible,
  scannedFaces,
  lastCapturedFace,
  currentVisibleFace,
  knownFaceCount,
  liveScanProgress,
  rescanTargetFace = null,
  frameWidth,
  frameHeight,
  viewportWidth,
  viewportHeight,
}: DetectionOverlayProps) {
  const detectedUnscanned =
    currentVisibleFace && !scannedFaces[currentVisibleFace] ? currentVisibleFace : null;
  const activeFace = rescanTargetFace ?? detectedUnscanned;
  const targetHint = scanTargetHint(activeFace, rescanTargetFace);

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
        className="scan-ui-panel scan-ui-panel--live scan-ui-panel--dock"
        style={panelStyle}
      >
        <div className="live-scan-dock-meta">
          {targetHint && (
            <p className="live-scan-dock-target">
              {rescanTargetFace && activeFace ? (
                <>
                  Re-scanning <strong>{FACE_COLOR_NAME[activeFace]}</strong>
                </>
              ) : (
                <>
                  Scanning <strong>{FACE_COLOR_NAME[activeFace!]}</strong>
                </>
              )}
            </p>
          )}
          <p className="live-scan-dock-count">{knownFaceCount} / 6</p>
          <div className="calibration-bar live-scan-dock-bar">
            <div className="calibration-fill" style={{ width: `${liveScanProgress * 100}%` }} />
          </div>
        </div>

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
            {statusLabel(feedback, lastCapturedFace, activeFace)}
          </span>
        </div>
      </div>
    </div>
  );
}
