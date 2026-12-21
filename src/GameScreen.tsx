import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Crosshair, GraduationCap, Home, Pause, Play, RotateCcw, Trophy } from 'lucide-react';
import { audio } from './audio';
import { haptics } from './haptics';
import { Nori } from './Nori';
import type { Run, Stats } from './stats';
import { Toggles, type Prefs } from './Toggles';
import { W, digits } from './game/config';
import { advanceTut, createGame, dropBlock, stepGame } from './game/engine';
import { paint } from './game/render';
import { CHAPTERS } from './game/story';
import { tilt } from './game/tilt';
import type { Game, GameEvent } from './game/types';

type Props = { stats: Stats; prefs: Prefs; onToggle: (k: keyof Prefs) => void; onRunEnd: (run: Run) => void; onMenu: () => void; tutorial: boolean; onTutorialDone: () => void };
type UiMode = 'playing' | 'paused' | 'over';

const TUT = [
  { t: '۱. ضربه بزن', b: 'بلوک رو آهسته می‌بینی. وقتی روی برجه، روی صفحه ضربه بزن تا بیفته.' },
  { t: '۲. دقیق بنداز', b: 'هرچی دقیق‌تر بیفته، برج پهن‌تر می‌مونه و لبهٔ اضافه می‌ریزه. بین دو خط‌چین بنداز.' },
  { t: '۳. برج زنده‌ست', b: 'با باد تکون می‌خوره. جاذبه به سمتی می‌کشه که گوشی رو کج کنی؛ ببین گوشی چطور برج رو می‌کشه.' },
  { t: '۴. خودت امتحان کن', b: '' },
  { t: 'آماده‌ای؟', b: 'برج رو بالا ببر تا نورین به خونه‌ش برسه. هر چی بالاتر بری، باد تندتر می‌شه.' },
] as const;

function Phone({ r }: { r: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={r} className="mx-auto my-1 h-14 w-8 rounded-[10px] border-2 border-[#43e8d8] bg-[#43e8d8]/10 shadow-[0_0_14px_rgba(67,232,216,.5)]">
      <div className="mx-auto mt-1 h-1 w-3 rounded bg-[#43e8d8]/60" />
    </div>
  );
}

