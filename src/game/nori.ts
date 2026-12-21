// نورین: ستارهٔ ژله‌ای، آروم و مهربون.
// بازی، منو، داستان و صفحهٔ پایان همه با همین کد می‌کشنش تا همه‌جا یه شکل باشه.
const TAU = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export type NoriMood = 'happy' | 'joy' | 'worried' | 'sleepy';
type Vert = { dx: number; dy: number; vx: number; vy: number };
export type NoriBody = {
  x: number; y: number; vx: number; vy: number;
  rot: number; rotV: number; sq: number; sqV: number;
  v: Vert[];                                              // ۱۰ گوشهٔ ژله‌ای (بر حسب شعاع)
  gx: number; gy: number; gtx: number; gty: number; gT: number; gLook: boolean; // نگاه
  blink: number; blinkT: number; t: number;
};

export const newNori = (x: number, y: number): NoriBody => ({
  x, y, vx: 0, vy: 0, rot: 0, rotV: 0, sq: 0, sqV: 0,
  v: Array.from({ length: 10 }, () => ({ dx: 0, dy: 0, vx: 0, vy: 0 })),
  gx: 0, gy: 0, gtx: 0, gty: 0, gT: 1.2, gLook: true, blink: 0, blinkT: 2.4, t: 0,
});

/** یه تکون نرم بهش بده (مثلاً با فرود بلوک) */
export const squashNori = (n: NoriBody, amount: number) => { n.sqV += amount; };

export type NoriInput = {
  tx: number; ty: number;       // جایی که به‌آرومی دنبالش می‌ره
  k?: number; c?: number;       // سفتی و میرایی فنر موقعیت
  push?: number;                // کج‌شدن کم (رادیان) مثلاً وقتی بلوک از زیرش رد می‌شه
  gazeX?: number | null;        // اگه بدیم، به اون نقطه نگاه می‌کنه
};

export function stepNori(n: NoriBody, dt: number, o: NoriInput) {
  dt = Math.min(dt, 0.05);
  const k = o.k ?? 38, c = o.c ?? 7;
  let left = dt;
  while (left > 1e-6) {
    const d = Math.min(1 / 120, left);
    left -= d; n.t += d;
    const ax = (o.tx - n.x) * k - n.vx * c, ay = (o.ty - n.y) * k - n.vy * c;
    n.vx += ax * d; n.vy += ay * d; n.x += n.vx * d; n.y += n.vy * d;
    const rt = Math.sin(n.t * 0.9) * 0.05 + (o.push ?? 0) + n.vx * 0.0009;
    const ra = (rt - n.rot) * 26 - n.rotV * 4.2;
    n.rotV += ra * d; n.rot += n.rotV * d;
    n.sqV += (-n.sq * 110 - n.sqV * 6) * d; n.sq += n.sqV * d;
    for (let i = 0; i < 10; i++) {
      const tip = i % 2 === 0, w = n.v[i];
      const kv = tip ? 58 : 92, cv = tip ? 3.6 : 6, m = tip ? 0.018 : 0.008;
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const live = Math.sin(n.t * 1.4 + i * 1.9) * (tip ? 3.2 : 1.6); // نفس کشیدن
      w.vx += (-w.dx * kv - w.vx * cv - ax * m + Math.sin(ang) * ra * (tip ? 0.02 : 0.008) + live * Math.cos(ang)) * d;
      w.vy += (-w.dy * kv - w.vy * cv - ay * m - Math.cos(ang) * ra * (tip ? 0.02 : 0.008) + live * Math.sin(ang)) * d;
      w.dx = clamp(w.dx + w.vx * d, -0.45, 0.45); w.dy = clamp(w.dy + w.vy * d, -0.45, 0.45);
    }
  }
  // نگاه: آروم چپ، راست، و بعد خود تو
  n.gT -= dt;
  if (n.gT <= 0) {
    const q = Math.random();
    if (q < 0.34) { n.gtx = -1; n.gty = 0.1; n.gLook = false; }
    else if (q < 0.68) { n.gtx = 1; n.gty = 0.1; n.gLook = false; }
    else { n.gtx = 0; n.gty = 0; n.gLook = true; }
    n.gT = 1.6 + Math.random() * 2.4;
  }
  let tx = n.gtx, ty = n.gty;
  if (o.gazeX != null) { tx = clamp((o.gazeX - n.x) / 70, -1, 1); ty = 0.15; n.gLook = false; }
  const e = 1 - Math.exp(-3.2 * dt);
  n.gx += (tx - n.gx) * e; n.gy += (ty - n.gy) * e;
  n.blinkT -= dt;
  if (n.blinkT <= 0) { n.blink = 1; n.blinkT = 2.8 + Math.random() * 3; }
  n.blink = Math.max(0, n.blink - dt * 7);
}

function spark(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fill();
}

