import { useEffect, useRef } from 'react';
import { solvedFacelet } from '../lib/cube/faceletColors';
import { SolveCubeRenderer } from '../lib/three/solveCubeRenderer';
import { runConfetti } from '../lib/ui/confetti';
import { runScreenBounce } from '../lib/ui/screenBounce';

interface SolvedCelebrationProps {
  visible: boolean;
  facelet: string | null;
  onScanAgain?: () => void;
}

export function SolvedCelebration({ visible, facelet, onScanAgain }: SolvedCelebrationProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const cubeCanvasRef = useRef<HTMLCanvasElement>(null);
  const cubeWrapRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<SolveCubeRenderer | null>(null);

  useEffect(() => {
    if (!visible) return;
    const canvas = confettiRef.current;
    if (!canvas) return undefined;
    return runConfetti(canvas);
  }, [visible]);

  useEffect(() => {
    const canvas = cubeCanvasRef.current;
    const wrap = cubeWrapRef.current;
    if (!visible || !canvas || !wrap) return undefined;

    const renderer = new SolveCubeRenderer(canvas, { antialias: true });
    rendererRef.current = renderer;
    renderer.setFacelet(facelet && facelet.length === 54 ? facelet : solvedFacelet());
    renderer.startCelebrationAnim();

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      renderer.refreshCelebrationQuality();
      renderer.resize(rect.width, rect.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    return () => {
      ro.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [visible, facelet]);

  useEffect(() => {
    const overlay = overlayRef.current;
    const wrap = cubeWrapRef.current;
    if (!visible || !overlay || !wrap) return undefined;

    let cleanupBounce: (() => void) | undefined;
    const bounceTimer = window.setTimeout(() => {
      cleanupBounce = runScreenBounce(wrap, overlay, { padding: 12, speed: 2.6 });
    }, 700);

    return () => {
      clearTimeout(bounceTimer);
      cleanupBounce?.();
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div ref={overlayRef} className="solved-celebration" aria-live="polite">
      <canvas ref={confettiRef} className="solved-celebration-confetti" aria-hidden />
      <p className="solved-celebration-title">You made it!</p>
      <div ref={cubeWrapRef} className="solved-celebration-cube">
        <canvas ref={cubeCanvasRef} className="solved-celebration-cube-canvas" />
      </div>
      {onScanAgain && (
        <button
          type="button"
          className="error-button secondary solved-celebration-again"
          onClick={onScanAgain}
        >
          Scan again
        </button>
      )}
    </div>
  );
}
