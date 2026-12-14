import { useEffect, useRef } from "react";
import { PX } from "./pixel";

// A pixel canvas that fills its parent. `build(w, h)` runs when the size or `buildKey`
// changes; `frame(ctx, scene, t, w, h)` draws, every frame while visible and animated,
// or once otherwise. `frame` may change every render: it is read through a ref.
export default function Scene({ build, frame, buildKey, animate = true }) {
  const canvasRef = useRef(null);
  const buildRef = useRef(build);
  const frameRef = useRef(frame);
  const paintRef = useRef(null);
  buildRef.current = build;
  frameRef.current = frame;

  useEffect(() => {
    const canvas = canvasRef.current;
    const parent = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let scene = null, w = 0, h = 0, raf = 0, last = 0, timer = 0;

    const paint = () => {
      if (scene) frameRef.current(ctx, scene, performance.now() / 1000, w, h);
    };
    paintRef.current = paint;

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return;
      last = now;
      paint();
    };

    const resize = () => {
      const nw = Math.ceil(parent.clientWidth / PX), nh = Math.ceil(parent.clientHeight / PX);
      if (scene && nw === w && nh === h) return;
      w = nw; h = nh;
      canvas.width = w; canvas.height = h;
      ctx.imageSmoothingEnabled = false;
      scene = buildRef.current(w, h);
      paint();
    };
    resize();

    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(resize, 150); });
    ro.observe(parent);
    const io = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(raf);
      if (entry.isIntersecting && animate && !reduced) raf = requestAnimationFrame(loop);
      else paint();
    });
    io.observe(canvas);

    return () => {
      ro.disconnect(); io.disconnect(); cancelAnimationFrame(raf); clearTimeout(timer);
      paintRef.current = null;
    };
  }, [buildKey, animate]);

  // When the world changes while the loop is idle (reduced motion, off screen), repaint once.
  useEffect(() => { paintRef.current?.(); });

  return <canvas ref={canvasRef} className="scene" aria-hidden="true" />;
}
