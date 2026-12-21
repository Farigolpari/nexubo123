import { useEffect, useRef } from 'react';
import { drawNori, newNori, stepNori, type NoriMood } from './game/nori';

/** نورین توی صفحه‌های معمولی (منو، داستان، پایان بازی). همون ستارهٔ ژله‌ایِ داخل بازیه */
export function Nori({ size = 96, mood = 'happy', className = '' }: { size?: number; mood?: NoriMood | 'sad'; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef<NoriMood>('happy');
  moodRef.current = mood === 'sad' ? 'sleepy' : mood;

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const S = size * 2.9, dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = S * dpr; canvas.height = S * dpr;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1;
    const n = newNori(S / 2, S / 2);
    let raf = 0, last = 0;
    const loop = (ts: number) => {
      const dt = last ? (ts - last) / 1000 : 1 / 60; last = ts;
      const t = ts / 1000;
      stepNori(n, dt, { tx: S / 2 + Math.cos(t * 0.8) * size * 0.04 * calm, ty: S / 2 + Math.sin(t * 1.2) * size * 0.07 * calm, k: 26, c: 5.5 });
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, S, S);
      const m = moodRef.current;
      drawNori(ctx, n, size * 0.34, m, m === 'sleepy' ? 0.55 : 0.9);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [size]);

  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <canvas ref={ref} style={{ position: 'absolute', left: '50%', top: '50%', width: size * 2.9, height: size * 2.9, transform: 'translate(-50%,-50%)', pointerEvents: 'none' }} />
    </div>
  );
}
