import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const { version, data } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string; data: string };

/** Repeteix cada regla `@container treball` com a `@media`, només per als navegadors que no en saben (iPadOS 15, Chrome 104, Firefox 109 i anteriors). */
function contenidorsAntics(): Plugin {
  return {
    name: 'contenidors-antics', enforce: 'pre',
    transform(css, id) {
      if (!id.endsWith('/estil.css')) return null;
      let fet = '', des = 0;
      for (let i; (i = css.indexOf('@container treball ', des)) >= 0;) {
        const obre = css.indexOf('{', i); let fi = obre + 1;
        for (let n = 1; n; fi++) n += css[fi] === '{' ? 1 : css[fi] === '}' ? -1 : 0;
        const condicio = css.slice(i + '@container treball '.length, obre).trim().replace('1/1', '1000/999');   // 1/1 es comprimeix en un sol número, que Safari 15 no entén
        fet += `${css.slice(des, fi)}\n@supports not (container-type: size) { @media ${condicio} ${css.slice(obre, fi)} }`; des = fi;
      }
      return { code: fet + css.slice(des), map: null };
    },
  };
}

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
  define: { __VERSIO__: JSON.stringify(version), __DATA__: JSON.stringify(data) },
  plugins: [contenidorsAntics(), viteSingleFile(), mode === 'web' && instalable()],
  build: { target: 'es2022', assetsInlineLimit: 100_000_000, cssMinify: true, outDir: mode === 'web' ? 'dist-web' : 'dist' },
}));
