import type { AppPhase, FaceId } from '../types';
import { FACE_CENTER_LABEL } from './ScannedFacesBar';

interface LiveScanOverlayProps {
  phase: AppPhase;
  knownFaces: FaceId[];
  progress: number;
  rescanTargetFace?: FaceId | null;
  onResetColors?: () => void;
}

export function LiveScanOverlay({
  phase,
  knownFaces,
  progress,
  rescanTargetFace = null,
  onResetColors,
}: LiveScanOverlayProps) {
  if (phase !== 'liveScan') return null;

  const rescanLabel = rescanTargetFace ? FACE_CENTER_LABEL[rescanTargetFace] : null;

  return (
    <div className="calibration-overlay live-scan-overlay">
      <div className="calibration-bar">
        <div className="calibration-fill" style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="calibration-sub">{knownFaces.length} / 6</p>
      {rescanLabel ? (
        <p className="calibration-hint">
          Re-scanning <strong>{rescanLabel}</strong>
        </p>
      ) : (
        <p className="calibration-hint">Scan each face</p>
      )}
      {onResetColors && (
        <button type="button" className="color-reset-button color-reset-button--compact" onClick={onResetColors}>
          Reset color calibration
        </button>
      )}
    </div>
  );
}
