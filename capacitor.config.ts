import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nexubo.game',
  appName: 'Nexubo',
  webDir: 'dist',
  backgroundColor: '#0b0e20',
  plugins: {
    // تمام‌صفحه: نوار وضعیت و ناوبری مخفی میشن (با کشیدن از لبه موقت نمایش داده میشن)
    SystemBars: { hidden: true, insetsHandling: 'native' },
  },
};

export default config;
