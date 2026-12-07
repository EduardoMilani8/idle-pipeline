import { svelte } from '@sveltejs/vite-plugin-svelte';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  // GitHub Pages serves the game from https://<user>.github.io/idle-pipeline/,
  // so dev and preview use the same path: http://localhost:5173/idle-pipeline/
  base: '/idle-pipeline/',
  plugins: [svelte()],
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
