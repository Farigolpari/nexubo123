import { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { ArrowRight, Brain, Eye, Gauge, GraduationCap, Hand, Info, Mail, Play, Target, Trophy } from 'lucide-react';
import { audio } from './audio';
import { haptics } from './haptics';
import GameScreen from './GameScreen';
import { Logo, Wordmark } from './Logo';
import { Nori } from './Nori';
import Splash from './Splash';
import StoryIntro from './StoryIntro';
import { tilt } from './game/tilt';
import { addRun, loadStats, saveStats, type Run, type Stats } from './stats';
import { Toggles, type Prefs } from './Toggles';

type Screen = 'menu' | 'game' | 'about' | 'extra' | 'story';
const digits = (n: number) => n.toLocaleString('fa-IR');

function loadPrefs(): Prefs {
  try { return { music: true, sfx: true, haptic: true, tilt: true, ...JSON.parse(localStorage.getItem('nexubo-prefs') || localStorage.getItem('neon-stack-prefs') || '{}') }; }
  catch { return { music: true, sfx: true, haptic: true, tilt: true }; }
}

type Onboard = { story: boolean; tutorial: boolean };
function loadOnboard(): Onboard {
  try { return { story: false, tutorial: false, ...JSON.parse(localStorage.getItem('nexubo-onboard') || '{}') }; }
  catch { return { story: false, tutorial: false }; }
}

function Backdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[#080b25]" />
      <div className="absolute inset-0 bg-cover bg-[center_42%] opacity-55" style={{ backgroundImage: "linear-gradient(180deg, rgba(5,7,24,.35), rgba(7,8,28,.76)), url('/fantasy/menu-world.webp')" }} />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#090b22]/90 via-[#090b22]/35 to-transparent" />
      <div className="absolute -top-32 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-[#6f62ff]/10 blur-3xl" />
      <div className="absolute -bottom-40 -right-20 h-[380px] w-[380px] rounded-full bg-[#c18cff]/10 blur-3xl" />
    </div>
  );
}

function StatCard({ label, value, accent, testId }: { label: string; value: string; accent?: string; testId?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[.045] px-3 py-3.5 text-center">
      <p className="text-[11px] text-slate-400">{label}</p>
      <p data-testid={testId} className="mt-1 text-xl font-black" style={{ color: accent ?? '#fff' }}>{value}</p>
    </div>
  );
}

