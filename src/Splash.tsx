import { useEffect, useRef } from 'react';

const PALETTE = ['#ffd76a', '#ffb52e', '#ffe9a8', '#ff3b5c', '#ff1f4b', '#ff6b81', '#e6112f'];

type H = { x: number; y: number; s: number; vy: number; sway: number; ph: number; c: string; a: number };

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s / 4);
  ctx.bezierCurveTo(x, y, x - s / 2, y, x - s / 2, y + s / 4);
  ctx.bezierCurveTo(x - s / 2, y + s / 2, x, y + s * 0.72, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.72, x + s / 2, y + s / 2, x + s / 2, y + s / 4);
  ctx.bezierCurveTo(x + s / 2, y, x, y, x, y + s / 4);
  ctx.closePath();
}

export default function Splash({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const born = useRef(performance.now());

  useEffect(() => {
    const canvas = ref.current; const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0; let h = 0;
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
    };
    resize();
    window.addEventListener('resize', resize);
    const hearts: H[] = [];
    const spawn = (anywhere: boolean): H => ({
      x: Math.random() * w, y: anywhere ? Math.random() * h : h + 40,
      s: 12 + Math.random() * 34, vy: 0.35 + Math.random() * 1.3,
      sway: 10 + Math.random() * 26, ph: Math.random() * 6.28,
      c: PALETTE[Math.floor(Math.random() * PALETTE.length)], a: 0.55 + Math.random() * 0.45,
    });
    for (let i = 0; i < 70; i++) hearts.push(spawn(true));
    let frame = 0;
    const tick = (time: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const bg = ctx.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, Math.max(w, h) * 0.75);
      bg.addColorStop(0, '#4a0b24'); bg.addColorStop(0.5, '#1d0615'); bg.addColorStop(1, '#070209');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // هاله‌ی طلایی وسط
      const pulse = 1 + Math.sin(time * 0.0025) * 0.06;
      const halo = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.min(w, h) * 0.7 * pulse);
      halo.addColorStop(0, 'rgba(255,200,90,.38)'); halo.addColorStop(0.5, 'rgba(255,60,100,.16)'); halo.addColorStop(1, 'rgba(255,60,100,0)');
      ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
      // قلب بزرگ ضربان‌دار پشت متن
      const beat = 1 + Math.pow(Math.max(0, Math.sin(time * 0.004)), 6) * 0.1;
      const big = Math.min(w, h) * 0.72 * beat;
      ctx.save();
      ctx.globalAlpha = 0.2; ctx.shadowColor = '#ff2d55'; ctx.shadowBlur = 60; ctx.fillStyle = '#ff2d55';
      heart(ctx, w / 2, h * 0.45 - big * 0.42, big); ctx.fill();
      ctx.restore();
      for (let i = 0; i < hearts.length; i++) {
        const p = hearts[i];
        p.y -= p.vy;
        const x = p.x + Math.sin(time * 0.0012 + p.ph) * p.sway;
        const tw = 0.75 + Math.sin(time * 0.004 + p.ph * 3) * 0.25;
        ctx.save();
        ctx.globalAlpha = p.a * tw;
        ctx.shadowColor = p.c; ctx.shadowBlur = 18;
        ctx.fillStyle = p.c;
        heart(ctx, x, p.y, p.s); ctx.fill();
        ctx.shadowBlur = 0; ctx.globalAlpha = p.a * 0.5;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(x - p.s * 0.22, p.y + p.s * 0.22, p.s * 0.09, p.s * 0.06, -0.6, 0, 6.28); ctx.fill();
        ctx.restore();
        if (p.y < -60) hearts[i] = spawn(false);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const key = (e: KeyboardEvent) => { if (e.code === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); window.removeEventListener('keydown', key); };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 select-none overflow-hidden" dir="rtl" style={{ animation: 'splash-in 1.4s ease both', WebkitTapHighlightColor: 'transparent' }}
      onPointerDown={() => { if (performance.now() - born.current > 2500) onClose(); }}>
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <p className="gold-text text-[clamp(1.9rem,8vw,3.4rem)] font-black leading-[1.6]" style={{ animation: 'splash-rise 1.6s .5s ease both' }}>تقدیم به همسر نازنینم</p>
        <p className="gold-text mt-1 text-[clamp(3rem,15vw,6rem)] font-black leading-[1.3]" style={{ animation: 'splash-rise 1.8s .9s ease both' }}>فایزه</p>
      </div>
    </div>
  );
}
