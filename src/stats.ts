export type Stats = { best: number; last: number; games: number; floors: number; perfects: number; bestCombo: number };
export type Run = { score: number; floors: number; perfects: number; maxCombo: number };

const KEY = 'nexubo-stats';
const EMPTY: Stats = { best: 0, last: 0, games: 0, floors: 0, perfects: 0, bestCombo: 0 };

export function loadStats(): Stats {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) return { ...EMPTY, ...saved };
    // انتقال رکورد نسخه‌ی قبلی بازی
    const old = Number(localStorage.getItem('neon-stack-best')) || 0;
    return { ...EMPTY, best: old };
  } catch { return { ...EMPTY }; }
}

export function saveStats(s: Stats) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* Private browsing. */ }
}

export function addRun(s: Stats, r: Run): Stats {
  return {
    best: Math.max(s.best, r.score),
    last: r.score,
    games: s.games + 1,
    floors: s.floors + r.floors,
    perfects: s.perfects + r.perfects,
    bestCombo: Math.max(s.bestCombo, r.maxCombo),
  };
}
