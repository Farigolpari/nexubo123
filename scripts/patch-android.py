"""بعد از `npx cap add android` اجرا میشه: آیکون، اسپلش، ویبره و حالت عمودی رو تنظیم می‌کنه."""
import glob, os, re, shutil

RES = 'android/app/src/main/res'
MANIFEST = 'android/app/src/main/AndroidManifest.xml'

# ۱) آیکون‌ها و اسپلش
for splash in glob.glob(f'{RES}/drawable*/splash.png'):
    os.remove(splash)
shutil.copytree('android-res', RES, dirs_exist_ok=True)

# ۲) مجوز ویبره + قفل حالت عمودی
m = open(MANIFEST, encoding='utf-8').read()
if 'android.permission.VIBRATE' not in m:
    m = m.replace('<uses-permission android:name="android.permission.INTERNET" />',
                  '<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.VIBRATE" />')
if 'screenOrientation' not in m:
    m = m.replace('android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:screenOrientation="portrait"')
open(MANIFEST, 'w', encoding='utf-8').write(m)

# ۳) رنگ پس‌زمینه‌ی اسپلش اندروید ۱۲ به بالا
st = f'{RES}/values/styles.xml'
s = open(st, encoding='utf-8').read()
if 'windowSplashScreenBackground' not in s:
    s = s.replace('<item name="android:background">@drawable/splash</item>',
                  '<item name="android:background">@drawable/splash</item>\n        <item name="windowSplashScreenBackground">#0B0E20</item>')
open(st, 'w', encoding='utf-8').write(s)
print('Android project patched.')
