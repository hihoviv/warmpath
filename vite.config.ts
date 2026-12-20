import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Writes sw.js with the exact list of built files, so the service worker can save all of them for offline use.
function serviceWorker(): Plugin {
  return {
    name: 'warmpath-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const publicFiles = ['favicon.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
      const files = ['./', ...Object.keys(bundle).filter((f) => f !== 'sw.js'), ...publicFiles];
      const source = readFileSync('sw-template.js', 'utf8')
        .replace('__VERSION__', JSON.stringify(Date.now().toString(36)))
        .replace('__FILES__', JSON.stringify(files));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

// The site is served from https://hihoviv.github.io/warmpath/, so built asset URLs need that prefix.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/warmpath/' : '/',
  plugins: [react(), tailwindcss(), serviceWorker()],
}));
