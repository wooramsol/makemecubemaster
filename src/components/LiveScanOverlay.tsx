import type { AppPhase, FaceId } from '../types';
import { getNetScanHint } from '../lib/cube/scanNet';
import { getNextScanFace } from '../lib/cube/scanNet';
import { FACE_CENTER_LABEL } from './ScannedFacesBar';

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
  const targetLabel = targetFace ? FACE_CENTER_LABEL[targetFace] : null;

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
              Scan <strong>{targetLabel}</strong> · {getNetScanHint(targetFace)}
            </>
          )}
        </p>
      ) : (
        <p className="calibration-hint">All faces scanned</p>
      )}
    </div>
  );
}