/** r = شعاع بدنه (پیکسل). energy بین ۰ و ۱: شدت نور */
export function drawNori(ctx: CanvasRenderingContext2D, n: NoriBody, r: number, mood: NoriMood, energy: number) {
  const t = n.t, sleepy = mood === 'sleepy', joy = mood === 'joy', worried = mood === 'worried';
  ctx.save();
  ctx.translate(n.x, n.y);

  // هاله و جرقه‌های دورش
  const pulse = 1 + 0.07 * Math.sin(t * 1.7);
  ctx.globalCompositeOperation = 'lighter';
  const g1 = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 3.8 * pulse);
  g1.addColorStop(0, `rgba(255,214,110,${0.1 + 0.32 * energy})`);
  g1.addColorStop(0.45, `rgba(255,180,90,${0.04 + 0.1 * energy})`);
  g1.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(0, 0, r * 3.8 * pulse, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgba(255,240,190,${0.45 + 0.4 * energy})`;
  for (let i = 0; i < 3; i++) {
    const a = t * 0.7 + i * 2.1, d = r * (1.85 + 0.15 * Math.sin(t * 1.3 + i));
    spark(ctx, Math.cos(a) * d, Math.sin(a) * d * 0.8, r * 0.13 * (0.55 + 0.45 * Math.sin(t * 2.1 + i * 1.7)));
  }
  ctx.globalCompositeOperation = 'source-over';

  // بدنهٔ ژله‌ای: گوشه‌ها آزادانه تکون می‌خورن و منحنی نرم می‌کشیم
  ctx.rotate(n.rot);
  ctx.scale(1 + n.sq * 0.35, 1 - n.sq * 0.5);
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 === 0 ? r * 1.16 : r * 0.6, w = n.v[i];
    pts.push([Math.cos(ang) * rad + w.dx * r, Math.sin(ang) * rad + w.dy * r]);
  }
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const s0 = mid(pts[9], pts[0]);
  ctx.beginPath(); ctx.moveTo(s0[0], s0[1]);
  for (let i = 0; i < 10; i++) { const p = pts[i], q = mid(p, pts[(i + 1) % 10]); ctx.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
  ctx.closePath();
  const bg = ctx.createRadialGradient(-r * 0.2, -r * 0.3, r * 0.1, 0, 0, r * 1.25);
  if (sleepy) { bg.addColorStop(0, '#fff6d6'); bg.addColorStop(0.55, '#f6dc92'); bg.addColorStop(1, '#e0ad5a'); }
  else { bg.addColorStop(0, '#fffdf0'); bg.addColorStop(0.55, '#ffe98e'); bg.addColorStop(1, '#ffbf55'); }
  ctx.fillStyle = bg; ctx.fill();
  ctx.lineJoin = 'round'; ctx.lineWidth = r * 0.09; ctx.strokeStyle = 'rgba(255,238,170,.95)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  ctx.beginPath(); ctx.ellipse(-r * 0.25, -r * 0.38, r * 0.22, r * 0.12, -0.5, 0, TAU); ctx.fill();

  // چهره: آروم و مهربون. نگاهش با gx/gy جابه‌جا میشه
  const fx = n.gx * r * 0.06, fy = n.gy * r * 0.04;
  const ink = '#3a2260', ex = r * 0.27, ey = -r * 0.03 + fy, open = 1 - n.blink;
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = 'round'; ctx.lineWidth = r * 0.06;
  for (const s of [-1, 1]) {
    const cx = s * ex + fx;
    if (joy) { ctx.beginPath(); ctx.arc(cx, ey + r * 0.05, r * 0.1, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    else if (sleepy || open < 0.2) { ctx.beginPath(); ctx.arc(cx, ey - r * 0.03, r * 0.1, Math.PI * 0.1, Math.PI * 0.9); ctx.stroke(); }
    else {
      const rx = r * (n.gLook ? 0.115 : 0.1), ry = r * (n.gLook ? 0.16 : 0.14) * (worried ? 1.12 : 1) * open;
      ctx.beginPath(); ctx.ellipse(cx, ey, rx, ry, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.arc(cx + r * 0.035, ey - r * 0.06 * open, r * 0.045, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath(); ctx.arc(cx - r * 0.03, ey + r * 0.05 * open, r * 0.022, 0, TAU); ctx.fill();
      ctx.fillStyle = ink;
      if (worried) { ctx.beginPath(); ctx.moveTo(cx - s * r * 0.11, ey - r * 0.2); ctx.lineTo(cx + s * r * 0.08, ey - r * 0.27); ctx.stroke(); }
    }
  }
  ctx.fillStyle = sleepy ? 'rgba(255,120,150,.45)' : 'rgba(255,120,150,.36)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.44 + fx * 0.6, r * 0.17, r * 0.09, r * 0.06, 0, 0, TAU); ctx.fill(); }
  const mx = fx * 0.5, mc = '#8d4a68';
  ctx.strokeStyle = mc; ctx.fillStyle = mc;
  if (joy) { ctx.fillStyle = '#b04a68'; ctx.beginPath(); ctx.ellipse(mx, r * 0.2, r * 0.12, r * 0.09, 0, 0, Math.PI); ctx.fill(); }
  else if (worried) { ctx.beginPath(); ctx.ellipse(mx, r * 0.24, r * 0.045, r * 0.06, 0, 0, TAU); ctx.fill(); }
  else { const w = sleepy ? 0.06 : 0.09; ctx.lineWidth = r * 0.055; ctx.beginPath(); ctx.moveTo(mx - r * w, r * 0.2); ctx.quadraticCurveTo(mx, r * (sleepy ? 0.26 : 0.3), mx + r * w, r * 0.2); ctx.stroke(); }
  ctx.restore();

  if (sleepy) { // «z» نورانی که آروم بالا میره
    ctx.save(); ctx.translate(n.x, n.y); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,236,170,1)'; ctx.font = `800 ${r * 0.5}px system-ui, sans-serif`;
    for (let k = 0; k < 2; k++) {
      const ph = (t * 0.45 + k * 0.5) % 1;
      ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.85;
      ctx.fillText('z', r * (1.05 + ph * 0.6), -r * (0.7 + ph * 1.1));
    }
    ctx.restore();
  }
}
