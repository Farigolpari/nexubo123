// قوانین بازی: بدون React و بدون صدا. هر اتفاقی که باید صدا/ویبره/UI داشته باشه، توی g.events می‌ریزه.
import { BLOCK_H, PERFECT_TOLERANCE, REGROW, START_WIDTH, STEP, THETA_MAX, W, clamp, clamp01, digits, hueAt, speedFor } from './config';
import { newNori, squashNori, stepNori } from './nori';
import { addLandImpulse, imbalance, newSway, stepJelly, stepSway } from './physics';
import { CHAPTERS, chapterOf } from './story';
import type { Body, Game, TutStep } from './types';

export const moverY = (g: Game) => g.baseY - g.blocks.length * STEP;
const TUT_SCALE = [0.28, 0.28, 0.4, 0.55, 0.5];
const SWAY_DX = 300, SWAY_DB = 240;
const rnd = Math.random;

export function createGame(H: number, tutorial: boolean): Game {
  const baseY = H - 76;
  const g: Game = {
    H, baseY, keep: Math.max(3, Math.floor((baseY - H * 0.42) / STEP)),
    blocks: [{ x: (W - START_WIDTH) / 2, width: START_WIDTH, hue: hueAt(0), j: 0, jv: 0, glow: 0, ox: 0 }],
    mover: { x: 0, width: START_WIDTH, hue: hueAt(1), dir: 1, skew: 0 },
    speed: speedFor(1),
    particles: [], popups: [], rings: [], bursts: [], bodies: [], impulses: [], events: [],
    sway: newSway(rnd() * 6.28), tilt: 0, swayOn: true, force: 0,
    danger: 0, dangerPeak: 0, overT: 0, warnCd: 0,
    cam: 0, alt: 1, ts: tutorial ? 0.3 : 1, time: 0,
    flash: 0, shake: 0, beam: 0, joy: 0,
    nori: newNori(W / 2, baseY - STEP - 41),
    mode: 'playing', score: 0, combo: 0, maxCombo: 0, perfects: 0, saves: 0, recorded: false,
    pile: 0, chapter: 0, collapse: null,
    tut: tutorial ? { step: 0, t: 0, ok: 0, used: false, dir: rnd() < 0.5 ? -1 : 1 } : null,
    lockDrop: false,
  };
  if (tutorial) g.events.push({ type: 'tut', step: 0 });
  return g;
}

export function advanceTut(g: Game, step: TutStep) {
  const t = g.tut;
  if (!t) return;
  t.step = step; t.t = 0; t.ok = 0; t.used = false;
  g.lockDrop = step >= 2;
  g.force = step === 3 ? t.dir * 1.15 : 0; // برج عمداً کج می‌شه تا کاربر با گوشی اصلاحش کنه
  g.events.push({ type: 'tut', step });
}

/**
 * خم شدن برج (فقط ظاهری): بلوک پایه صاف می‌مونه و هرچی بالاتر، بیشتر خم می‌شه.
 * wy ارتفاع بلوک توی دنیاست. u بر اساس ارتفاع روی صفحه حساب می‌شه، پس نرم و پیوسته‌ست.
 */
export function swayAt(g: Game, wy: number) {
  const u = clamp((g.baseY - (wy + g.cam)) / (g.H * 0.8), 0, 1.3);
  const hf = 0.45 + 0.55 * clamp01(g.blocks.length / 45); // برج بلندتر ← باد تأثیر بیشتر
  return (g.sway.th * SWAY_DX * u * u + g.sway.bend * SWAY_DB * u) * hf;
}

