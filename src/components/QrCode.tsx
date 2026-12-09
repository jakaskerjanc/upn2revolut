import QRCode from 'qrcode';
import { useEffect, useRef } from 'react';
import { cn } from '../lib/cn';

interface QrCodeProps {
  value: string;
  /** Rendered edge length in CSS pixels. */
  size: number;
  label: string;
  className?: string;
  /**
   * A letter drawn over the middle of the code, so it can't be mistaken for
   * another QR on the same screen. Switches to error correction level H,
   * which still decodes with the mark covering the middle 28% of the code.
   */
  mark?: string;
}

/**
 * The white card and the wide quiet-zone margin both serve the same
 * correctness requirement: a scanner needs the QR's quiet zone intact, so
 * the background stays white in dark theme and the margin isn't trimmed.
 */
function QrCode({ value, size, label, className, mark }: QrCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    // Render to a detached canvas rather than painting canvasRef directly:
    // that way, if `value` changes again before this resolves, the stale
    // result never touches the visible canvas even if resolution order
    // ever stops matching call order.
    void QRCode.toCanvas(value, {
      errorCorrectionLevel: mark ? 'H' : 'M',
      margin: 4,
      width: size,
      color: { dark: '#000000', light: '#ffffff' },
    }).then((rendered) => {
      if (cancelled) return;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      canvas.getContext('2d')?.drawImage(rendered, 0, 0);
    });

    return () => {
      cancelled = true;
    };
  }, [value, size, mark]);

  return (
    <div className={cn('rounded-card border border-card-line bg-white p-4', className)}>
      <div className="relative">
        <canvas ref={canvasRef} role="img" aria-label={label} className="block h-auto w-full" />
        {mark && (
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 w-[28%] -translate-x-1/2 -translate-y-1/2"
          >
            <rect width="24" height="24" rx="4" fill="#ffffff" />
            <text
              x="12"
              y="12.5"
              textAnchor="middle"
              dominantBaseline="central"
              fill="#000000"
              fontFamily="'Aeonik Pro', sans-serif"
              fontWeight="500"
              fontSize="20"
            >
              {mark}
            </text>
          </svg>
        )}
      </div>
    </div>
  );
}

export { QrCode };
