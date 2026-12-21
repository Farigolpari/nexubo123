// رندر نئونی: آسمون چندلایه، زمین، برج ژله‌ای، نورین، گیج تعادل و افکت‌ها
import { BLOCK_H, STEP, THETA_MAX, W, clamp, clamp01, smooth } from './config';
import { swayAt } from './engine';
import { drawNori, type NoriMood } from './nori';
import { CHAPTERS } from './story';
import type { Game } from './types';

const TAU = Math.PI * 2;
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (c: number[], a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

function skyAt(f: number) {
  let i = 0;
  while (i < CHAPTERS.length - 1 && f >= CHAPTERS[i + 1].at) i++;
  const a = CHAPTERS[i], b = CHAPTERS[Math.min(i + 1, CHAPTERS.length - 1)];
  const t = i === CHAPTERS.length - 1 ? 0 : smooth(clamp01((f - a.at) / Math.max(1, b.at - a.at)));
  return { top: mix(a.top, b.top, t), bot: mix(a.bot, b.bot, t), glow: a.glow + (b.glow - a.glow) * t };
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(w, 0), h, Math.min(r, Math.max(w / 2, 0)));
}

/** یک تخته‌ی نئونی ژله‌ای: سه لایه نور، بدنهٔ شیشه‌ای، خط روشن بالا */
function slab(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, hue: number, o: { sx?: number; sy?: number; skew?: number; glow?: number; alpha?: number } = {}) {
  const glow = o.glow ?? 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.transform(o.sx ?? 1, 0, o.skew ?? 0, o.sy ?? 1, 0, 0);
  ctx.globalAlpha = o.alpha ?? 1;
  const h = BLOCK_H;
  rr(ctx, -w / 2, -h / 2, w, h, 7);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineWidth = 14; ctx.strokeStyle = `hsla(${hue},100%,58%,${0.06 + glow * 0.1})`; ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeStyle = `hsla(${hue},100%,60%,${0.15 + glow * 0.18})`; ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = `hsla(${hue},95%,52%,${0.26 + glow * 0.3})`; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = `hsl(${hue},100%,${Math.min(90, 68 + glow * 14)}%)`; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  rr(ctx, -w / 2 + 5, -h / 2 + 3.5, Math.max(0, w - 10), 3, 1.5); ctx.fill();
  ctx.fillStyle = `hsla(${hue},100%,20%,.35)`;
  rr(ctx, -w / 2 + 4, h / 2 - 6, Math.max(0, w - 8), 3, 1.5); ctx.fill();
  ctx.restore();
}

