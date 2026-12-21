import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Both plugins are required: Tailwind v4 only compiles through its Vite
// plugin — removing tailwindcss() leaves the app silently unstyled.
// base './' => the build works on GitHub Pages (username.github.io/repo-name/)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