export function dropBlock(g: Game) {
  if (g.mode !== 'playing' || g.lockDrop || g.collapse) return;
  const prev = g.blocks[g.blocks.length - 1];
  const m = g.mover;
  const offset = m.x - prev.x;
  const perfect = Math.abs(offset) <= PERFECT_TOLERANCE;
  let x = perfect ? prev.x : Math.max(m.x, prev.x);
  let end = perfect ? prev.x + prev.width : Math.min(m.x + m.width, prev.x + prev.width);
  if (perfect && g.combo >= 1 && end - x < START_WIDTH) { // پاداش فرود دقیق پیاپی: برج دوباره پهن میشه
    const grow = Math.min(REGROW, START_WIDTH - (end - x));
    x = Math.max(0, x - grow / 2); end = Math.min(W, end + grow / 2);
  }
  const width = end - x;
  const y0 = moverY(g), yPrev = y0 + STEP;
  const pOff = swayAt(g, yPrev) + prev.ox;   // بلوک متحرک با آفست بلوک رویی کشیده می‌شه، پس دیدن و منطق یکیه
  const mOff = swayAt(g, y0);

  if (width <= 0) {
    if (g.tut) { // توی آموزش نمی‌بازی؛ فقط دوباره امتحان کن
      g.popups.push({ text: 'یه بار دیگه!', x: W / 2, y: y0 - 20, life: 1.1, max: 1.1, hue: 330 });
      m.x = 0; m.dir = 1;
      return;
    }
    startCollapse(g, false);
    return;
  }

  g.combo = perfect ? g.combo + 1 : 0;
  if (perfect) { g.perfects++; g.maxCombo = Math.max(g.maxCombo, g.combo); }
  g.score += 1 + (perfect ? Math.min(g.combo - 1, 3) : 0);
  g.blocks.push({ x, width, hue: m.hue, j: 0, jv: 0, glow: 0, ox: pOff - mOff });
  const idx = g.blocks.length - 1;
  const cutW = m.width - width;

  if (!perfect && cutW > 2) { // تکهٔ بریده‌شده مثل ژله از لبهٔ برج سر می‌خوره
    const left = offset < 0, s = left ? -1 : 1;
    const E = (left ? x : end) + pOff;
    g.bodies.push({
      x: E + (s * cutW) / 2, y: yPrev - BLOCK_H, w: cutW, hue: m.hue, a: 0, vx: 0, vy: 0, va: 0, delay: 0,
      jelly: { s, phase: 0, t: 0, phi: 0, om: 0.15, px: E, py: yPrev - BLOCK_H / 2, j: 0, jv: 0, contact: false },
    });
    for (let i = 0; i < Math.min(8, Math.ceil(cutW / 6)); i++) {
      g.particles.push({ x: (left ? m.x : end) + rnd() * cutW, y: y0, vx: (rnd() - 0.5) * 90, vy: -rnd() * 90, life: 0.6, max: 0.6, hue: m.hue, size: 2 + rnd() * 2.4 });
    }
  }
  if (perfect) { // نور فرود دقیق: کوتاه، پرنور، و با پیاپی‌های بیشتر باشکوه‌تر
    const power = 0.6 + Math.min(g.combo, 6) * 0.14;
    const hue = g.combo >= 3 ? 48 : m.hue;
    g.bursts.push({ x: x + width / 2, y: y0, w: width, life: 0.55, max: 0.55, hue, power });
    g.rings.push({ x: x + width / 2, y: y0, life: 0.45, max: 0.45, hue, r: width });
    if (g.combo >= 2) g.rings.push({ x: x + width / 2, y: y0, life: 0.65, max: 0.65, hue: (hue + 40) % 360, r: width * 1.3 });
    for (let i = 0; i < 10 + g.combo * 2; i++) g.particles.push({ x: x + rnd() * width, y: y0 - BLOCK_H / 2, vx: (rnd() - 0.5) * 200, vy: -(100 + rnd() * 240), life: 0.7, max: 0.7, hue: (hue + rnd() * 40) % 360, size: 1.6 + rnd() * 2.4 });
    g.popups = g.popups.filter(p => p.hue !== 165 || p.sub);
    g.popups.push({ text: g.combo > 1 ? `عالی! ×${digits(g.combo)}` : 'عالی!', x: W / 2, y: y0 - 84, life: 1, max: 1, hue: 165 });
    g.joy = 1.4;
  }
  g.flash = perfect ? 0.08 : 0.04;

  addLandImpulse(g, idx, perfect ? 3.2 : 4.4, perfect ? 1.2 : 0.35);
  const comOff = x + width / 2 - (prev.x + prev.width / 2);
  if (g.swayOn) { g.sway.om += comOff * 0.0035; g.sway.bendV += clamp(-comOff * 0.01, -0.35, 0.35); }
  squashNori(g.nori, perfect ? 7 : 4); g.nori.vy -= perfect ? 90 : 55; // نورین نرم می‌پره

  // بلوک بعدی از سمت مخالف میاد
  const n = g.blocks.length;
  g.mover = { x: n % 2 ? 0 : W - width, width, hue: hueAt(n), dir: n % 2 ? 1 : -1, skew: 0 };
  g.speed = speedFor(n);
  g.events.push({ type: 'land', perfect, cut: cutW, combo: g.combo, floors: n, score: g.score });

  const ci = chapterOf(n);
  if (!g.tut && ci > g.chapter) {
    g.chapter = ci; g.beam = 1; g.joy = 2.5;
    g.popups.push({ text: CHAPTERS[ci].name, sub: CHAPTERS[ci].line, x: W / 2, y: g.H * 0.18, life: 3, max: 3, hue: CHAPTERS[ci].glow, screen: true });
    g.events.push({ type: 'chapter', index: ci });
  } else if (!g.tut && n % 10 === 0) {
    g.popups.push({ text: `طبقه ${digits(n)} 🔥`, x: W / 2, y: y0 - 56, life: 1.2, max: 1.2, hue: 285 });
    g.events.push({ type: 'milestone' });
  }

  const t = g.tut;
  if (t && t.step === 0) advanceTut(g, 1);
  else if (t && t.step === 1) advanceTut(g, g.swayOn ? 2 : 4);
}

