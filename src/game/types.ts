import type { NoriBody } from './nori';

export type Sway = { th: number; om: number; bend: number; bendV: number; t: number; seed: number };
export type Block = { x: number; width: number; hue: number; j: number; jv: number; glow: number; ox: number };
export type Mover = { x: number; width: number; hue: number; dir: number; skew: number };
export type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; hue: number; size: number };
export type Popup = { text: string; sub?: string; x: number; y: number; life: number; max: number; hue: number; screen?: boolean };
export type Ring = { x: number; y: number; life: number; max: number; hue: number; r: number };
/** تکهٔ بریده‌شده: مثل ژله از لبهٔ برج آروم سر می‌خوره */
export type JellyPiece = { s: number; phase: 0 | 1; t: number; phi: number; om: number; px: number; py: number; j: number; jv: number; contact: boolean };
export type Body = { x: number; y: number; w: number; hue: number; a: number; vx: number; vy: number; va: number; delay: number; jelly?: JellyPiece; rest?: number };
/** انفجار نور فرود دقیق: کوتاه، پرنور و جذاب */
export type Burst = { x: number; y: number; w: number; life: number; max: number; hue: number; power: number };
export type Impulse = { t: number; i: number; v: number; glow: number };
export type Mode = 'playing' | 'paused' | 'over';
export type TutStep = 0 | 1 | 2 | 3 | 4;
export type Tut = { step: TutStep; t: number; ok: number; used: boolean; dir: number };

export type GameEvent =
  | { type: 'land'; perfect: boolean; cut: number; combo: number; floors: number; score: number }
  | { type: 'chapter'; index: number }
  | { type: 'milestone' }
  | { type: 'warn' }
  | { type: 'rescue' }
  | { type: 'collapse'; tipped: boolean }
  | { type: 'collapseEnd' }
  | { type: 'tut'; step: TutStep };

export type Game = {
  H: number; baseY: number; keep: number;
  blocks: Block[]; mover: Mover; speed: number;
  particles: Particle[]; popups: Popup[]; rings: Ring[]; bursts: Burst[]; bodies: Body[]; impulses: Impulse[]; events: GameEvent[];
  sway: Sway; tilt: number; swayOn: boolean; force: number;
  danger: number; dangerPeak: number; overT: number; warnCd: number;
  cam: number; alt: number; ts: number; time: number;
  flash: number; shake: number; beam: number; joy: number;
  nori: NoriBody;
  mode: Mode; score: number; combo: number; maxCombo: number; perfects: number; saves: number; recorded: boolean;
  pile: number; chapter: number; collapse: { t: number; tipped: boolean; ty: number; y0: number; end: number; sy: number; ended: boolean } | null;
  tut: Tut | null; lockDrop: boolean;
};
