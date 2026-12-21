// ثابت‌ها و ابزارهای مشترک بازی
export const W = 360;
export const STEP = 34;
export const BLOCK_H = 30;
export const START_WIDTH = 250;
/** فرود «دقیق» با این تلورانس (پیکسل) */
export const PERFECT_TOLERANCE = 11;
/** بعد از ۲ فرود دقیق پیاپی، هر فرود دقیق برج رو این‌قدر پهن‌تر می‌کنه */
export const REGROW = 6;
/** زاویهٔ ریزش برج (رادیان) */
export const THETA_MAX = 0.42;
/** قدرت اثر کج کردن گوشی روی برج */
export const TILT_GAIN = 4;

/** سرعت: شروع آروم، بعد نرم و تدریجی بالا میره (سقف ≈ ۵.۴؛ شیب اولیه کمی تندتره) */
export const speedFor = (floors: number) => 2.3 + 3.1 * (1 - Math.exp(-floors / 36));
/** رنگ نئونی هر طبقه: از فیروزه‌ای به بنفش و سرخابی و دوباره برمی‌گرده */
export const hueAt = (floor: number) => (178 + floor * 6.5) % 360;

export const digits = (n: number) => n.toLocaleString('fa-IR');
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const clamp01 = (v: number) => clamp(v, 0, 1);
export const smooth = (t: number) => t * t * (3 - 2 * t);

/** نقطهٔ لولای چرخش برج (مختصات دنیا). برای برج‌های بلند، لولا روی لبهٔ پایین صفحه می‌مونه تا بالای برج از صفحه بیرون نزنه */
export const pivotWorldY = (H: number, baseY: number, cam: number) => Math.min(baseY + cam, H - 12) - cam;
