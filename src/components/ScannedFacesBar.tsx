import type { FaceId, ReadColor } from '../types';
import { getNextScanFace, SCAN_NET_SLOTS } from '../lib/cube/scanNet';
import { FaceGridMini } from './FaceGridMini';

export const FACE_CENTER_LABEL: Record<FaceId, string> = {
  U: 'W',
  D: 'Y',
  F: 'G',
  B: 'B',
  R: 'R',
  L: 'O',
};

interface ScannedFacesBarProps {
  visible: boolean;
  scannedFaces: Partial<Record<FaceId, ReadColor[]>>;
  onRescanFace?: (faceId: FaceId) => void;
  rescanTargetFace?: FaceId | null;
  interactive?: boolean;
}

export function ScannedFacesBar({
  visible,
  scannedFaces,
  onRescanFace,
  rescanTargetFace = null,
  interactive = false,
}: ScannedFacesBarProps) {
  if (!visible) return null;

  const scannedIds = Object.keys(scannedFaces).filter(
    (id) => scannedFaces[id as FaceId],
  ) as FaceId[];
  const scannedCount = scannedIds.length;
  const nextScanFace = rescanTargetFace ?? getNextScanFace(scannedIds);

  return (
    <div
      className={`scanned-faces-bar${interactive ? ' scanned-faces-bar--interactive' : ''}`}
      aria-live="polite"
    >
      <p className="scanned-faces-bar-title">Net scan {scannedCount}/6</p>
      {interactive && scannedCount > 0 && (
        <p className="scanned-faces-bar-hint">Tap a face in the net to re-scan</p>
      )}
      <div className="scanned-faces-net-grid" aria-label="Cube net scan progress">
        {SCAN_NET_SLOTS.map(({ faceId, gridColumn, gridRow }) => (
          <div
            key={faceId}
            className="scanned-faces-net-slot"
            style={{ gridColumn, gridRow }}
          >
            <FaceGridMini
              faceId={faceId}
              colors={scannedFaces[faceId] ?? null}
              label={FACE_CENTER_LABEL[faceId]}
              empty={!scannedFaces[faceId]}
              onClick={onRescanFace}
              selected={rescanTargetFace === faceId}
              highlightNext={interactive && nextScanFace === faceId}
              clickable={interactive}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
