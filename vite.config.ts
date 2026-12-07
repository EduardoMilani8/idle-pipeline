import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serves the game from https://<user>.github.io/idle-pipeline/,
  // so dev and preview use the same path: http://localhost:5173/idle-pipeline/
  base: '/idle-pipeline/',
  plugins: [svelte()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
