// موتور صوتی بازی — همه‌چیز زنده با Web Audio ساخته میشه (بدون فایل صوتی)
// موسیقی: پد + بیس + آرپژ + درامز نرم که با پیشرفت بازی پرانرژی‌تر میشه
// افکت‌ها: زنگ‌های FM، جرقه‌ها، ضربه‌ها و ...

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

// پنتاتونیک لا مینور — هر نت دقیق روی بقیه می‌شینه
const SCALE = [69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];

const BPM = 104;
const STEP = 60 / BPM / 4; // یک شانزدهم
const LOOKAHEAD = 0.16;

type Chord = { bass: number; pad: number[] };
const CHORDS: Chord[] = [
  { bass: 45, pad: [57, 60, 64, 67] }, // Am
  { bass: 41, pad: [57, 60, 64, 65] }, // Fmaj7
  { bass: 48, pad: [55, 60, 64, 67] }, // C
  { bass: 43, pad: [55, 59, 62, 69] }, // G6
];
const ARP_ORDER = [0, 1, 2, 3, 2, 1, 3, 2];

type Mood = 'menu' | 'play' | 'over';

interface ToneOpts {
  type?: OscillatorType;
  freq: number;
  slideTo?: number;
  t: number;
  dur: number;
  vol: number;
  attack?: number;
  bus: AudioNode;
  rev?: number;
  del?: number;
  lp?: number;
  lpTo?: number;
  detune?: number;
}

class AudioEngine {
  ctx: AudioContext | null = null;
  musicOn = true;
  sfxOn = true;

  private master!: GainNode;
  private musicGain!: GainNode;
  private musicFilter!: BiquadFilterNode;
  private sfxGain!: GainNode;
  private reverbIn!: GainNode;
  private delayIn!: GainNode;
  private noise!: AudioBuffer;

  private timer: number | undefined;
  private nextTime = 0;
  private step = 0;
  private mood: Mood = 'menu';
  private score = 0;
  private lastLevel = 0;