export function startCollapse(g: Game, tipped: boolean) {
  if (g.collapse) return;
  const endY = g.baseY - BLOCK_H / 2 - 46;
  g.collapse = { t: 0, tipped, ty: g.nori.y, y0: g.nori.y, end: endY, sy: g.nori.y + g.cam, ended: false }; g.mode = 'over';
  g.shake = 12; g.flash = 0.12;
  const n = g.blocks.length;
  const dirS = Math.abs(g.sway.th) > 0.02 ? Math.sign(g.sway.th) : rnd() < 0.5 ? -1 : 1;
  for (let i = n - 1; i >= 1; i--) { // از بالا به پایین، دومینو؛ بلوک پایه می‌مونه
    const b = g.blocks[i];
    const wy = g.baseY - i * STEP;
    const h = g.baseY - wy;
    g.bodies.push({
      x: b.x + b.width / 2 + swayAt(g, wy) + b.ox, y: wy, w: b.width, hue: b.hue, a: 0,
      vx: dirS * (22 + i * 0.8) + (rnd() - 0.5) * 70 + clamp(g.sway.th * h * 0.1, -50, 50), vy: -rnd() * 120,
      va: dirS * (0.4 + rnd() * 2), delay: (n - 1 - i) * 0.045 + (tipped ? 0 : 0.12),
    });
  }
  const m = g.mover, top = g.blocks[n - 1];
  g.bodies.push({ x: m.x + m.width / 2 + swayAt(g, g.baseY - (n - 1) * STEP) + top.ox, y: moverY(g), w: m.width, hue: m.hue, a: 0, vx: dirS * 30, vy: -40, va: dirS * 1.2, delay: 0 });
  g.blocks.length = 1;
  g.events.push({ type: 'collapse', tipped });
}

export type StepInput = { tilt: number; sway: boolean; canTilt: boolean };

function stepJellyPiece(g: Game, b: Body, dt: number) {
  const jl = b.jelly!;
  jl.t += dt;
  jl.jv += (-jl.j * 130 - jl.jv * 7) * dt;
  jl.j = clamp(jl.j + jl.jv * dt, -0.35, 0.35);
  if (jl.phase === 0) { // آروم دور لبه خم می‌شه و آویزون
    jl.om += (3.2 * Math.cos(jl.phi) * (0.7 + b.w / 160) - 1.5 * jl.om) * dt;
    jl.phi += jl.om * dt;
    b.a = jl.s * jl.phi;
    const c = Math.cos(b.a), sn = Math.sin(b.a), lx = (jl.s * b.w) / 2, ly = -BLOCK_H / 2;
    b.x = jl.px + lx * c - ly * sn; b.y = jl.py + lx * sn + ly * c;
    jl.jv += Math.abs(jl.om) * 0.6 * dt;
    if (jl.phi > 1.15 || jl.t > 1.6) {
      jl.phase = 1; jl.jv += 2.2;
      b.vx = jl.s * Math.abs(jl.om) * b.w * 0.2; b.vy = Math.abs(jl.om) * b.w * 0.3 * Math.max(0, Math.cos(jl.phi)) + 12;
    }
    return;
  }
  // سُر خوردن روی دیوارهٔ برج: گرانش کم، مقاومت غلیظ، و اصطکاک روی لبهٔ هر بلوک
  b.vy += 300 * dt;
  const dr = Math.exp(-2.3 * dt);
  b.vx *= dr; b.vy *= dr; b.vx += jl.s * 26 * dt;
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.a += (jl.s * 0.2 - b.a) * (1 - Math.exp(-2.5 * dt));
  const k = Math.round((g.baseY - b.y) / STEP);
  let touching = false;
  if (k >= 0 && k < g.blocks.length) {
    const bl = g.blocks[k], off = swayAt(g, g.baseY - k * STEP) + bl.ox;
    if (jl.s < 0) { const edge = bl.x + off; if (b.x + b.w / 2 > edge - 0.5) { b.x = edge - b.w / 2 - 0.5; touching = true; } }
    else { const edge = bl.x + bl.width + off; if (b.x - b.w / 2 < edge + 0.5) { b.x = edge + b.w / 2 + 0.5; touching = true; } }
  }
  if (touching) { b.vx = jl.s * 8; b.vy *= Math.exp(-2 * dt); if (!jl.contact) jl.jv += 1.8; }
  jl.contact = touching;
}