function drawSky(ctx: CanvasRenderingContext2D, g: Game, time: number) {
  const H = g.H;
  const sky = skyAt(g.alt);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, rgb(sky.top)); bg.addColorStop(1, rgb(sky.bot));
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // رنگ‌مایه‌های نرم و عمقی؛ از آسمان بنفش به فضای کیهانی گذار می‌کنند.
  const orbit = smooth(clamp01((g.alt - 34) / 18));
  const galaxy = smooth(clamp01((g.alt - 72) / 28));
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) {
    const y = H * (0.25 + k * 0.31) + Math.sin(time * 0.00012 + k) * 28;
    const x = W * (0.22 + k * 0.28);
    const gr = ctx.createRadialGradient(x, y, 0, x, y, 230 + k * 30);
    gr.addColorStop(0, `hsla(${sky.glow + k * 34},85%,58%,${0.13 + galaxy * 0.12})`);
    gr.addColorStop(1, `hsla(${sky.glow + k * 34},85%,48%,0)`);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
  }
  // غبار ستاره‌ای در عمق‌های متفاوت
  const layers = [
    { n: 54, par: 0.025, sz: 0.8, a: 0.34 },
    { n: 38, par: 0.075, sz: 1.25, a: 0.55 },
    { n: 22, par: 0.16, sz: 1.8, a: 0.82 },
  ];
  layers.forEach((l, li) => {
    for (let k = 0; k < l.n; k++) {
      const x = hash(k * 3 + li * 100) * W;
      const y = (((hash(k * 7 + li * 100 + 1) * H + g.cam * l.par) % H) + H) % H;
      ctx.globalAlpha = l.a * (0.55 + 0.45 * Math.sin(time * 0.001 * (0.7 + hash(k) * 1.8) + k));
      ctx.fillStyle = galaxy > 0.25 && k % 5 === 0 ? '#d9c6ff' : '#fff1c8';
      fourStar(ctx, x, y, l.sz * (k % 9 === 0 ? 1.8 : 1));
    }
  });
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // ماه در فصل‌های ابتدایی؛ با نزدیک‌شدن به مدار به‌آرامی محو می‌شود.
  const moonA = 1 - smooth(clamp01((g.alt - 28) / 13));
  if (moonA > 0.01) {
    const mx = W * 0.79, my = H * 0.18 + g.cam * 0.035;
    ctx.save(); ctx.globalAlpha = moonA;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 76);
    halo.addColorStop(0, 'rgba(170,190,255,.28)'); halo.addColorStop(1, 'rgba(120,130,255,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 76, 0, TAU); ctx.fill();
    const moon = ctx.createRadialGradient(mx - 12, my - 14, 4, mx, my, 34);
    moon.addColorStop(0, '#fff9e8'); moon.addColorStop(.55, '#b8caff'); moon.addColorStop(1, '#6479d8');
    ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(mx, my, 34, 0, TAU); ctx.fill();
    ctx.restore();
  }

  // افق زمین؛ در مرحلهٔ خروج از جو زیر برج دیده می‌شود.
  const earthA = smooth(clamp01((g.alt - 34) / 10)) * (1 - smooth(clamp01((g.alt - 65) / 15)));
  if (earthA > 0.01) {
    const ex = W * 0.5, ey = H * 0.92 + g.cam * 0.12, er = W * 0.86;
    ctx.save(); ctx.globalAlpha = earthA;
    const glow = ctx.createRadialGradient(ex, ey - 8, er * .55, ex, ey, er * 1.12);
    glow.addColorStop(0, 'rgba(40,130,255,0)'); glow.addColorStop(.82, 'rgba(45,150,255,.1)'); glow.addColorStop(1, 'rgba(75,190,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, H * .48, W, H * .52);
    ctx.beginPath(); ctx.ellipse(ex, ey, er, er * .34, 0, Math.PI, TAU);
    const eg = ctx.createLinearGradient(0, ey - er * .34, 0, ey + 30);
    eg.addColorStop(0, '#65d9ff'); eg.addColorStop(.12, '#1454a8'); eg.addColorStop(1, '#06112d');
    ctx.fillStyle = eg; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(104,218,255,.65)'; ctx.stroke();
    ctx.restore();
  }

  // سیاره‌ها و سحابی‌ها در فصل‌های بالاتر
  const spaceA = smooth(clamp01((g.alt - 52) / 15));
  if (spaceA > 0.01) {
    drawPlanet(ctx, W * .78, H * .27 + g.cam * .045, 27, '#e9a1ff', '#512d91', spaceA, time, true);
    drawPlanet(ctx, W * .19, H * .58 + g.cam * .075, 12, '#63d8ff', '#174c9c', spaceA * .8, time, false);
    drawPlanet(ctx, W * .54, H * .08 + g.cam * .025, 8, '#ffd28a', '#8e4e67', spaceA * .7, time, false);
  }
  if (galaxy > 0.01) drawGalaxy(ctx, W * .5, H * .32 + g.cam * .018, galaxy, time);
}

