// Pure geometry for the personal-photo cropper: a square frame, an image
// that always covers it (cover-fit), pan offsets, pinch/button zoom around
// the frame centre, and the final square crop in source-image pixels.
// Kept free of React Native so the maths is unit-testable off-device.

export type CropRect = { originX: number; originY: number; width: number; height: number };
export type Offset = { x: number; y: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 3;

/** The scale at which the image exactly covers the square frame. */
export function coverScale(imgW: number, imgH: number, frame: number): number {
  return Math.max(frame / imgW, frame / imgH);
}

export function clampZoom(zoom: number): number {
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
}

/** Clamp pan offsets (≤ 0) so the scaled image always covers the frame. */
export function clampOffsets(imgW: number, imgH: number, frame: number, scale: number, x: number, y: number): Offset {
  const minX = Math.min(0, frame - imgW * scale);
  const minY = Math.min(0, frame - imgH * scale);
  return {
    x: Math.max(minX, Math.min(0, x)),
    y: Math.max(minY, Math.min(0, y)),
  };
}

/** Starting offsets: centred horizontally, biased toward the top
 *  vertically — faces live in the upper part of a portrait photo. */
export function initialOffsets(imgW: number, imgH: number, frame: number): Offset {
  const scale = coverScale(imgW, imgH, frame);
  const x = (frame - imgW * scale) / 2;
  const y = (frame - imgH * scale) * 0.25;
  return clampOffsets(imgW, imgH, frame, scale, x, y);
}

/** Change zoom while keeping the source point under the frame centre fixed. */
export function zoomAroundCenter(
  imgW: number,
  imgH: number,
  frame: number,
  zoom: number,
  offset: Offset,
  newZoom: number,
): Offset {
  const z = clampZoom(newZoom);
  const s0 = coverScale(imgW, imgH, frame) * zoom;
  const s1 = coverScale(imgW, imgH, frame) * z;
  const cx = (frame / 2 - offset.x) / s0;
  const cy = (frame / 2 - offset.y) / s0;
  return clampOffsets(imgW, imgH, frame, s1, frame / 2 - cx * s1, frame / 2 - cy * s1);
}

/** The square region of the source image currently inside the frame,
 *  clamped to whole pixels inside the image — safe for the manipulator. */
export function cropRect(imgW: number, imgH: number, frame: number, scale: number, x: number, y: number): CropRect {
  let side = Math.round(frame / scale);
  side = Math.min(side, imgW, imgH);
  const originX = Math.max(0, Math.min(Math.round(-x / scale), imgW - side));
  const originY = Math.max(0, Math.min(Math.round(-y / scale), imgH - side));
  return { originX, originY, width: side, height: side };
}
