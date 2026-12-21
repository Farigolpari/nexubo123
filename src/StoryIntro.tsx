import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { audio } from './audio';
import { Nori } from './Nori';
import { STORY_SLIDES } from './game/story';

function Scene({ index }: { index: number }) {
  if (index === 0) return (
    <div className="relative flex h-full items-center justify-center">
      <div className="nori-fall"><Nori size={104} /></div>
    </div>
  );
  if (index === 1) return (
    <div className="relative flex h-full items-end justify-center overflow-hidden">
      <div className="absolute -bottom-72 h-[420px] w-[560px] rounded-full border-t-2 border-[#5ac8ff]/70 bg-[#071a46] shadow-[0_-10px_50px_rgba(70,160,255,.35)]" />
      <div className="nori-dim mb-10"><Nori size={96} mood="sad" /></div>
    </div>
  );
  const widths = [150, 138, 126, 112, 98, 82];
  return (
    <div className="relative flex h-full items-end justify-center">
      <div className="tower-sway relative mb-3 flex flex-col-reverse items-center" style={{ transformOrigin: '50% 100%' }}>
        {widths.map((w, i) => {
          const hue = (178 + i * 26) % 360;
          return <div key={i} style={{ width: w, height: 20, borderRadius: 7, border: `2px solid hsl(${hue} 100% 66%)`, background: `hsla(${hue},95%,52%,.25)`, boxShadow: `0 0 14px hsla(${hue},100%,60%,.7)`, marginTop: 3 }} />;
        })}
        <div className="absolute -top-[62px]"><Nori size={64} mood="joy" /></div>
      </div>
    </div>
  );
}

export default function StoryIntro({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i === STORY_SLIDES.length - 1;
  const s = STORY_SLIDES[i];
  const next = () => { audio.click(); if (last) onDone(); else setI(i + 1); };
  return (
    <div className="relative flex h-full flex-col items-center overflow-hidden bg-[#080b25] px-6" dir="rtl" style={{ paddingTop: 'max(18px, env(safe-area-inset-top))', paddingBottom: 'max(22px, env(safe-area-inset-bottom))', backgroundImage: "linear-gradient(180deg, rgba(5,7,24,.58), rgba(7,8,28,.9)), url('/fantasy/menu-world.webp')", backgroundSize: 'cover', backgroundPosition: 'center 42%' }}>
      <button onClick={() => { audio.click(); onDone(); }} className="self-start min-h-11 rounded-xl px-3 text-sm font-bold text-slate-400 transition hover:text-white focus-visible:outline-2 focus-visible:outline-[#43e8d8]">رد کردن</button>
      <div key={i} className="menu-in mt-2 h-[300px] w-full max-w-[360px]"><Scene index={i} /></div>
      <div key={`t${i}`} className="menu-in mt-6 max-w-[340px] text-center">
        <h2 className="text-2xl font-black text-white drop-shadow-[0_0_16px_rgba(67,232,216,.45)]">{s.title}</h2>
        <p className="mt-3 text-[15px] leading-8 text-slate-300">{s.text}</p>
      </div>
      <div className="mt-auto flex w-full max-w-[340px] flex-col items-center gap-5">
        <div className="flex gap-2" aria-hidden="true">{STORY_SLIDES.map((_, k) => <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-[#43e8d8]' : 'w-1.5 bg-white/25'}`} />)}</div>
        <button onClick={next} className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#43e8d8] px-6 text-lg font-black text-[#0c1730] shadow-[0_12px_36px_rgba(67,232,216,.28)] transition active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
          {last ? 'بریم نورین رو نجات بدیم' : 'ادامه'} <ArrowLeft size={20} />
        </button>
      </div>
    </div>
  );
}