  /* ───────── راه‌اندازی ───────── */
  unlock() {
    if (!this.ctx) this.init();
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state !== 'running') void ctx.resume();
    this.startMusic();
  }

  private init() {
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctor();
      this.ctx = ctx;

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 4; comp.attack.value = 0.006; comp.release.value = 0.2;
      this.master = ctx.createGain(); this.master.gain.value = 0.9;
      this.master.connect(comp); comp.connect(ctx.destination);

      this.musicFilter = ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass'; this.musicFilter.frequency.value = 1100; this.musicFilter.Q.value = 0.5;
      this.musicGain = ctx.createGain(); this.musicGain.gain.value = this.musicOn ? 0.55 : 0;
      this.musicFilter.connect(this.musicGain); this.musicGain.connect(this.master);

      this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = this.sfxOn ? 1 : 0;
      this.sfxGain.connect(this.master);

      // ریورب (پژواک فضایی) ساختگی
      const len = Math.floor(ctx.sampleRate * 2.2);
      const impulse = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = impulse.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
      }
      const conv = ctx.createConvolver(); conv.buffer = impulse;
      this.reverbIn = ctx.createGain(); this.reverbIn.gain.value = 0.7;
      const revOut = ctx.createGain(); revOut.gain.value = 0.5;
      this.reverbIn.connect(conv); conv.connect(revOut); revOut.connect(this.master);

      // دیلی نقطه‌دار
      const delay = ctx.createDelay(1.5); delay.delayTime.value = STEP * 3;
      const fb = ctx.createGain(); fb.gain.value = 0.36;
      const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
      this.delayIn = ctx.createGain(); this.delayIn.gain.value = 0.6;
      this.delayIn.connect(delay); delay.connect(dlp); dlp.connect(fb); fb.connect(delay);
      dlp.connect(this.master);

      // نویز سفید
      const nl = ctx.sampleRate;
      this.noise = ctx.createBuffer(1, nl, ctx.sampleRate);
      const nd = this.noise.getChannelData(0);
      for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1;

      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else void this.ctx.resume();
      });
    } catch { this.ctx = null; }
  }

  /* ───────── تنظیمات ───────── */
  setMusic(on: boolean) {
    this.musicOn = on;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(on ? this.moodVolume() : 0, now, 0.15);
    if (on) this.startMusic(); else this.stopMusic();
  }

  setSfx(on: boolean) {
    this.sfxOn = on;
    if (!this.ctx) return;
    this.sfxGain.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05);
  }

  private moodVolume() { return this.mood === 'over' ? 0.28 : 0.55; }

  setMood(mood: Mood) {
    this.mood = mood;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const cutoff = mood === 'play' ? 7500 : mood === 'over' ? 650 : 1400;
    this.musicFilter.frequency.cancelScheduledValues(now);
    this.musicFilter.frequency.setTargetAtTime(cutoff, now, 0.35);
    if (this.musicOn) {
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this.moodVolume(), now, 0.3);
    }
  }

  setScore(score: number) { this.score = score; }

  private level() {
    if (this.mood !== 'play') return 0;
    return 1 + (this.score >= 8 ? 1 : 0) + (this.score >= 22 ? 1 : 0);
  }

  /* ───────── موسیقی ───────── */
  private startMusic() {
    if (!this.ctx || !this.musicOn || this.timer !== undefined) return;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.step = 0;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  private stopMusic() {
    if (this.timer !== undefined) { clearInterval(this.timer); this.timer = undefined; }
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % 64;
    }
  }

  private playStep(s: number, t: number) {
    const bar = Math.floor(s / 16);
    const i = s % 16;
    const chord = CHORDS[bar];
    const lv = this.level();
    const mus = this.musicFilter;

    if (i === 0) {
      for (const n of chord.pad) {
        for (const d of [-9, 9]) {
          this.tone({ type: 'sawtooth', freq: mtof(n), t, dur: STEP * 16, attack: 0.7, vol: 0.022, bus: mus, rev: 0.5, lp: 1000, lpTo: 1700, detune: d });
        }
      }
    }

    // بیس
    if (lv >= 1 || i === 0) {
      const hits = lv >= 2 ? [0, 3, 6, 10, 12] : [0, 6, 10];
      if (hits.includes(i)) {
        this.tone({ type: 'sine', freq: mtof(chord.bass), t, dur: STEP * (i === 0 ? 4 : 2.2), vol: lv === 0 ? 0.16 : 0.24, attack: 0.01, bus: mus });
        if (lv >= 2) this.tone({ type: 'triangle', freq: mtof(chord.bass + 12), t, dur: STEP * 1.5, vol: 0.05, attack: 0.01, bus: mus, lp: 900 });
      }
    }

    // درام
    if (lv >= 1) {
      if (lv === 1 ? (i === 0 || i === 8) : i % 4 === 0) this.kick(t, lv >= 2 ? 0.8 : 0.6);
      if (i % 4 === 2) this.hat(t, 0.08, 0.035, 7500);
      if (lv >= 2 && i % 2 === 1) this.hat(t, 0.035, 0.022, 9500);
      if (lv >= 2 && (i === 4 || i === 12)) this.clap(t);
      if (lv >= 3 && i === 14) this.hat(t, 0.16, 0.06, 6500);
    }

    // آرپژ درخشان
    const arpOn = lv === 0 ? i % 4 === 0 : lv === 1 ? i % 2 === 0 : true;
    if (arpOn) {
      const k = ARP_ORDER[(lv === 0 ? i / 4 : i) % 8];
      let note = chord.pad[k] + 12;
      if (lv >= 3 && i % 8 === 7) note += 12;
      const vol = lv === 0 ? 0.05 : lv === 1 ? 0.07 : 0.085;
      this.tone({ type: 'triangle', freq: mtof(note), t, dur: STEP * 2.6, vol, attack: 0.004, bus: mus, rev: 0.35, del: 0.45, lp: 4200, lpTo: 900 });
      this.tone({ type: 'sine', freq: mtof(note + 12), t, dur: STEP * 1.2, vol: vol * 0.35, attack: 0.002, bus: mus, rev: 0.4, del: 0.3 });
    }

    // ملودی بالا روی هر بار آخر (فقط پرانرژی)
    if (lv >= 3 && bar % 2 === 1 && (i === 0 || i === 6 || i === 10)) {
      const n = SCALE[[4, 5, 3][[0, 6, 10].indexOf(i)] + (bar === 3 ? 1 : 0)];
      this.tone({ type: 'square', freq: mtof(n), t, dur: STEP * 3, vol: 0.03, attack: 0.01, bus: mus, rev: 0.5, del: 0.5, lp: 2400 });
    }
  }

  /* ───────── ابزارهای صدا ───────── */
  private tone(o: ToneOpts) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.freq, o.t);
    if (o.slideTo) osc.frequency.exponentialRampToValueAtTime(o.slideTo, o.t + o.dur);
    if (o.detune) osc.detune.value = o.detune;
    const a = o.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, o.t);
    g.gain.linearRampToValueAtTime(o.vol, o.t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, o.t + o.dur);
    let node: AudioNode = osc;
    if (o.lp) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(o.lp, o.t);
      if (o.lpTo) f.frequency.exponentialRampToValueAtTime(o.lpTo, o.t + o.dur);
      osc.connect(f); node = f;
    }
    node.connect(g);
    this.out(g, o.bus, o.rev, o.del);
    osc.start(o.t); osc.stop(o.t + o.dur + 0.05);
  }

  private out(node: AudioNode, bus: AudioNode, rev = 0, del = 0) {
    const ctx = this.ctx!;
    node.connect(bus);
    if (rev > 0) { const r = ctx.createGain(); r.gain.value = rev; node.connect(r); r.connect(this.reverbIn); }
    if (del > 0) { const d = ctx.createGain(); d.gain.value = del; node.connect(d); d.connect(this.delayIn); }
  }

  private noiseHit(t: number, dur: number, vol: number, type: BiquadFilterType, f0: number, f1: number, bus: AudioNode, rev = 0, q = 0.8) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g);
    this.out(g, bus, rev);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  private kick(t: number, vol: number) {
    this.tone({ type: 'sine', freq: 150, slideTo: 42, t, dur: 0.22, vol: vol * 0.7, attack: 0.002, bus: this.musicFilter });
    this.noiseHit(t, 0.02, vol * 0.12, 'highpass', 2500, 3000, this.musicFilter);
  }
  private hat(t: number, dur: number, vol: number, f: number) { this.noiseHit(t, dur, vol, 'highpass', f, f, this.musicFilter, 0.1, 0.5); }
  private clap(t: number) {
    for (const d of [0, 0.012, 0.026]) this.noiseHit(t + d, 0.09, 0.06, 'bandpass', 1700, 1500, this.musicFilter, 0.35, 1.1);
  }

  private bell(freq: number, t: number, vol: number, dur = 1.1, rev = 0.5) {
    const ctx = this.ctx!;
    const car = ctx.createOscillator(); car.type = 'sine'; car.frequency.value = freq;
    const mod = ctx.createOscillator(); mod.type = 'sine'; mod.frequency.value = freq * 3.01;
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(freq * 1.8, t);
    mg.gain.exponentialRampToValueAtTime(freq * 0.05, t + dur * 0.6);
    mod.connect(mg); mg.connect(car.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    car.connect(g);
    this.out(g, this.sfxGain, rev, rev * 0.5);
    car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
  }

  /* ───────── افکت‌ها ───────── */
  private ready() { if (!this.ctx) return null; if (this.ctx.state === 'suspended') void this.ctx.resume(); return this.ctx.currentTime; }

  click() {
    const t = this.ready(); if (t === null) return;
    this.tone({ type: 'sine', freq: 900, slideTo: 500, t, dur: 0.05, vol: 0.12, attack: 0.002, bus: this.sfxGain });
  }

  start() {
    const t = this.ready(); if (t === null) return;
    this.noiseHit(t, 0.5, 0.13, 'bandpass', 300, 6000, this.sfxGain, 0.4, 1.5);
    this.tone({ type: 'sawtooth', freq: 120, slideTo: 720, t, dur: 0.5, vol: 0.06, attack: 0.05, bus: this.sfxGain, rev: 0.3, lp: 1500, lpTo: 5000 });
    this.bell(mtof(81), t + 0.46, 0.16, 1.2, 0.6);
    this.bell(mtof(88), t + 0.5, 0.09, 1.4, 0.7);
  }

  /** فرود معمولی */
  place(floor: number) {
    const t = this.ready(); if (t === null) return;
    this.thock(t, 0.3);
    this.bell(mtof(SCALE[floor % 6] - 12), t, 0.11, 0.7, 0.35);
  }

  /** فرود دقیق — هر چه پیاپی‌تر، نت بالاتر و پرجرقه‌تر */
  perfect(combo: number) {
    const t = this.ready(); if (t === null) return;
    const idx = Math.min(combo - 1, SCALE.length - 1);
    const n = SCALE[idx];
    this.thock(t, 0.26);
    this.bell(mtof(n), t, 0.2, 1.3, 0.6);
    this.bell(mtof(n + 12), t + 0.045, 0.09, 1.2, 0.7);
    this.noiseHit(t, 0.35, 0.05, 'highpass', 6000, 12000, this.sfxGain, 0.5, 0.6);
    if (combo >= 3) {
      [4, 7, 12].forEach((o, k) => this.bell(mtof(n + o + 12), t + 0.07 + k * 0.06, 0.07, 1, 0.7));
    }
  }

  /** بریده شدن لبه */
  cut() {
    const t = this.ready(); if (t === null) return;
    this.noiseHit(t, 0.22, 0.11, 'bandpass', 3500, 500, this.sfxGain, 0.2, 1.2);
    this.tone({ type: 'triangle', freq: 330, slideTo: 140, t, dur: 0.2, vol: 0.09, attack: 0.003, bus: this.sfxGain, rev: 0.2 });
  }

  /** هر ۱۰ طبقه */
  milestone() {
    const t = this.ready(); if (t === null) return;
    [69, 72, 76, 81, 84, 88].forEach((n, k) => this.bell(mtof(n), t + 0.12 + k * 0.065, 0.13, 1.4, 0.7));
    this.noiseHit(t + 0.1, 0.6, 0.06, 'bandpass', 800, 9000, this.sfxGain, 0.5, 1);
  }

  /** باخت */
  over() {
    const t = this.ready(); if (t === null) return;
    this.tone({ type: 'sine', freq: 110, slideTo: 32, t, dur: 1.1, vol: 0.55, attack: 0.005, bus: this.sfxGain });
    this.tone({ type: 'sawtooth', freq: 520, slideTo: 60, t, dur: 0.9, vol: 0.1, attack: 0.01, bus: this.sfxGain, rev: 0.4, lp: 2200, lpTo: 150 });
    this.noiseHit(t, 0.5, 0.18, 'lowpass', 4000, 150, this.sfxGain, 0.4, 0.7);
    [76, 72, 69, 64].forEach((n, k) => this.bell(mtof(n), t + 0.18 + k * 0.17, 0.11, 1.6, 0.8));
  }

  /** هشدار: برج داره از تعادل خارج میشه (جیرجیر چوب + زنگ پایین) */
  warn() {
    const t = this.ready(); if (t === null) return;
    this.tone({ type: 'sawtooth', freq: 95, slideTo: 62, t, dur: 0.42, vol: 0.05, attack: 0.06, bus: this.sfxGain, lp: 520, lpTo: 260 });
    this.noiseHit(t, 0.3, 0.05, 'bandpass', 700, 260, this.sfxGain, 0.1, 3);
    this.bell(mtof(57), t + 0.05, 0.07, 0.9, 0.5);
  }

  /** نجات: برج از لبهٔ ریزش برگشت */
  rescue() {
    const t = this.ready(); if (t === null) return;
    [76, 81, 88].forEach((n, k) => this.bell(mtof(n), t + k * 0.07, 0.12, 1.2, 0.7));
    this.noiseHit(t, 0.35, 0.05, 'highpass', 5000, 11000, this.sfxGain, 0.4, 0.6);
  }

  /** ملودی جعبه‌موزیکی آروم */
  love() {
    const t = this.ready(); if (t === null) return;
    const mel = [76, 79, 84, 83, 79, 81, 79, 76, 74, 79, 83, 86, 84, 83, 79, 84];
    mel.forEach((n, k) => this.bell(mtof(n), t + 0.15 + k * 0.26, 0.1, 1.8, 0.9));
    [52, 57, 48, 55].forEach((n, k) => this.tone({ type: 'sine', freq: mtof(n), t: t + 0.1 + k * 1.04, dur: 1.6, vol: 0.12, attack: 0.05, bus: this.sfxGain, rev: 0.4 }));
  }

  private thock(t: number, vol: number) {
    this.tone({ type: 'sine', freq: 210, slideTo: 70, t, dur: 0.1, vol, attack: 0.002, bus: this.sfxGain });
    this.noiseHit(t, 0.03, 0.09, 'highpass', 3500, 4000, this.sfxGain);
  }
}

export const audio = new AudioEngine();
export { type Mood };