export default function GameScreen({ stats, prefs, onToggle, onRunEnd, onMenu, tutorial, onTutorialDone }: Props) {
  const areaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const scaleRef = useRef(2);
  const statsRef = useRef(stats); statsRef.current = stats;
  const prefsRef = useRef(prefs); prefsRef.current = prefs;
  const onRunEndRef = useRef(onRunEnd); onRunEndRef.current = onRunEnd;
  const floorsRef = useRef(1);
  const overTimer = useRef<number | undefined>(undefined);
  const tutorialProp = useRef(tutorial);

  const [mode, setMode] = useState<UiMode>('playing');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [floors, setFloors] = useState(1);
  const [chapter, setChapter] = useState(0);
  const [newRecord, setNewRecord] = useState(false);
  const [tutStep, setTutStep] = useState<number | null>(null);
  const [tutDir, setTutDir] = useState(1);
  const [sensorMsg, setSensorMsg] = useState(false);

  const finish = useCallback((g: Game) => {
    if (g.recorded || g.score <= 0 || g.tut) return false;
    g.recorded = true;
    const isRecord = g.score > statsRef.current.best;
    onRunEndRef.current({ score: g.score, floors: Math.max(0, floorsRef.current - 1), perfects: g.perfects, maxCombo: g.maxCombo });
    return isRecord;
  }, []);

  const begin = useCallback((withTutorial: boolean) => {
    const area = areaRef.current; const canvas = canvasRef.current;
    if (!area || !canvas) return;
    window.clearTimeout(overTimer.current);
    const rect = area.getBoundingClientRect();
    const H = Math.round(Math.min(900, Math.max(480, (W * rect.height) / Math.max(rect.width, 1))));
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    scaleRef.current = (rect.width / W) * dpr;
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round((rect.width * H / W) * dpr);
    tilt.start(); tilt.calibrate();
    gameRef.current = createGame(H, withTutorial);
    floorsRef.current = 1;
    setMode('playing'); setScore(0); setCombo(0); setFloors(1); setChapter(0); setNewRecord(false); setSensorMsg(false);
    setTutStep(withTutorial ? 0 : null);
    audio.unlock(); audio.setScore(0); audio.setMood('play'); audio.start();
    haptics.place();
  }, []);

  useLayoutEffect(() => { begin(tutorialProp.current); }, [begin]);

  const drop = useCallback(() => { const g = gameRef.current; if (g) dropBlock(g); }, []);

  const pause = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.mode !== 'playing' || g.collapse) return;
    g.mode = 'paused'; setMode('paused');
    audio.setMood('menu'); audio.click();
  }, []);

  const resume = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.mode !== 'paused') return;
    g.mode = 'playing'; setMode('playing');
    audio.setMood('play'); audio.click();
  }, []);

  const restart = useCallback(() => {
    const g = gameRef.current;
    if (g) finish(g);
    audio.click(); audio.start();
    begin(false);
  }, [begin, finish]);

  const replayTutorial = useCallback(() => {
    const g = gameRef.current;
    if (g) finish(g);
    audio.click();
    begin(true);
  }, [begin, finish]);

  const exit = useCallback(() => {
    const g = gameRef.current;
    if (g) finish(g);
    window.clearTimeout(overTimer.current);
    audio.setMood('menu'); audio.click();
    onMenu();
  }, [finish, onMenu]);

  const endTutorial = useCallback(() => {
    onTutorialDone();
    audio.click(); audio.start();
    begin(false);
    const g = gameRef.current;
    if (g) g.popups.push({ text: 'برو!', x: W / 2, y: g.H * 0.4, life: 1.2, max: 1.2, hue: 165, screen: true });
  }, [begin, onTutorialDone]);

  const continueTut = useCallback(() => {
    const g = gameRef.current;
    if (!g?.tut) return;
    audio.click();
    if (g.tut.step === 2) advanceTut(g, tilt.available || !window.matchMedia('(pointer: coarse)').matches ? 3 : 4);
    else if (g.tut.step === 3) advanceTut(g, 4);
  }, []);

  // لوپ بازی
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let frame = 0, last = 0, noted = false;

    const handle = (g: Game, e: GameEvent) => {
      switch (e.type) {
        case 'land':
          setScore(e.score); setCombo(e.combo); setFloors(e.floors); floorsRef.current = e.floors;
          audio.setScore(e.score);
          if (e.perfect) { audio.perfect(e.combo); haptics.perfect(); }
          else { audio.place(e.floors); haptics.place(); if (e.cut > 2) window.setTimeout(() => audio.cut(), 30); }
          break;
        case 'chapter': setChapter(e.index); audio.milestone(); haptics.milestone(); break;
        case 'milestone': window.setTimeout(() => { audio.milestone(); haptics.milestone(); }, 90); break;
        case 'warn': audio.warn(); haptics.warn(); break;
        case 'rescue': audio.rescue(); haptics.rescue(); break;
        case 'tut': setTutStep(e.step); setTutDir(g.tut?.dir ?? 1); if (e.step > 0) audio.click(); break;
        case 'collapse': {
          audio.over(); audio.setMood('over'); haptics.over();
          const rec = finish(g);
          setNewRecord(rec); setCombo(0);
          break;
        }
        case 'collapseEnd': overTimer.current = window.setTimeout(() => setMode('over'), 700); break;
      }
    };

    const tick = (time: number) => {
      const dt = last ? (time - last) / 1000 : 1 / 60;
      last = time;
      const g = gameRef.current;
      if (g) {
        if (g.mode !== 'paused') {
          const p = prefsRef.current;
          const canTilt = tilt.available || !coarse;
          const sway = p.tilt && (canTilt || g.time < 1.6);
          stepGame(g, dt, { tilt: sway ? tilt.read(dt) : 0, sway, canTilt });
          if (g.events.length) { const evs = g.events.splice(0); for (const e of evs) handle(g, e); }
          if (!noted && p.tilt && coarse && g.time > 1.6 && !tilt.available) { noted = true; setSensorMsg(true); }
          if (phoneRef.current && g.tut) phoneRef.current.style.transform = `rotate(${g.tilt * 30}deg)`;
        }
        paint(ctx, g, time, scaleRef.current);
      }
      frame = requestAnimationFrame(tick);
    };
    const visibility = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (document.hidden) pause(); else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', visibility);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange', visibility); };
  }, [pause, finish]);

  // اگه کاربر وسط بازی از صفحه بره، دور ثبت میشه
  useEffect(() => () => { window.clearTimeout(overTimer.current); const g = gameRef.current; if (g) finish(g); }, [finish]);

  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); drop(); }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        const g = gameRef.current;
        if (g?.mode === 'playing') pause(); else if (g?.mode === 'paused') resume();
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [drop, pause, resume]);

  useEffect(() => {
    const onBack = () => {
      const g = gameRef.current;
      if (g?.mode === 'playing' && !g.collapse) pause(); else exit();
    };
    window.addEventListener('nexubo:back', onBack);
    return () => window.removeEventListener('nexubo:back', onBack);
  }, [pause, exit]);

  const btn = 'flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[.06] px-4 text-sm font-bold text-slate-200 transition active:scale-95 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#43e8d8]';
  const primary = 'flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-[#43e8d8] px-6 py-3.5 font-black text-[#0c1730] shadow-[0_10px_30px_rgba(67,232,216,.25)] transition active:scale-95';
  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
  const tutText = tutStep === 3
    ? `برج به ${tutDir > 0 ? 'راست' : 'چپ'} مایل شده! گوشی رو کمی به ${tutDir > 0 ? 'چپ' : 'راست'} کج کن تا صاف بشه.${coarse ? '' : ' (کلیدهای ← →)'}`
    : tutStep !== null ? TUT[tutStep].b : '';

  return (
    <div className="fixed inset-0 flex flex-col items-center bg-[#0b0e20]" dir="rtl">
      <div className="flex min-h-0 w-full max-w-[520px] flex-1 flex-col">
        <div ref={areaRef} className="relative min-h-0 flex-1 overflow-hidden bg-[#10132d]">
          <canvas ref={canvasRef} data-testid="game-canvas" onPointerDown={drop} className="absolute inset-0 block h-full w-full touch-none select-none" aria-label="برای انداختن بلوک ضربه بزن" />

          {/* HUD */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between px-5 text-white" style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}>
            <div className="min-w-16 text-xs font-bold text-white/55"><p>طبقه</p><p className="text-base text-white/80">{digits(floors)}</p><p className="mt-0.5 text-[10px] font-semibold text-[#c89aff]/80">{CHAPTERS[chapter].name}</p></div>
            <div className="text-center">
              <p data-testid="score" className="text-5xl font-black leading-none drop-shadow-[0_0_18px_rgba(67,232,216,.45)]">{digits(score)}</p>
              <p data-testid="combo" className={`mt-2 inline-block rounded-full bg-[#b3a2ff]/20 px-3 py-0.5 text-xs font-black text-[#cbbfff] transition ${combo >= 2 ? 'opacity-100' : 'opacity-0'}`}>فرود پیاپی ×{digits(combo)}</p>
            </div>
            <div className="min-w-16 text-left text-xs font-bold text-white/55"><p className="flex items-center justify-end gap-1"><Trophy size={12} />رکورد</p><p className="text-base text-[#43e8d8]">{digits(Math.max(stats.best, score))}</p></div>
          </div>
          {mode === 'playing' && score === 0 && tutStep === null && <p className="pointer-events-none absolute inset-x-0 bottom-16 z-10 animate-pulse text-center text-sm font-semibold text-white/60">برای انداختن بلوک، روی صفحه ضربه بزن</p>}
          {sensorMsg && !tilt.available && mode === 'playing' && <p className="pointer-events-none absolute inset-x-6 top-24 z-10 rounded-xl bg-black/50 px-3 py-2 text-center text-xs font-semibold text-amber-200">حسگر حرکت پیدا نشد؛ بازی در حالت کلاسیک ادامه داره.</p>}

          {/* آموزش حرکت آهسته */}
          {tutStep !== null && mode === 'playing' && (
            <div className="pointer-events-none absolute inset-x-4 top-[104px] z-20 flex justify-center">
              <div className="w-full max-w-[340px] rounded-2xl border border-[#43e8d8]/40 bg-[#0b0e20]/85 p-4 text-center shadow-[0_0_30px_rgba(67,232,216,.25)] backdrop-blur">
                {tutStep < 4 && <span className="mb-2 inline-block rounded-full bg-[#ff2bd6] px-2.5 py-0.5 text-[11px] font-black text-white shadow-[0_0_12px_#ff2bd6]">حرکت آهسته</span>}
                <h3 className="text-lg font-black text-[#ffe66b]">{TUT[tutStep].t}</h3>
                <p className="mt-1 text-[13px] leading-7 text-slate-200">{tutText}</p>
                {(tutStep === 2 || tutStep === 3) && <Phone r={phoneRef} />}
                <div className="pointer-events-auto mt-2 flex items-center justify-center gap-3">
                  {tutStep === 2 && <button onClick={continueTut} className="rounded-xl bg-[#43e8d8] px-5 py-2 text-sm font-black text-[#0c1730] active:scale-95">فهمیدم</button>}
                  {tutStep === 3 && <button onClick={continueTut} className="rounded-xl border border-white/15 px-4 py-2 text-xs font-bold text-slate-300 active:scale-95">رد کردن این مرحله</button>}
                  {tutStep === 4 && <button onClick={endTutorial} className={`${primary} min-h-12 w-full`}>شروع نجات نورین</button>}
                </div>
                {tutStep < 4 && <button onClick={endTutorial} className="pointer-events-auto mt-2 text-[11px] font-semibold text-slate-500 underline-offset-2 hover:underline">رد کردن آموزش</button>}
              </div>
            </div>
          )}

          {mode === 'paused' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b0e20]/80 px-8 text-center backdrop-blur-sm">
              <h2 data-testid="game-status" className="text-3xl font-black">بازی متوقف شد</h2>
              <p className="mt-2 text-sm text-slate-400">امتیاز فعلی: {digits(score)}</p>
              <div className="mt-8 flex w-full max-w-[250px] flex-col gap-3">
                <button data-testid="resume-button" onClick={resume} className={primary}><Play size={20} fill="currentColor" /> ادامه بازی</button>
                <button onClick={restart} className={btn}><RotateCcw size={18} /> شروع دوباره</button>
                {prefs.tilt && <button onClick={() => { tilt.calibrate(); audio.click(); haptics.tick(); }} className={btn}><Crosshair size={18} /> تنظیم مجدد حسگر</button>}
                <button onClick={replayTutorial} className={btn}><GraduationCap size={18} /> آموزش</button>
                <button onClick={exit} className={btn}><Home size={18} /> بازگشت به منو</button>
              </div>
              <div className="mt-6"><Toggles prefs={prefs} onToggle={onToggle} /></div>
            </div>
          )}

          {mode === 'over' && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b0e20]/80 px-8 text-center backdrop-blur-sm">
              <Nori size={92} mood={newRecord ? 'joy' : 'sleepy'} />
              <h2 data-testid="game-status" className="mt-2 text-3xl font-black">برج فرو ریخت!</h2>
              <p className="mt-2 max-w-[280px] text-sm leading-7 text-slate-300">{CHAPTERS[chapter].over}</p>
              {newRecord && <p className="mt-3 rounded-full bg-[#ffd76a]/15 px-4 py-1 text-sm font-black text-[#ffd76a]">🎉 رکورد جدید!</p>}
              <div className="mt-5 flex gap-3">
                <div className="min-w-24 rounded-2xl border border-white/10 bg-white/5 px-4 py-3"><p className="text-xs text-slate-400">امتیاز</p><p className="text-3xl font-black">{digits(score)}</p></div>
                <div className="min-w-24 rounded-2xl border border-white/10 bg-white/5 px-4 py-3"><p className="text-xs text-slate-400">رکورد</p><p className="text-3xl font-black text-[#43e8d8]">{digits(Math.max(stats.best, score))}</p></div>
              </div>
              <div className="mt-7 flex w-full max-w-[250px] flex-col gap-3">
                <button data-testid="start-button" onClick={restart} className={primary}><RotateCcw size={19} /> دوباره بازی کن</button>
                <button onClick={exit} className={btn}><Home size={18} /> بازگشت به منو</button>
              </div>
            </div>
          )}
        </div>

        {/* نوار پایین: توقف و بازگشت به منو */}
        <div className="flex gap-3 border-t border-white/5 bg-[#0b0e20] px-4 pt-3" style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}>
          <button data-testid="pause-button" onClick={mode === 'paused' ? resume : pause} disabled={mode === 'over'} className={`${btn} disabled:opacity-40`}>{mode === 'paused' ? <><Play size={18} fill="currentColor" /> ادامه</> : <><Pause size={18} fill="currentColor" /> توقف</>}</button>
          <button data-testid="menu-button" onClick={exit} className={btn}><Home size={18} /> منو</button>
        </div>
      </div>
    </div>
  );
}
