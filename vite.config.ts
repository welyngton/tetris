import { defineConfig } from 'vite';

export default defineConfig({
  // Caminhos relativos: o mesmo build funciona na raiz ou em /tetris/ (GitHub Pages).
  base: './',
  build: {
    // O Phaser sozinho passa do limite padrão de aviso (500 kB).
    chunkSizeWarningLimit: 1800,
  },
});
