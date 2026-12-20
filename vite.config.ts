import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The site is served from https://hihoviv.github.io/warmpath/, so built asset URLs need that prefix.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/warmpath/' : '/',
  plugins: [react(), tailwindcss()],
}));
