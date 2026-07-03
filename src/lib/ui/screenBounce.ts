/** Smooth DVD-style bounce inside a container (GPU-friendly translate3d). */
export function runScreenBounce(
  element: HTMLElement,
  container: HTMLElement,
  options: { padding?: number; speed?: number } = {},
): () => void {
  const padding = options.padding ?? 10;
  const speed = options.speed ?? 2.4;
  let rafId = 0;
  let disposed = false;
  let lastMs = 0;

  let x = padding;
  let y = padding;
  let vx = speed * (Math.random() > 0.5 ? 1 : -1);
  let vy = speed * 0.85 * (Math.random() > 0.5 ? 1 : -1);
  let scaleX = 1;
  let scaleY = 1;

  const applyTransform = () => {
    element.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scaleX}, ${scaleY})`;
  };

  const measure = () => {
    const bounds = container.getBoundingClientRect();
    const size = element.getBoundingClientRect();
    return {
      maxX: Math.max(padding, bounds.width - size.width - padding),
      maxY: Math.max(padding, bounds.height - size.height - padding),
    };
  };

  const tick = (now: number) => {
    if (disposed) return;
    const dt = lastMs === 0 ? 1 : Math.min(2.5, (now - lastMs) / (1000 / 60));
    lastMs = now;

    const { maxX, maxY } = measure();

    scaleX += (1 - scaleX) * 0.22;
    scaleY += (1 - scaleY) * 0.22;

    x += vx * dt;
    y += vy * dt;

    if (x <= padding) {
      x = padding;
      vx = Math.abs(vx) * 0.98;
      scaleX = 1.08;
      scaleY = 0.92;
    } else if (x >= maxX) {
      x = maxX;
      vx = -Math.abs(vx) * 0.98;
      scaleX = 1.08;
      scaleY = 0.92;
    }

    if (y <= padding) {
      y = padding;
      vy = Math.abs(vy) * 0.98;
      scaleX = 0.92;
      scaleY = 1.08;
    } else if (y >= maxY) {
      y = maxY;
      vy = -Math.abs(vy) * 0.98;
      scaleX = 0.92;
      scaleY = 1.08;
    }

    applyTransform();
    rafId = requestAnimationFrame(tick);
  };

  element.style.willChange = 'transform';
  applyTransform();
  rafId = requestAnimationFrame(tick);

  const ro = new ResizeObserver(() => {
    const { maxX, maxY } = measure();
    x = Math.min(Math.max(padding, x), maxX);
    y = Math.min(Math.max(padding, y), maxY);
    applyTransform();
  });
  ro.observe(container);
  ro.observe(element);

  return () => {
    disposed = true;
    cancelAnimationFrame(rafId);
    ro.disconnect();
    element.style.willChange = '';
    element.style.transform = '';
  };
}
