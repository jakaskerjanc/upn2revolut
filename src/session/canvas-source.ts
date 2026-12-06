import { attemptSize, rgbaToLuminance, type QrSource } from '../core/qr-search';

/**
 * Wrap a decoded image or rendered PDF page as a QrSource. Each attempt draws
 * just its region into a small scratch canvas, letting the browser do the
 * downscaling, so a 48 MP photo never needs a canvas larger than one attempt
 * (iOS Safari refuses canvases over ~16.7 MP).
 */
export function canvasSource(
  image: CanvasImageSource,
  width: number,
  height: number,
): QrSource {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('2D canvas unavailable');

  return {
    width,
    height,
    render(attempt) {
      const { region } = attempt;
      const out = attemptSize(attempt);
      canvas.width = out.width;
      canvas.height = out.height;
      // Transparent pixels would read as black; bills are printed on white.
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, out.width, out.height);
      context.imageSmoothingQuality = 'high';
      context.drawImage(
        image,
        region.x,
        region.y,
        region.width,
        region.height,
        0,
        0,
        out.width,
        out.height,
      );
      const { data } = context.getImageData(0, 0, out.width, out.height);
      return rgbaToLuminance(data, out.width, out.height);
    },
  };
}
