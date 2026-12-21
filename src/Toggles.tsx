import { Music, Smartphone, Vibrate, VibrateOff, Volume2, VolumeX } from 'lucide-react';

export type Prefs = { music: boolean; sfx: boolean; haptic: boolean; tilt: boolean };

export function Toggles({ prefs, onToggle }: { prefs: Prefs; onToggle: (k: keyof Prefs) => void }) {
  const items = [
    ['music', 'موسیقی', <Music size={19} key="a" />, <Music size={19} className="opacity-40" key="b" />],
    ['sfx', 'افکت صوتی', <Volume2 size={19} key="c" />, <VolumeX size={19} key="d" />],
    ['haptic', 'ویبره', <Vibrate size={19} key="e" />, <VibrateOff size={19} key="f" />],
    ['tilt', 'کج کردن گوشی', <Smartphone size={19} key="g" />, <Smartphone size={19} className="opacity-40" key="h" />],
  ] as const;
  return (
    <div className="flex items-center gap-2">
      {items.map(([key, label, on, off]) => (
        <button key={key} data-testid={`${key}-toggle`} aria-pressed={prefs[key]} aria-label={`${label}: ${prefs[key] ? 'روشن' : 'خاموش'}`} title={label} onClick={() => onToggle(key)}
          className={`flex h-11 w-11 items-center justify-center rounded-xl border transition active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#43e8d8] ${prefs[key] ? 'border-[#43e8d8]/30 bg-[#43e8d8]/10 text-[#43e8d8]' : 'border-white/10 bg-white/5 text-slate-500'}`}>
          {prefs[key] ? on : off}
        </button>
      ))}
    </div>
  );
}