function Menu({ stats, prefs, onToggle, onStart, onAbout, onExtra, onLearn }: { stats: Stats; prefs: Prefs; onToggle: (k: keyof Prefs) => void; onStart: () => void; onAbout: () => void; onExtra: () => void; onLearn: () => void }) {
  const taps = useRef({ n: 0, t: 0 });
  // لوگو فقط یه تصویره؛ هیچ ظاهر یا واکنشی شبیه دکمه نداره
  const logoTap = () => {
    const now = Date.now();
    taps.current.n = now - taps.current.t < 1600 ? taps.current.n + 1 : 1;
    taps.current.t = now;
    if (taps.current.n >= 10) { taps.current.n = 0; onExtra(); }
  };
  return (
    <div className="relative h-full overflow-y-auto" dir="rtl">
      <Backdrop />
      <div className="relative mx-auto flex min-h-full w-full max-w-[460px] flex-col px-5" style={{ paddingTop: 'max(18px, env(safe-area-inset-top))', paddingBottom: 'max(22px, env(safe-area-inset-bottom))' }}>
        <div className="flex justify-end"><Toggles prefs={prefs} onToggle={onToggle} /></div>

        <div className="menu-in mt-3 flex flex-col items-center text-center">
          <div onPointerDown={logoTap} className="relative select-none" style={{ touchAction: 'manipulation', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}>
            <div className="glow-pulse pointer-events-none absolute inset-0 -z-0 scale-110 rounded-full bg-[#43e8d8]/30 blur-2xl" />
            <div className="float-y relative"><Logo size={132} className="drop-shadow-[0_12px_40px_rgba(67,232,216,.35)]" /></div>
            <div className="pointer-events-none absolute -right-9 -top-7"><Nori size={64} mood="happy" /></div>
          </div>
          <h1 className="mt-6 text-4xl"><Wordmark /></h1>
          <p className="mt-3 text-sm text-slate-400">برج بساز، تمرکزت رو بالا ببر</p>
        </div>

        <button data-testid="start-button" onClick={onStart} className="menu-in mt-8 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#43e8d8] px-6 text-lg font-black text-[#0c1730] shadow-[0_12px_36px_rgba(67,232,216,.28)] transition hover:bg-[#7bf5e8] active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" style={{ animationDelay: '.1s' }}>
          <Play size={22} fill="currentColor" /> شروع بازی
        </button>

        <section className="menu-in mt-7" style={{ animationDelay: '.2s' }} aria-label="آمار و رکوردها">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-300"><Trophy size={16} className="text-[#43e8d8]" /> رکوردها و آمار</h2>
          <div className="grid grid-cols-3 gap-2.5">
            <StatCard testId="best-score" label="بهترین رکورد" value={digits(stats.best)} accent="#43e8d8" />
            <StatCard label="آخرین امتیاز" value={digits(stats.last)} />
            <StatCard label="تعداد بازی" value={digits(stats.games)} />
            <StatCard label="فرود دقیق" value={digits(stats.perfects)} accent="#8dffe0" />
            <StatCard label="بیشترین پیاپی" value={digits(stats.bestCombo)} accent="#b3a2ff" />
            <StatCard label="کل طبقه‌ها" value={digits(stats.floors)} />
          </div>
        </section>

        <div className="menu-in mt-6 grid grid-cols-2 gap-3" style={{ animationDelay: '.3s' }}>
          <button onClick={() => { audio.unlock(); audio.click(); onLearn(); }} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[.05] font-bold text-slate-200 transition hover:bg-white/10 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#43e8d8]">
            <GraduationCap size={18} /> آموزش و داستان
          </button>
          <button onClick={() => { audio.unlock(); audio.click(); onAbout(); }} className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[.05] font-bold text-slate-200 transition hover:bg-white/10 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#43e8d8]">
            <Info size={18} /> درباره ما
          </button>
        </div>
        <p dir="ltr" className="mt-auto pt-8 text-center text-[11px] tracking-[.25em] text-slate-600">NEXUBO</p>
      </div>
    </div>
  );
}

const BENEFITS = [
  [Target, 'تمرکز و دقت', 'برای فرود دقیق باید چند ثانیه کامل حواست به یک نقطه باشه؛ این یعنی تمرین مستقیم توجه پایدار.'],
  [Gauge, 'سرعت عمل', 'تصمیم‌گیری در کسری از ثانیه و ضربه‌ی به‌موقع، زمان واکنشت رو کم‌کم بهتر می‌کنه.'],
  [Eye, 'هماهنگی چشم و دست', 'چشم موقعیت رو می‌سنجه، مغز زمان‌بندی می‌کنه و انگشت اجرا می‌کنه؛ یک زنجیره‌ی کامل هماهنگی حسی-حرکتی.'],
  [Brain, 'ریتم و حس زمان', 'موسیقی، صدا و ویبره با هر ضربه همزمان میشن و درک ریتم و زمان‌بندی رو تقویت می‌کنن.'],
] as const;

function About({ onBack }: { onBack: () => void }) {
  return (
    <div className="relative h-full overflow-y-auto" dir="rtl">
      <Backdrop />
      <div className="relative mx-auto w-full max-w-[460px] px-5" style={{ paddingTop: 'max(18px, env(safe-area-inset-top))', paddingBottom: 'max(28px, env(safe-area-inset-bottom))' }}>
        <button onClick={() => { audio.click(); onBack(); }} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-slate-300 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[#43e8d8]"><ArrowRight size={18} /> بازگشت به منو</button>

        <div className="menu-in mt-4 flex flex-col items-center text-center">
          <Logo size={84} />
          <h1 className="mt-4 text-2xl"><Wordmark /></h1>
          <h2 className="mt-5 text-lg font-black text-white">درباره ما</h2>
        </div>

        <div className="menu-in mt-5 rounded-3xl border border-white/10 bg-white/[.05] p-5" style={{ animationDelay: '.1s' }}>
          <p className="text-xs text-slate-400">طراحی و توسعه</p>
          <p className="mt-1 text-xl font-black text-white">فریبرز مهدی‌نژاد کیاسری</p>
          <p dir="ltr" className="mt-0.5 text-right text-xs text-slate-500">Fariborz Mehdinejad Kiasari</p>
          <a href="mailto:Fariborzmn2@gmail.com" dir="ltr" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-[#43e8d8]/25 bg-[#43e8d8]/10 px-4 font-bold text-[#43e8d8] transition hover:bg-[#43e8d8]/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#43e8d8]"><Mail size={18} /> Fariborzmn2@gmail.com</a>
        </div>

        <div className="menu-in mt-5" style={{ animationDelay: '.2s' }}>
          <p className="text-sm leading-8 text-slate-300"><span dir="ltr" className="font-black text-white">Nexubo</span> فقط یه بازی سرگرم‌کننده نیست؛ یه تمرین کوتاه و لذت‌بخش برای ذهن و حواسته. هر دست بازی چند دقیقه‌ست، ولی دقیقاً همون مهارت‌هایی رو درگیر می‌کنه که تو کار، درس و رانندگی هم به کارت میان:</p>
          <div className="mt-4 grid gap-3">
            {BENEFITS.map(([Icon, title, text]) => (
              <div key={title} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[.035] p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#43e8d8]/10 text-[#43e8d8]"><Icon size={20} /></div>
                <div><p className="font-black text-white">{title}</p><p className="mt-1 text-[13px] leading-7 text-slate-400">{text}</p></div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#b3a2ff]/20 bg-[#b3a2ff]/[.07] p-4">
            <Hand size={20} className="mt-1 shrink-0 text-[#b3a2ff]" />
            <p className="text-[13px] leading-7 text-slate-300">با تمرین مرتب، تعادل بین «دیدن، تصمیم گرفتن و حرکت کردن» دقیق‌تر و روان‌تر میشه. پیشنهاد ما: روزی چند دست کوتاه، با تمرکز کامل و بدون عجله.</p>
          </div>
          <p className="mt-4 text-center text-[11px] leading-6 text-slate-500">این بازی برای سرگرمی و تمرین ذهنی ساخته شده و جایگزین درمان یا توصیه‌ی پزشکی نیست.</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [stats, setStats] = useState<Stats>(loadStats);
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);

  useEffect(() => {
    audio.musicOn = prefs.music; audio.sfxOn = prefs.sfx; haptics.enabled = prefs.haptic;
    if (audio.ctx) { audio.setMusic(prefs.music); audio.setSfx(prefs.sfx); }
    try { localStorage.setItem('nexubo-prefs', JSON.stringify(prefs)); } catch { /* Private browsing. */ }
  }, [prefs]);

  const toggle = useCallback((key: keyof Prefs) => {
    audio.unlock(); audio.click();
    setPrefs(p => {
      const next = { ...p, [key]: !p[key] };
      if (key === 'haptic' && next.haptic) { haptics.enabled = true; haptics.tick(); }
      return next;
    });
  }, []);

  const onRunEnd = useCallback((run: Run) => {
    setStats(s => { const n = addRun(s, run); saveStats(n); return n; });
  }, []);

  const [onboard, setOnboard] = useState<Onboard>(loadOnboard);
  const [tutorialRun, setTutorialRun] = useState(false);
  const markOnboard = useCallback((patch: Partial<Onboard>) => {
    setOnboard(o => { const n = { ...o, ...patch }; try { localStorage.setItem('nexubo-onboard', JSON.stringify(n)); } catch { /* Private browsing. */ } return n; });
  }, []);

  const start = () => {
    audio.unlock(); audio.start();
    void tilt.requestPermission(); // آیفون: اجازهٔ حسگر حرکت (باید داخل لمس کاربر باشه)
    // روی گوشی تمام‌صفحه بشه (اگه مرورگر اجازه بده)
    try { if (window.matchMedia('(pointer: coarse)').matches && !document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => {}); } catch { /* optional */ }
    if (!onboard.story) { setScreen('story'); return; }
    setTutorialRun(!onboard.tutorial);
    setScreen('game');
  };

  const learn = () => { void tilt.requestPermission(); setScreen('story'); };
  const storyDone = () => { markOnboard({ story: true }); setTutorialRun(true); setScreen('game'); };
  const tutorialDone = useCallback(() => { markOnboard({ tutorial: true }); setTutorialRun(false); }, [markOnboard]);

  // دکمه‌ی برگشت اندروید: بازی ← توقف/منو | درباره ما ← منو | منو ← خروج
  const screenRef = useRef<Screen>('menu');
  screenRef.current = screen;
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const handle = CapApp.addListener('backButton', () => {
      const s = screenRef.current;
      if (s === 'game') window.dispatchEvent(new Event('nexubo:back'));
      else if (s === 'menu') void CapApp.exitApp();
      else { audio.setMood('menu'); setScreen('menu'); }
    });
    return () => { void handle.then(h => h.remove()); };
  }, []);

  const toMenu = useCallback(() => { audio.setMood('menu'); setScreen('menu'); }, []);
  const openExtra = useCallback(() => { audio.unlock(); audio.love(); haptics.milestone(); setScreen('extra'); }, []);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#0b0e20] text-white" dir="rtl">
      {screen === 'menu' && <Menu stats={stats} prefs={prefs} onToggle={toggle} onStart={start} onAbout={() => setScreen('about')} onExtra={openExtra} onLearn={learn} />}
      {screen === 'story' && <StoryIntro onDone={storyDone} />}
      {screen === 'about' && <About onBack={toMenu} />}
      {screen === 'game' && <GameScreen stats={stats} prefs={prefs} onToggle={toggle} onRunEnd={onRunEnd} onMenu={toMenu} tutorial={tutorialRun} onTutorialDone={tutorialDone} />}
      {screen === 'extra' && <Splash onClose={toMenu} />}
    </main>
  );
}
