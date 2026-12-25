import { defineConfig } from 'vite';
// Relative base so the build works at any GitHub Pages address.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
