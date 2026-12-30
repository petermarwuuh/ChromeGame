import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths let the build be hosted from any sub-directory.
  base: './',
  build: {
    // Phaser itself is ~1.2 MB minified; the default 500 kB warning is just noise here.
    chunkSizeWarningLimit: 1600,
  },
});
