// ویبره‌ی ریز و کلیکی
// اندروید: navigator.vibrate | آیفون (Safari 17.4+): ترفند سوییچ مخفی

let enabled = true;

function iosTick() {
  try {
    const label = document.createElement('label');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none;';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    label.appendChild(input);
    document.body.appendChild(label);
    label.click();
    document.body.removeChild(label);
  } catch { /* optional */ }
}

function buzz(pattern: number | number[]) {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
    else iosTick();
  } catch { /* optional */ }
}

export const haptics = {
  get enabled() { return enabled; },
  set enabled(v: boolean) { enabled = v; },
  /** گذاشتن برج: یه تیک خیلی ریز */
  place: () => buzz(9),
  /** فرود دقیق: دو تیک پشت سر هم */
  perfect: () => buzz([10, 28, 14]),
  /** بریده شدن لبه */
  cut: () => buzz(7),
  /** هر ۱۰ طبقه */
  milestone: () => buzz([12, 30, 12, 30, 22]),
  /** برج داره از تعادل خارج میشه */
  warn: () => buzz([16, 36, 16]),
  /** برج رو از ریزش نجات دادی */
  rescue: () => buzz([8, 22, 8, 22, 18]),
  /** باخت */
  over: () => buzz([45, 45, 90]),
  /** نمونه برای وقتی کاربر دکمه‌اش رو روشن می‌کنه */
  tick: () => buzz(9),
};
