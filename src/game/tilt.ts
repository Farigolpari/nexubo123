// سنسور کج‌شدن گوشی (DeviceOrientation) + کلیدهای ← → برای کامپیوتر
// مقدار خروجی: -۱ (کج به چپ) تا +۱ (کج به راست)، با ناحیهٔ مرده، نرم‌سازی و کالیبره‌شدن خودکار.

const RANGE = 28;     // درجه‌ای که خروجی کامل (±۱) می‌شه
const DEAD = 1.6;     // ناحیهٔ مرده (درجه) برای حذف لرزش دست
const SMOOTH = 0.05;  // ثابت زمانی نرم‌سازی (ثانیه)

class TiltSensor {
  /** آیا حداقل یک رویداد واقعی از سنسور رسیده؟ */
  available = false;
  private started = false;
  private gamma = 0;
  private baseline = 0;
  private needCal = true;
  private smoothV = 0;
  private key = 0;
  private keys = { l: false, r: false };

  /** باید داخل لمس کاربر صدا زده بشه (آیفون اجازه می‌خواد؛ اندروید لازم نداره) */
  async requestPermission() {
    try {
      const D = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
      if (D && typeof D.requestPermission === 'function') await D.requestPermission();
    } catch { /* کاربر اجازه نداد؛ حالت کلاسیک */ }
    this.start();
  }

  start() {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      this.gamma = e.gamma;
      this.available = true;
      if (this.needCal) { this.baseline = e.gamma; this.needCal = false; }
    });
    const set = (e: KeyboardEvent, down: boolean) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.l = down;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.r = down;
      this.key = (this.keys.r ? 1 : 0) - (this.keys.l ? 1 : 0);
    };
    window.addEventListener('keydown', e => set(e, true));
    window.addEventListener('keyup', e => set(e, false));
  }

  /** وضعیت فعلی گوشی رو «صفر» حساب کن (مثلاً وقتی کاربر دراز کشیده بازی می‌کنه) */
  calibrate() { this.needCal = true; if (this.available) { this.baseline = this.gamma; this.needCal = false; } }

  read(dt: number): number {
    let v: number;
    if (this.available) {
      let d = this.gamma - this.baseline;
      d = Math.sign(d) * Math.max(0, Math.abs(d) - DEAD);
      v = Math.max(-1, Math.min(1, d / (RANGE - DEAD)));
    } else v = this.key * 0.7;
    this.smoothV += (v - this.smoothV) * (1 - Math.exp(-dt / SMOOTH));
    return this.smoothV;
  }
}

export const tilt = new TiltSensor();
