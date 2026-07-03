import type { AppPhase, FaceId } from '../types';
import { FACE_COLOR_NAME } from '../lib/cube/colors';
import { getNextScanFace, getScanStepHint } from '../lib/cube/scanNet';

interface LiveScanOverlayProps {
  phase: AppPhase;
  knownFaces: FaceId[];
  progress: number;
  rescanTargetFace?: FaceId | null;
}

export function LiveScanOverlay({
  phase,
  knownFaces,
  progress,
  rescanTargetFace = null,
}: LiveScanOverlayProps) {
  if (phase !== 'liveScan') return null;

  const targetFace = rescanTargetFace ?? getNextScanFace(knownFaces);
  const targetLabel = targetFace ? FACE_COLOR_NAME[targetFace] : null;

  return (
    <div className="calibration-overlay live-scan-overlay">
      <div className="calibration-bar">
        <div className="calibration-fill" style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="calibration-sub">{knownFaces.length} / 6</p>
      {targetLabel && targetFace ? (
        <p className="calibration-hint">
          {rescanTargetFace ? (
            <>
              Re-scanning <strong>{targetLabel}</strong>
            </>
          ) : (
            <>
              Scan <strong>{targetLabel}</strong> · {getScanStepHint(targetFace)}
            </>
          )}
        </p>
      ) : (
        <p className="calibration-hint">All faces scanned</p>
      )}
    </div>
  );
}
