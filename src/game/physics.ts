// فیزیک برج: نوسان فنر-دمپر (باد، تعادل، کج شدن گوشی) + ژله‌ای شدن بلوک‌ها
import { TILT_GAIN, W, clamp, clamp01, smooth } from './config';
import type { Block, Game, Sway } from './types';

export const newSway = (seed: number): Sway => ({ th: 0, om: 0, bend: 0, bendV: 0, t: 0, seed });

/** مرکز جرم برج نسبت به وسط (پیکسل). بلوک‌های بالاتر وزن بیشتری دارن، چون اهرم بلندتریه */
export function imbalance(blocks: readonly Pick<Block, 'x' | 'width'>[]): number {
  let num = 0, den = 0;
  const n = blocks.length;
  for (let i = 0; i < n; i++) {
    const w = blocks[i].width * (0.35 + i / Math.max(1, n));
    num += w * (blocks[i].x + blocks[i].width / 2 - W / 2);
    den += w;
  }
  return den ? num / den : 0;
}

/**
 * باد مرحله‌ای و قابل‌خواندن:
 * ابتدا آرام است، سپس طی چند ثانیه شدت می‌گیرد، کمی در اوج می‌ماند و آرام فروکش می‌کند.
 * جهت هر چرخه عوض می‌شود تا بازیکن فرصت تشخیص جهت و کج‌کردن گوشی برخلاف باد را داشته باشد.
 * در ارتفاع بیشتر، اوج باد قوی‌تر می‌شود و اگر بازیکن واکنش ندهد می‌تواند برج را بیندازد.
 */
export function windAt(t: number, floors: number, seed: number): number {
  const period = 13.5;
  const shifted = t + (seed / (Math.PI * 2)) * 1.7;
  const cycle = Math.floor(shifted / period);
  const phase = ((shifted % period) + period) % period / period;

  // مکث کوتاه، افزایش تدریجی، اوج قابل‌توجه، سپس کاهش نرم
  let envelope = 0;
  if (phase >= 0.10 && phase < 0.48) {
    envelope = smooth((phase - 0.10) / 0.38);
  } else if (phase >= 0.48 && phase < 0.70) {
    envelope = 1;
  } else if (phase >= 0.70 && phase < 0.94) {
    envelope = 1 - smooth((phase - 0.70) / 0.24);
  }

  // باد از طبقات ابتدایی قابل‌حس است، اما با بلندترشدن برج خطرناک‌تر می‌شود.
  const height = smooth(clamp01((floors - 2) / 24));
  const amplitude = 0.75 + 2.15 * height;
  const direction = cycle % 2 === 0 ? 1 : -1;
  const variation = 0.92 + 0.08 * Math.sin(shifted * 1.15 + seed * 2.3);
  return direction * envelope * amplitude * variation;
}

export function stepSway(s: Sway, o: { imb: number; floors: number; tilt: number; force: number; on: boolean; dt: number; damp?: number }) {
  const hN = clamp01(o.floors / 60);
  const k = 7.4 - 4.2 * hN;                       // برج بلندتر ← فنر نرم‌تر
  const c = 2 * (0.24 - 0.06 * hN) * Math.sqrt(k) * (o.damp ?? 1); // دمپینگ کم ← حالت ژله‌ای (توی آموزش بیشتر، تا برج زود آروم بگیره)
  let left = Math.min(o.dt, 0.05);
  while (left > 1e-6) {
    const d = Math.min(1 / 120, left);
    left -= d; s.t += d;
    const F = o.on ? (o.imb / 55) * (0.5 + 1.2 * hN) + windAt(s.t, o.floors, s.seed) + o.tilt * TILT_GAIN + o.force : 0;
    const a = F - k * s.th - c * s.om;
    s.om += a * d; s.th += s.om * d;
    if (s.th > 0.9) { s.th = 0.9; s.om = Math.min(0, s.om); }
    if (s.th < -0.9) { s.th = -0.9; s.om = Math.max(0, s.om); }
    // خمیدگی ژله‌ای: با تأخیر دنبال شتاب برج می‌کشه
    const ba = -70 * s.bend - 6 * s.bendV - 1.6 * a;
    s.bendV += ba * d; s.bend += s.bendV * d;
  }
}

export function stepJelly(g: Game, dt: number) {
  for (const b of g.blocks) {
    b.jv += (-b.j * 200 - b.jv * 9) * dt;
    b.j = clamp(b.j + b.jv * dt, -0.4, 0.4);
    b.glow = Math.max(0, b.glow - dt * 2.2);
    b.ox -= b.ox * Math.min(1, dt * 14);
  }
  for (let k = g.impulses.length - 1; k >= 0; k--) {
    const im = g.impulses[k];
    im.t -= dt;
    if (im.t <= 0) {
      const b = g.blocks[im.i];
      if (b) { b.jv += im.v; b.glow = Math.min(1.4, b.glow + im.glow); }
      g.impulses.splice(k, 1);
    }
  }
}

/** موج ژله‌ای که از بلوک جدید به پایین برج می‌رسه (با تأخیر و ضعیف‌تر شدن) */
export function addLandImpulse(g: Game, top: number, power: number, glow: number) {
  for (let d = 0; d < 7; d++) {
    if (top - d < 0) break;
    g.impulses.push({ t: d * 0.045, i: top - d, v: power * Math.pow(0.55, d), glow: glow * Math.pow(0.8, d) });
  }
}
