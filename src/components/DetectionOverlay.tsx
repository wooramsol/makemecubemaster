import { useMemo } from 'react';
import type { DetectionFeedback, FaceId, ReadColor } from '../types';
import { FACE_COLOR_NAME } from '../lib/cube/colors';
import { getNextScanFace, getScanStepHint } from '../lib/cube/scanNet';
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
  targetFace: FaceId | null,
): string {
  if (feedback.status === 'stabilizing' || feedback.status === 'weak-read') {
    return `Scanning... ${feedback.stableProgress.toFixed(1)}/${feedback.stableTarget}s`;
  }
  if (feedback.status === 'searching') {
    return targetFace
      ? `Align ${FACE_COLOR_NAME[targetFace]} in frame`
      : 'Align face in frame';
  }
  if (feedback.status === 'rotate') {
    return targetFace
      ? `Show ${FACE_COLOR_NAME[targetFace]} · ${getScanStepHint(targetFace)}`
      : 'Show the next face in order';
  }
  if (feedback.status === 'captured') {
    return lastCapturedFace ? `Saved · ${lastCapturedFace}` : 'Saved';
  }
  return 'Hold steady';
}

function scanTargetHint(
  targetFace: FaceId | null,
  rescanTargetFace: FaceId | null,
): string | null {
  if (!targetFace) return null;
  const label = FACE_COLOR_NAME[targetFace];
  if (rescanTargetFace) return `Re-scanning ${label}`;
  return `Scan ${label} · ${getScanStepHint(targetFace)}`;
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
  const scannedIds = Object.keys(scannedFaces).filter(
    (id) => scannedFaces[id as FaceId],
  ) as FaceId[];
  const targetFace = rescanTargetFace ?? getNextScanFace(scannedIds);
  const targetHint = scanTargetHint(targetFace, rescanTargetFace);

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
              {rescanTargetFace && targetFace ? (
                <>
                  Re-scanning <strong>{FACE_COLOR_NAME[targetFace]}</strong>
                </>
              ) : targetFace ? (
                <>
                  Scan <strong>{FACE_COLOR_NAME[targetFace]}</strong> ·{' '}
                  {getScanStepHint(targetFace)}
                </>
              ) : null}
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
            {statusLabel(feedback, lastCapturedFace, targetFace)}
          </span>
        </div>
      </div>
    </div>
  );
}