function drawPlanet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, light: string, dark: string, alpha: number, time: number, ring: boolean) {
  if (alpha <= 0) return;
  const sprite = ring ? planetVioletAsset : light.includes('63d8') || light.includes('b8d7') ? planetBlueAsset : planetAmberAsset;
  if (sprite?.complete && sprite.naturalWidth) {
    ctx.save(); ctx.globalAlpha = alpha;
    const size = r * 2.45;
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
    if (ring) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(-.28 + Math.sin(time * .00008) * .02);
      ctx.strokeStyle = 'rgba(255,195,160,.72)'; ctx.lineWidth = Math.max(1.2, r * .09);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 1.65, r * .46, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    ctx.restore(); return;
  }
  ctx.save(); ctx.globalAlpha = alpha;
  const halo = ctx.createRadialGradient(x, y, r * .4, x, y, r * 2.5);
  halo.addColorStop(0, 'rgba(150,145,255,.22)'); halo.addColorStop(1, 'rgba(90,80,220,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 2.5, 0, TAU); ctx.fill();
  if (ring) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(-.28);
    ctx.strokeStyle = 'rgba(255,190,150,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.8, r * .48, 0, 0, TAU); ctx.stroke(); ctx.restore();
  }
  const pg = ctx.createRadialGradient(x - r * .35, y - r * .4, 1, x, y, r);
  pg.addColorStop(0, light); pg.addColorStop(1, dark);
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalAlpha = alpha * .25;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, r * (.45 + i * .17), .4 + time * .00005, 2.5 + i); ctx.stroke(); }
  ctx.restore();
}

function drawGalaxy(ctx: CanvasRenderingContext2D, x: number, y: number, alpha: number, time: number) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.translate(x, y); ctx.rotate(-.35 + Math.sin(time * .00008) * .03); ctx.scale(1, .42);
  const haze = ctx.createRadialGradient(0, 0, 2, 0, 0, 118);
  haze.addColorStop(0, 'rgba(255,220,190,.78)'); haze.addColorStop(.2, 'rgba(255,120,210,.34)'); haze.addColorStop(.55, 'rgba(115,80,255,.18)'); haze.addColorStop(1, 'rgba(70,80,255,0)');
  ctx.fillStyle = haze; ctx.beginPath(); ctx.arc(0, 0, 118, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) { ctx.strokeStyle = `rgba(190,150,255,${.22 - i * .035})`; ctx.lineWidth = 3 - i * .45; ctx.beginPath(); ctx.ellipse(0, 0, 28 + i * 19, 12 + i * 8, i * .25, 0, TAU); ctx.stroke(); }
  ctx.restore();
}

function drawCloudBank(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, alpha: number, tint = 0) {
  if (alpha <= 0) return;
  const sprite = tint ? cloudNearAsset : cloudFarAsset;
  if (sprite?.complete && sprite.naturalWidth) {
    ctx.save(); ctx.globalAlpha = alpha;
    const h = width * sprite.height / sprite.width;
    ctx.drawImage(sprite, x - width / 2, y - h / 2, width, h);
    ctx.restore(); return;
  }
  ctx.save(); ctx.globalAlpha = alpha;
  const h = width * .22;
  const grad = ctx.createLinearGradient(0, y - h, 0, y + h);
  grad.addColorStop(0, tint ? 'rgba(205,185,255,.88)' : 'rgba(164,184,255,.86)');
  grad.addColorStop(.5, tint ? 'rgba(125,94,210,.82)' : 'rgba(78,105,205,.84)');
  grad.addColorStop(1, 'rgba(42,40,112,.04)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, y, width * .5, h * .55, 0, 0, TAU);
  ctx.ellipse(x - width * .22, y - h * .28, width * .22, h * .58, 0, 0, TAU);
  ctx.ellipse(x + width * .18, y - h * .36, width * .24, h * .72, 0, 0, TAU);
  ctx.ellipse(x + width * .39, y - h * .12, width * .16, h * .5, 0, 0, TAU);
  ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(210,205,255,.16)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x + width * .02, y - h * .12, width * .34, h * .42, 0, Math.PI, TAU); ctx.stroke();
  ctx.restore();
}

