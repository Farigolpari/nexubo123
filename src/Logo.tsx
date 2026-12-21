import { useId } from 'react';

// لوگوی Nexubo: حرف N ساخته‌شده از بلوک‌های برج نئونی
const CELLS: { col: number; row: number }[] = (() => {
  const c: { col: number; row: number }[] = [];
  for (let r = 0; r < 5; r++) c.push({ col: 0, row: r }, { col: 4, row: r });
  [1, 2, 3].forEach(k => c.push({ col: k, row: k }));
  return c;
})();

const CELL = 15;
const GAP = 3;
const ORIGIN = 16.5;

export function Logo({ size = 120, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} role="img" aria-label="Nexubo" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={`bg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#222a66" />
          <stop offset="1" stopColor="#0b0e20" />
        </linearGradient>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="14" x2="0" y2="106">
          <stop offset="0" stopColor="#7dfbee" />
          <stop offset=".45" stopColor="#43e8d8" />
          <stop offset=".75" stopColor="#8ea2ff" />
          <stop offset="1" stopColor="#d69cff" />
        </linearGradient>
        <radialGradient id={`r${id}`} cx=".5" cy=".42" r=".6">
          <stop offset="0" stopColor="#43e8d8" stopOpacity=".28" />
          <stop offset="1" stopColor="#43e8d8" stopOpacity="0" />
        </radialGradient>
        <filter id={`b${id}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.4" />
        </filter>
      </defs>
      <rect x="1.5" y="1.5" width="117" height="117" rx="30" fill={`url(#bg${id})`} stroke="#43e8d8" strokeOpacity=".4" strokeWidth="1.5" />
      <rect x="1.5" y="1.5" width="117" height="117" rx="30" fill={`url(#r${id})`} />
      <g filter={`url(#b${id})`} opacity=".85">
        {CELLS.map(({ col, row }, i) => (
          <rect key={i} x={ORIGIN + col * (CELL + GAP)} y={ORIGIN + row * (CELL + GAP) + (col === 4 && row === 0 ? -5 : 0)} width={CELL} height={CELL} rx="4" fill={`url(#g${id})`} />
        ))}
      </g>
      {CELLS.map(({ col, row }, i) => {
        const x = ORIGIN + col * (CELL + GAP);
        const y = ORIGIN + row * (CELL + GAP) + (col === 4 && row === 0 ? -5 : 0);
        return (
          <g key={i}>
            <rect x={x} y={y} width={CELL} height={CELL} rx="4" fill={`url(#g${id})`} />
            <rect x={x + 2} y={y + 2} width={CELL - 4} height="2.6" rx="1.3" fill="#fff" fillOpacity=".42" />
            <rect x={x + 1.5} y={y + CELL - 3.6} width={CELL - 3} height="2" rx="1" fill="#0e132f" fillOpacity=".25" />
          </g>
        );
      })}
    </svg>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span dir="ltr" className={`bg-gradient-to-b from-white via-[#9ff7ee] to-[#43e8d8] bg-clip-text font-black text-transparent ${className}`} style={{ letterSpacing: '.32em', paddingLeft: '.32em' }}>
      NEXUBO
    </span>
  );
}
