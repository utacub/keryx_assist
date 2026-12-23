import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Tot en un sol fitxer: l'app funciona sense connexió i es pot copiar a qualsevol lloc.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'es2022', assetsInlineLimit: 100_000_000, cssMinify: true },
});