function drawFloatingIsland(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, alpha: number, variant: number, time: number) {
  if (alpha <= .01 || y < -180 || y > 1150) return;
  if (islandAsset?.complete && islandAsset.naturalWidth) {
    ctx.save(); ctx.globalAlpha = alpha;
    const bob = Math.sin(time * .0007 + variant * 1.7) * (1.5 + w * .012);
    const size = w * 1.42;
    ctx.drawImage(islandAsset, x - size / 2, y - size * .32 + bob, size, size);
    ctx.restore(); return;
  }
  ctx.save(); ctx.globalAlpha = alpha;
  const topH = w * .17, rockH = w * .5;
  // سایهٔ مه‌آلود زیر جزیره
  const shadow = ctx.createRadialGradient(x, y + rockH * .45, 2, x, y + rockH * .45, w * .7);
  shadow.addColorStop(0, 'rgba(25,20,78,.4)'); shadow.addColorStop(1, 'rgba(25,20,78,0)');
  ctx.fillStyle = shadow; ctx.beginPath(); ctx.ellipse(x, y + rockH * .4, w * .7, rockH * .55, 0, 0, TAU); ctx.fill();
  // بدنهٔ سنگی معلق
  ctx.beginPath(); ctx.moveTo(x - w * .48, y); ctx.quadraticCurveTo(x, y + topH * .2, x + w * .48, y);
  ctx.lineTo(x + w * .31, y + rockH * .55); ctx.lineTo(x + w * .08, y + rockH); ctx.lineTo(x - w * .13, y + rockH * .72); ctx.lineTo(x - w * .37, y + rockH * .48); ctx.closePath();
  const stone = ctx.createLinearGradient(x - w * .4, y, x + w * .3, y + rockH);
  stone.addColorStop(0, '#6d65ad'); stone.addColorStop(.48, '#34315f'); stone.addColorStop(1, '#151735');
  ctx.fillStyle = stone; ctx.fill();
  ctx.strokeStyle = 'rgba(184,155,255,.38)'; ctx.lineWidth = Math.max(1, w * .012); ctx.stroke();
  // چمن و لبهٔ بالایی
  ctx.beginPath(); ctx.ellipse(x, y, w * .5, topH * .48, 0, 0, TAU);
  const grass = ctx.createLinearGradient(0, y - topH, 0, y + topH);
  grass.addColorStop(0, '#8fcf8c'); grass.addColorStop(.55, '#3c8b72'); grass.addColorStop(1, '#1d4b59');
  ctx.fillStyle = grass; ctx.fill();
  ctx.strokeStyle = 'rgba(210,255,180,.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  // قلعهٔ کوچک: برجک‌ها و سقف‌های آبی
  const scale = w / 100, base = y - topH * .35;
  const towers = variant % 2 ? [-.22, .05, .28] : [-.16, .17];
  towers.forEach((off, i) => {
    const tw = 15 * scale * (i === 1 ? 1.15 : 1), th = (22 + (i % 2) * 9) * scale;
    const tx = x + w * off;
    ctx.fillStyle = '#8a79c8'; ctx.fillRect(tx - tw / 2, base - th, tw, th);
    ctx.fillStyle = '#293d87'; ctx.beginPath(); ctx.moveTo(tx - tw * .72, base - th); ctx.lineTo(tx, base - th - 15 * scale); ctx.lineTo(tx + tw * .72, base - th); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,100,.95)'; ctx.shadowColor = '#ffb84e'; ctx.shadowBlur = 7 * scale;
    ctx.fillRect(tx - 2 * scale, base - th + 7 * scale, 4 * scale, 7 * scale); ctx.shadowBlur = 0;
  });
  // چراغ‌های کوچک و آبشار در بعضی جزیره‌ها
  if (variant % 3 === 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(80,205,255,.55)'; ctx.lineWidth = 2 * scale;
    ctx.beginPath(); ctx.moveTo(x + w * .32, y + topH * .1); ctx.quadraticCurveTo(x + w * .42, y + rockH * .45, x + w * .3, y + rockH * .72); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

const loadSprite = (src: string) => {
  if (typeof Image === 'undefined') return null;
  const image = new Image(); image.src = src; return image;
};
const grassAsset = loadSprite('/fantasy/foreground-grass.png');
const cloudFarAsset = loadSprite('/fantasy/clouds-far.png');
const cloudNearAsset = loadSprite('/fantasy/clouds-near.png');
const islandAsset = loadSprite('/fantasy/floating-castle-island.png');
const planetBlueAsset = loadSprite('/fantasy/planet-blue.png');
const planetVioletAsset = loadSprite('/fantasy/planet-violet.png');
const planetAmberAsset = loadSprite('/fantasy/planet-amber.png');

function drawEnvironment(ctx: CanvasRenderingContext2D, g: Game, time: number) {
  const H = g.H, a = g.alt;
  const skyWorld = 1 - smooth(clamp01((a - 24) / 15));
  const cloudWorld = 1 - smooth(clamp01((a - 34) / 18));
  const orbitWorld = smooth(clamp01((a - 35) / 14));
  const spaceWorld = smooth(clamp01((a - 54) / 18));

  // جزیره‌ها در مختصات دنیای خودشان هستند؛ هر عمق ضریب دوربین جدا دارد.
  const islandSets = [
    { levels: [3, 10, 17, 25, 33, 41], par: .16, alpha: .58, w: 58 },
    { levels: [6, 14, 22, 30, 38, 46], par: .38, alpha: .82, w: 82 },
    { levels: [9, 19, 29, 39], par: .68, alpha: .95, w: 116 },
  ];
  islandSets.forEach((set, si) => set.levels.forEach((level, i) => {
    const worldY = g.baseY - level * STEP;
    const sy = worldY + g.cam * set.par;
    const side = (i + si) % 2 ? 1 : -1;
    const x = W * (side < 0 ? .12 + (i % 2) * .05 : .88 - (i % 2) * .05);
    drawFloatingIsland(ctx, x, sy, set.w + (i % 3) * 9, skyWorld * set.alpha, i + si, time);
  }));

  // ابرهای نزدیک، میانی و دور؛ اختلاف parallax عمق صعود را می‌سازد.
  for (let i = 0; i < 8; i++) {
    const level = 4 + i * 5;
    const worldY = g.baseY - level * STEP;
    const par = i % 3 === 0 ? .28 : i % 3 === 1 ? .48 : .66;
    const sy = worldY + g.cam * par;
    const x = (i % 2 ? W * .76 : W * .24) + Math.sin(time * .00018 + i) * 8;
    drawCloudBank(ctx, x, sy, W * (i % 3 === 0 ? 1.15 : .86), cloudWorld * (i % 3 === 0 ? .72 : .5), i % 2);
  }
  // ابرهای پایینِ پیش‌زمینه، در آغاز بازی نزدیک دوربین دیده می‌شوند.
  drawCloudBank(ctx, W * .04, H * .82 + g.cam * .72, W * 1.1, cloudWorld * .7, 1);
  drawCloudBank(ctx, W * .98, H * .88 + g.cam * .82, W * 1.0, cloudWorld * .68, 0);

  // لبهٔ افق و سیاره‌های دورتر در فضای بیرونی
  if (orbitWorld > .01) {
    ctx.save(); ctx.globalAlpha = orbitWorld * .72;
    for (let i = 0; i < 4; i++) {
      const x = (i * 113 + 36) % W, y = ((i * 177 + g.cam * (.05 + i * .015)) % (H + 100)) - 50;
      drawCloudBank(ctx, x, y, 70 + i * 18, .45, i % 2);
    }
    ctx.restore();
  }
  if (spaceWorld > .01) {
    for (let i = 0; i < 7; i++) {
      const x = hash(i + 300) * W;
      const y = (((hash(i + 400) * H + g.cam * (.04 + i * .009)) % H) + H) % H;
      drawPlanet(ctx, x, y, 5 + hash(i + 500) * 12, '#b8d7ff', '#273c85', spaceWorld * .72, time, i % 3 === 0);
    }
  }

  // زمین چمنی نزدیک‌ترین لایه؛ در ارتفاع گرفتن از قاب خارج می‌شود.
  const groundAlpha = 1 - smooth(clamp01((a - 5) / 8));
  if (grassAsset?.complete && grassAsset.naturalWidth && groundAlpha > .01) {
    ctx.save(); ctx.globalAlpha = groundAlpha;
    const w = W * 1.22, h = w * grassAsset.height / grassAsset.width;
    const y = g.baseY + 22 + g.cam * 1.12;
    ctx.drawImage(grassAsset, (W - w) / 2, y - h * .38, w, h);
    ctx.restore();
  }
}

// تصویر سکو مستقل است: public/fantasy/stone-platform.png
// می‌توانید همین فایل را با PNG دلخواه و با همین نام جایگزین کنید.
const stonePlatformAsset = loadSprite('/fantasy/stone-platform.png');

function drawFloor(ctx: CanvasRenderingContext2D, g: Game, _time: number) {
  // سکو و اولین آجر در مختصات یکسان جهانی هستند و با دوربین حرکت می‌کنند.
  if (!stonePlatformAsset?.complete || !stonePlatformAsset.naturalWidth) return;
  const w = 292;
  const h = w * stonePlatformAsset.naturalHeight / stonePlatformAsset.naturalWidth;
  // لبهٔ بالایی سکو دقیقاً زیر سطح زیرین آجر پایه قرار می‌گیرد.
  // در تصویر مربعی، سطح سنگ در حدود ۳۸٪ ارتفاع تصویر قرار دارد.
  const firstBlockBottom = g.baseY + BLOCK_H / 2 + g.cam;
  const x = (W - w) / 2;
  const y = firstBlockBottom - h * 0.38 + 2;
  if (y > g.H + 50 || y + h < -50) return;
  ctx.drawImage(stonePlatformAsset, x, y, w, h);
}

function drawGauge(ctx: CanvasRenderingContext2D, g: Game) {
  const cx = W / 2, cy = g.H - 10, R = 40;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.globalAlpha = 0.85;
  const seg = (u0: number, u1: number, c: string) => { ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * (1 + u0), Math.PI * (1 + u1)); ctx.strokeStyle = c; ctx.stroke(); };
  seg(0, 0.18, 'rgba(255,60,110,.85)'); seg(0.2, 0.34, 'rgba(255,190,70,.8)'); seg(0.36, 0.64, 'rgba(70,255,190,.8)');
  seg(0.66, 0.8, 'rgba(255,190,70,.8)'); seg(0.82, 1, 'rgba(255,60,110,.85)');
  const u = clamp(0.5 + g.sway.th / (2 * THETA_MAX), 0, 1), a = Math.PI * (1 + u);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.shadowColor = '#fff'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4)); ctx.stroke();
  const ut = 0.5 + g.tilt * 0.45, ta = Math.PI * (1 + ut);
  ctx.shadowColor = '#19f3ff'; ctx.shadowBlur = 12; ctx.fillStyle = '#19f3ff';
  ctx.beginPath(); ctx.arc(cx + Math.cos(ta) * (R + 9), cy + Math.sin(ta) * (R + 9), 3.6, 0, TAU); ctx.fill();
  ctx.restore();
}

function fourStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
}

/** پرتوی نرم: بیضی کشیده با محو شدن کامل از همهٔ طرف‌ها، بالا و پایین و کناره‌ها */
function softBeam(ctx: CanvasRenderingContext2D, x: number, yBase: number, w: number, h: number, hue: number, a: number, light = 78) {
  ctx.save();
  ctx.translate(x, yBase - h * 0.42);
  ctx.scale(w / 2, h / 2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `hsla(${hue},100%,${light}%,${a})`);
  g.addColorStop(0.35, `hsla(${hue},100%,${light - 8}%,${a * 0.5})`);
  g.addColorStop(1, `hsla(${hue},100%,65%,0)`);
  ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** نور فرود دقیق: ستون نور کوتاه، فلر افقی و جرقه‌های ستاره‌ای. کوتاه می‌مونه ولی پرنوره */
function drawBurst(ctx: CanvasRenderingContext2D, g: Game, b: Game['bursts'][number]) {
  const t = 1 - b.life / b.max, a = 1 - t;
  const x = b.x + swayAt(g, b.y), y = b.y + g.cam - BLOCK_H / 2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ph = (170 + 130 * b.power) * (0.35 + 0.65 * Math.min(1, t * 4));
  softBeam(ctx, x, y, b.w * (0.62 - 0.25 * t), ph, b.hue, 0.5 * a, 76);
  softBeam(ctx, x, y, b.w * (0.22 - 0.1 * t), ph * 1.1, b.hue, 0.75 * a, 92);
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.16);
  const fr = 95 * (0.6 + b.power * 0.5) * (0.5 + t * 0.9);
  const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, fr);
  fg.addColorStop(0, `hsla(${b.hue},100%,92%,${0.8 * a})`); fg.addColorStop(1, `hsla(${b.hue},100%,65%,0)`);
  ctx.fillStyle = fg; ctx.fillRect(-fr, -fr, fr * 2, fr * 2);
  ctx.restore();
  for (let k = 0; k < 8; k++) {
    const ang = -Math.PI / 2 + (k - 3.5) * 0.4 + (hash(k) - 0.5) * 0.2, dist = (30 + hash(k + 1) * 80) * (0.25 + t * 1.1) * (0.7 + 0.3 * b.power);
    ctx.fillStyle = `hsla(${(b.hue + hash(k + 3) * 50) % 360},100%,${78 + hash(k) * 14}%,${a})`;
    fourStar(ctx, x + Math.cos(ang) * dist, y + Math.sin(ang) * dist * 0.9, (2.5 + 5 * hash(k + 5)) * (0.3 + a * 0.9));
  }
  ctx.restore();
}

