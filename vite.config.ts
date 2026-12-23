import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const { version, data } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string; data: string };

/** La versió web: hi afegeix el manifest i el service worker (`web/`), i dona a cada muntatge una memòria pròpia. */
function instalable(): Plugin {
  let sortida = '';
  return {
    name: 'instalable', apply: 'build', enforce: 'post',
    configResolved(c) { sortida = `${c.root}/${c.build.outDir}`; },
    transformIndexHtml: { order: 'post', handler: () => [
      { tag: 'link', attrs: { rel: 'manifest', href: 'manifest.webmanifest' }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'icon', href: 'icones/icona-192.png' }, injectTo: 'head' },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: 'icones/apple-touch-icon.png' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Keryx Assist' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'mobile-web-app-capable', content: 'yes' }, injectTo: 'head' },
    ] },
    closeBundle() {
      const sw = readFileSync(`${sortida}/sw.js`, 'utf8'), empremta = createHash('sha256');
      for (const f of ['index.html', 'manifest.webmanifest', 'sw.js']) empremta.update(readFileSync(`${sortida}/${f}`));
      writeFileSync(`${sortida}/sw.js`, sw.replace('__MEMORIA__', `assist-${version}-${empremta.digest('hex').slice(0, 10)}`));
    },
  };
}

// Tot en un sol fitxer: l'app funciona sense connexió i es pot copiar a qualsevol lloc.
// Amb `--mode web`, el mateix fitxer amb el que cal perquè es pugui instal·lar des d'una adreça https.
export default defineConfig(({ mode }) => ({
  base: './',
  publicDir: mode === 'web' ? 'web' : false,
  define: { __VERSIO__: JSON.stringify(version), __DATA__: JSON.stringify(new Date(data).toLocaleDateString('ca', { dateStyle: 'long', timeZone: 'UTC' })) },
  plugins: [viteSingleFile(), mode === 'web' && instalable()],
  build: { target: 'es2022', assetsInlineLimit: 100_000_000, cssMinify: true, outDir: mode === 'web' ? 'dist-web' : 'dist' },
}));
