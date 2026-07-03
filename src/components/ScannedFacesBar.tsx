import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { FaceId, ReadColor } from '../types';
import { CALIBRATION_ORDER, FACE_COLOR_NAME, getFaceCenterColor } from '../lib/cube/colors';
import { getGuideOverlayRect, getLiveScanPanelStyle } from '../lib/vision/guideOverlay';
import { getNextScanFace } from '../lib/cube/scanNet';
import { FaceGridMini } from './FaceGridMini';

/** @deprecated Use FACE_COLOR_NAME from colors.ts */
export const FACE_CENTER_LABEL: Record<FaceId, string> = FACE_COLOR_NAME;

interface ScannedFacesBarProps {
  visible: boolean;
  scannedFaces: Partial<Record<FaceId, ReadColor[]>>;
  onRescanFace?: (faceId: FaceId) => void;
  rescanTargetFace?: FaceId | null;
  interactive?: boolean;
  frameWidth?: number;
  frameHeight?: number;
  viewportWidth?: number;
}

export function getScannedBarLayoutStyle(
  frameWidth: number,
  frameHeight: number,
  viewportWidth: number,
): CSSProperties | undefined {
  const guideRect = getGuideOverlayRect(frameWidth, frameHeight, viewportWidth, 0);
  if (!guideRect || !viewportWidth) return undefined;
  const dock = getLiveScanPanelStyle(guideRect, viewportWidth, 0);
  return {
    left: dock.left,
    width: dock.width,
    maxWidth: dock.maxWidth,
    transform: 'none',
  };
}

export function ScannedFacesBar({
  visible,
  scannedFaces,
  onRescanFace,
  rescanTargetFace = null,
  interactive = false,
  frameWidth = 0,
  frameHeight = 0,
  viewportWidth = 0,
}: ScannedFacesBarProps) {
  const barStyle = useMemo(
    () =>
      frameWidth && viewportWidth
        ? getScannedBarLayoutStyle(frameWidth, frameHeight, viewportWidth)
        : undefined,
    [frameWidth, frameHeight, viewportWidth],
  );

  if (!visible) return null;

  const scannedIds = Object.keys(scannedFaces).filter(
    (id) => scannedFaces[id as FaceId],
  ) as FaceId[];
  const scannedCount = scannedIds.length;
  const nextScanFace = rescanTargetFace ?? getNextScanFace(scannedIds);

  return (
    <div
      className={`scanned-faces-bar${interactive ? ' scanned-faces-bar--interactive' : ''}`}
      style={barStyle}
      aria-live="polite"
    >
      <p className="scanned-faces-bar-title">Scan {scannedCount}/6</p>
      <div className="scanned-faces-bar-grid" aria-label="Scan progress">
        {CALIBRATION_ORDER.map((faceId) => (
          <FaceGridMini
            key={faceId}
            faceId={faceId}
            colors={scannedFaces[faceId] ?? null}
            centerColor={scannedFaces[faceId] ? undefined : getFaceCenterColor(faceId)}
            label={FACE_COLOR_NAME[faceId]}
            empty={!scannedFaces[faceId]}
            onClick={onRescanFace}
            selected={rescanTargetFace === faceId}
            highlightNext={interactive && nextScanFace === faceId}
            clickable={interactive}
          />
        ))}
      </div>
    </div>
  );
}