export function paint(ctx: CanvasRenderingContext2D, g: Game, time: number, scale: number) {
  const H = g.H, cam = g.cam;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawSky(ctx, g, time);
  drawEnvironment(ctx, g, time);
  drawFloor(ctx, g, time);

  // برج: بلوک پایه صاف، بالاتر ها بیشتر خم می‌شن (هیچ چرخش یکپارچه‌ای وجود نداره)
  const n = g.blocks.length, latest = g.blocks[n - 1];
  const yTop = g.baseY - (n - 1) * STEP, topOff = swayAt(g, yTop) + latest.ox;
  const slopeAt = (wy: number) => (swayAt(g, wy - 10) - swayAt(g, wy + 10)) / 20;
  const myY = g.baseY - n * STEP + cam;
  if (g.mode !== 'over') { // خطوط راهنمای لبه‌ها
    const strong = !!g.tut && g.tut.step <= 1;
    ctx.save();
    ctx.setLineDash([4, 7]);
    ctx.strokeStyle = strong ? `hsla(${latest.hue},100%,75%,.65)` : `hsla(${latest.hue},100%,70%,.2)`;
    ctx.lineWidth = strong ? 1.6 : 1;
    ctx.beginPath();
    for (const e of [latest.x, latest.x + latest.width]) { ctx.moveTo(e + topOff, myY - 20); ctx.lineTo(e + topOff, yTop + cam - 15); }
    ctx.stroke();
    ctx.restore();
  }
  for (let i = 0; i < n; i++) {
    const b = g.blocks[i], wy = g.baseY - i * STEP, cy = wy + cam;
    if (cy < -70 || cy > H + 70) continue;
    slab(ctx, b.x + b.width / 2 + swayAt(g, wy) + b.ox, cy, b.width, b.hue, { sx: 1 + b.j * 0.55, sy: 1 - b.j, skew: -slopeAt(wy) - g.sway.bend * 2.5, glow: b.glow + (i === n - 1 ? 0.25 : 0) });
  }
  const m = g.mover;
  if (g.mode !== 'over') {
    const mx = m.x + m.width / 2 + topOff, sk = m.skew * 2 - slopeAt(yTop);
    for (let k = 2; k >= 1; k--) slab(ctx, mx - m.dir * k * g.speed * 3.2, myY, m.width, m.hue, { alpha: 0.1 / k, skew: sk });
    slab(ctx, mx, myY, m.width, m.hue, { skew: sk, glow: 0.7 });
  }
  for (const r of g.rings) {
    const k = 1 - r.life / r.max;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `hsla(${r.hue},100%,72%,${(1 - k) * 0.8})`; ctx.lineWidth = 3 * (1 - k) + 1;
    ctx.beginPath(); ctx.ellipse(r.x + swayAt(g, r.y), r.y + cam, r.r * (0.4 + k * 0.7), 10 + k * 16, 0, 0, TAU); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const b of g.bodies) {
    const j = b.jelly;
    const sy = b.y + cam;
    if (sy < -90 || sy > H + 90) continue;
    if (b.delay > 0) { slab(ctx, b.x, b.y + cam, b.w, b.hue); continue; }
    ctx.save(); ctx.translate(b.x, b.y + cam); ctx.rotate(b.a); ctx.translate(-b.x, -(b.y + cam));
    if (j) {
      const stretch = j.phase === 1 ? clamp(b.vy * 0.0006, 0, 0.18) : 0;
      slab(ctx, b.x, b.y + cam, b.w, b.hue, { sx: 1 + j.j * 0.5 - stretch * 0.4, sy: 1 - j.j * 0.9 + stretch, skew: j.s * j.j * 0.5, alpha: 0.95, glow: 0.3 });
    } else slab(ctx, b.x, b.y + cam, b.w, b.hue, { alpha: 0.92 });
    ctx.restore();
  }
  for (const b of g.bursts) drawBurst(ctx, g, b);
  ctx.globalCompositeOperation = 'lighter';
  for (const p of g.particles) {
    const k = clamp01(p.life / p.max);
    ctx.fillStyle = `hsla(${p.hue},100%,72%,${k})`;
    ctx.beginPath(); ctx.arc(p.x + swayAt(g, p.y), p.y + cam, p.size * k + 0.4, 0, TAU); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  if (g.beam > 0) { // پرتوی نور در تغییر فصل: نرم، کوتاه و پرنور
    const bx = latest.x + latest.width / 2 + topOff, a = g.beam;
    ctx.globalCompositeOperation = 'lighter';
    softBeam(ctx, bx, myY, 150 + 60 * (1 - a), H * 0.95, 48, 0.5 * a, 80);
    softBeam(ctx, bx, myY, 46, H * 0.95, 50, 0.7 * a, 92);
    ctx.globalCompositeOperation = 'source-over';
  }

  // نورین: ژله‌ای و معلق بالای برج
  const mood: NoriMood = g.collapse ? 'sleepy' : g.danger > 0.6 ? 'worried' : g.joy > 0 ? 'joy' : 'happy';
  ctx.save(); ctx.translate(0, cam);
  drawNori(ctx, g.nori, 15, mood, g.collapse ? 0.55 : clamp01(0.7 + g.alt / 90 + (g.joy > 0 ? 0.2 : 0)));
  ctx.restore();

  // پیام‌های روی صفحه
  ctx.textAlign = 'center';
  for (const p of g.popups) {
    const k = p.life / p.max, big = !!p.sub;
    ctx.globalAlpha = clamp01(Math.min(k * 2.2, (1 - k) * 6 + 0.2));
    ctx.fillStyle = `hsl(${p.hue},100%,${big ? 82 : 72}%)`; ctx.shadowColor = `hsl(${p.hue},100%,60%)`; ctx.shadowBlur = 16;
    ctx.font = `800 ${big ? 30 : 20}px "Vazirmatn Variable", system-ui, sans-serif`;
    const y = p.screen ? p.y : p.y + cam - (1 - k) * 34;
    ctx.fillText(p.text, W / 2, y);
    if (p.sub) { ctx.shadowBlur = 8; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 14px "Vazirmatn Variable", system-ui, sans-serif'; ctx.fillText(p.sub, W / 2, y + 28); }
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = 1;

  if (g.danger > 0.45) { // هاشور قرمز لبه‌ها وقتی برج داره می‌ریزه
    const a = clamp01((g.danger - 0.45) / 0.55) * (0.55 + 0.15 * Math.sin(time * 0.02));
    const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, H * 0.78);
    v.addColorStop(0, 'rgba(255,40,90,0)'); v.addColorStop(1, `rgba(255,40,90,${a})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  if (g.flash > 0) { ctx.fillStyle = `rgba(255,248,220,${Math.min(0.25, g.flash)})`; ctx.fillRect(0, 0, W, H); }
  if (g.swayOn && g.mode !== 'over') drawGauge(ctx, g);
  ctx.restore();
  const fade = ctx.createLinearGradient(0, 0, 0, 150);
  fade.addColorStop(0, 'rgba(8,8,30,.9)'); fade.addColorStop(1, 'rgba(8,8,30,0)');
  ctx.fillStyle = fade; ctx.fillRect(0, 0, W, 150);
}