export function stepGame(g: Game, realDt: number, inp: StepInput) {
  realDt = Math.min(realDt, 0.05);
  const tut = g.tut;
  let target = 1;
  if (tut) target = TUT_SCALE[tut.step];
  else if (g.collapse) target = g.collapse.t < 0.9 ? 0.4 : 1;
  else if (g.danger > 0.9) target = 0.6; // «زمان گلوله‌ای» لحظهٔ آخر قبل ریزش
  g.ts += (target - g.ts) * (1 - Math.exp(-8 * realDt));
  const dt = realDt * g.ts;
  g.time += dt;
  g.swayOn = inp.sway;
  if (g.collapse) g.collapse.t += realDt;

  if (g.mode === 'playing' && !g.collapse) {
    g.tilt = tut && tut.step === 2 ? Math.sin(tut.t * 1.25) * 0.6 : inp.tilt;
    const m = g.mover;
    m.x += m.dir * g.speed * 60 * dt;
    if (m.x <= 0) { m.x = 0; m.dir = 1; }
    if (m.x + m.width >= W) { m.x = W - m.width; m.dir = -1; }
    m.skew += (-m.dir * g.speed * 0.02 - m.skew) * (1 - Math.exp(-9 * realDt));

    stepSway(g.sway, { imb: imbalance(g.blocks), floors: g.blocks.length, tilt: g.tilt, force: g.force, on: inp.sway, dt, damp: tut ? 2.4 : 1 });
    g.danger = Math.min(1.3, Math.abs(g.sway.th) / THETA_MAX);

    g.warnCd -= realDt;
    if (!tut) {
      if (g.danger > 0.8 && g.warnCd <= 0) { g.warnCd = 1.4; g.events.push({ type: 'warn' }); }
      if (g.danger < 0.35) {
        if (g.dangerPeak > 0.8) { // برج رو از لبهٔ ریزش برگردوندی
          g.saves++; g.score += 1; g.joy = 1.5;
          g.popups.push({ text: 'نجات! ✦', x: W / 2, y: moverY(g) - 40, life: 1.1, max: 1.1, hue: 50 });
          g.events.push({ type: 'rescue' });
        }
        g.dangerPeak = 0;
      } else g.dangerPeak = Math.max(g.dangerPeak, g.danger);
      g.overT = g.danger >= 1 ? g.overT + dt : Math.max(0, g.overT - dt * 2);
      if (g.blocks.length >= 4 && g.overT > 0.32) startCollapse(g, true);
    } else stepTut(g, realDt, inp);
  }

  if (g.mode !== 'paused') {
    stepJelly(g, dt);
    for (let i = g.particles.length - 1; i >= 0; i--) {
      const p = g.particles[i];
      p.life -= dt; p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life <= 0) g.particles.splice(i, 1);
    }
    for (let i = g.popups.length - 1; i >= 0; i--) if ((g.popups[i].life -= realDt) <= 0) g.popups.splice(i, 1);
    for (let i = g.rings.length - 1; i >= 0; i--) if ((g.rings[i].life -= dt) <= 0) g.rings.splice(i, 1);
    for (let i = g.bursts.length - 1; i >= 0; i--) if ((g.bursts[i].life -= dt) <= 0) g.bursts.splice(i, 1);
    for (let i = g.bodies.length - 1; i >= 0; i--) {
      const b = g.bodies[i];
      if (b.delay > 0) { b.delay -= dt; continue; }
      if (b.jelly) stepJellyPiece(g, b, dt);
      else {
        b.vy += 1100 * dt; b.vx *= Math.exp(-0.7 * dt); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
        // فرود روی بلوک پایه یا زمین: کمی بالا می‌پره، آروم می‌گیره و توده می‌شه
        const base = g.blocks[0];
        const onBase = Math.abs(b.x - (base.x + base.width / 2)) < base.width / 2 + b.w * 0.3;
        const rest = (onBase ? g.baseY - BLOCK_H / 2 : g.baseY + BLOCK_H / 2) - BLOCK_H / 2;
        if (b.rest === undefined) { // هر بلوکی که می‌رسه کمی بالاتر از قبلی می‌شینه: توده می‌شه
          const lvl = Math.min(g.pile, 11) * 6;
          if (b.y > rest - lvl) { b.rest = rest - lvl; g.pile++; }
        }
        if (b.rest !== undefined && b.y > b.rest) {
          b.y = b.rest;
          if (b.vy > 60) { b.vy = -b.vy * 0.22; b.vx *= 0.55; b.va *= 0.5; } else { b.vy = 0; b.vx *= 0.9; b.va *= 0.8; }
          b.a *= 0.94;
        }
      }
      if (b.y + g.cam > g.H + 260) g.bodies.splice(i, 1);
    }
    // دوربین: عادی دنبال بالای برجه؛ موقع ریزش همراه ستاره آروم پایین میاد تا ریختن برج دیده بشه
    const c = g.collapse;
    const camT = c ? Math.max(0, c.sy - g.nori.y) : Math.max(0, (g.blocks.length - g.keep) * STEP);
    g.cam += (camT - g.cam) * (1 - Math.exp(-(c ? 3 : 5) * (c ? dt : realDt)));
    g.alt += (g.blocks.length - g.alt) * (1 - Math.exp(-2.5 * realDt));
    g.flash = Math.max(0, g.flash - realDt); g.shake = Math.max(0, g.shake - realDt * 30);
    g.beam = Math.max(0, g.beam - realDt * 1.1); g.joy = Math.max(0, g.joy - realDt);

    // نورین: بالای برج معلقه و بلوک متحرک از زیرش رد می‌شه
    const top = g.blocks[g.blocks.length - 1], yTop = g.baseY - (g.blocks.length - 1) * STEP;
    const m = g.mover, topOff = swayAt(g, yTop) + top.ox;
    if (g.collapse) { // ستاره با سرعتی محدود و آروم پایین میاد (حداقل ۳ ثانیه برای برج‌های بلند)
      const c = g.collapse, base = g.blocks[0];
      const vmax = Math.max(220, (c.end - c.y0) / 3.2);
      c.ty = Math.min(c.end, c.ty + vmax * dt);
      stepNori(g.nori, dt, { tx: base.x + base.width / 2, ty: c.ty + Math.sin(g.time * 1.6) * 3, k: 22, c: 6.5 });
      if (!c.ended && ((c.t > 1.2 && Math.abs(g.nori.y - c.end) < 20) || c.t > 7)) { c.ended = true; g.events.push({ type: 'collapseEnd' }); }
    } else {
      const mcx = m.x + m.width / 2 + topOff, dxm = mcx - g.nori.x;
      const prox = Math.exp(-Math.pow(dxm / (m.width * 0.5 + 38), 2) * 1.6);
      stepNori(g.nori, dt, {
        tx: top.x + top.width / 2 + topOff + m.dir * prox * 4,
        ty: moverY(g) - 41 + Math.sin(g.time * 1.6) * 2.5,
        push: m.dir * prox * 0.2 * clamp(g.speed / 4, 0.5, 1.3),
        gazeX: mcx,
      });
    }
  }
}

function stepTut(g: Game, dt: number, inp: StepInput) {
  const t = g.tut!;
  t.t += dt;
  if (t.step === 2 && t.t > 6.5) advanceTut(g, inp.canTilt ? 3 : 4);
  else if (t.step === 3) {
    if (Math.abs(g.tilt) > 0.18) t.used = true;
    if (Math.abs(g.sway.th) < 0.08 && Math.abs(g.sway.om) < 0.25 && t.used) t.ok += dt; else t.ok = Math.max(0, t.ok - dt);
    if (t.ok > 0.6) { g.joy = 2; g.popups.push({ text: 'آفرین!', x: W / 2, y: moverY(g) - 30, life: 1.2, max: 1.2, hue: 165 }); advanceTut(g, 4); }
  }
}
