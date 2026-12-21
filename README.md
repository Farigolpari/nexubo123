# Nexubo (نکسوبو)

A one-tap neon tower-stacking Android game — sharpen your focus, reaction speed and hand–eye coordination.
بازی تک‌لمسی برج نئونی برای اندروید؛ تمرکز، سرعت عمل و هماهنگی چشم و دست.

**Author:** Fariborz Mehdinejad Kiasari — Fariborzmn2@gmail.com

## Get the APK (no Android Studio needed)
1. Push this project to the `main` branch of a GitHub repository.
2. GitHub Actions (`.github/workflows/android.yml`) builds the app automatically (~5–8 min).
3. Open the repo → **Releases** → download **Nexubo.apk** on your phone and install it
   (allow "Install unknown apps" when Android asks).

The APK is also saved under **Actions → latest run → Artifacts → Nexubo-APK**.

## Features
- Fullscreen portrait gameplay, pause / back-to-menu, Android back button support
- Smooth difficulty curve, forgiving perfect landings, tower regrows on perfect streaks
- Procedural music + sound effects (Web Audio) and tiny click-style haptics
- Records & stats saved on the device
- **Living tower:** tilt your phone left/right and the tower leans with it (gravity follows the tilt). Wind, off-center stacking and height make it sway — lean too far and it collapses domino-style
- **Nori the star** is one shared soft-body character (`src/game/nori.ts`): jelly corners, calm gaze (left, right, then at you), blinking, glow — in the game, menu, story and game-over screens
- **Jelly blocks:** squash & stretch on every landing with a wave that travels down the tower
- **Story:** Nori, a little star that fell to Earth. Six chapters (ground → clouds → sky edge → orbit → Milky Way → home) with changing skies
- **Slow-motion tutorial** on first launch (replayable from the menu or pause screen), plus a "bullet-time" moment right before a collapse
- Balance gauge, danger vignette, rescue bonus, sensor auto-calibration and a classic mode (Tilt toggle) for devices without a motion sensor

## Code layout
`src/game/` holds the engine: `engine.ts` (rules, no React/audio), `physics.ts` (spring-damper sway + jelly), `render.ts` (neon canvas renderer), `tilt.ts` (sensor), `story.ts` (chapters). `GameScreen.tsx` wires input, audio, haptics and UI to it.

## Develop locally
```bash
npm install
npm run dev
```
Android project is generated in CI (`npx cap add android` + `scripts/patch-android.py`).
To build locally: `npm run build && npx cap add android && python3 scripts/patch-android.py && npx cap sync android && cd android && ./gradlew assembleDebug` (needs JDK 21 + Android SDK).

## Tech
React 19 · TypeScript · Vite · Tailwind CSS v4 · Capacitor 8 · Canvas 2D · Web Audio API


## Fantasy world / parallax update

The game renderer now draws a layered fantasy world instead of the former neon grid floor. The stone pedestal is anchored to the base block's world coordinates, so it follows the same camera transform as the first block. The near grassy foreground uses a transparent PNG and a faster camera factor; cloud banks and floating castle islands use separate depth factors to create parallax.

### Included environment assets
- `public/fantasy/foreground-grass.png` — near grass, stones, flowers and glowing mushrooms (transparent).
- `public/fantasy/floating-castle-island.png` — floating castle island sprite (transparent).
- `public/fantasy/clouds-near.png` / `clouds-far.png` — independent cloud layers (transparent).
- `public/fantasy/planet-blue.png`, `planet-violet.png`, `planet-amber.png` — planet sprites (transparent).
- `public/fantasy/menu-world.webp` — menu/story visual environment.

### Progression
The environment evolves through seven chapters: ground garden, floating cloud islands, upper atmosphere, Earth orbit, planetary system, purple nebulae, and galaxies. Each chapter changes the sky palette and the visible environment elements. The canvas renderer uses different camera multipliers for foreground, islands, clouds, and distant celestial objects.

### Build verification
The renderer and story TypeScript modules were checked with the globally available TypeScript compiler. A full Vite build was not run in this environment because npm dependencies were not available locally and package installation could not complete. Run `npm ci` followed by `npm run build` in a network-enabled environment.
