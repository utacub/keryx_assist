// Redueix els SVG dels fulls sense canviar-ne l'aspecte, dona identificadors únics a cada full i en treu les marques de retall.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { optimize } from 'svgo';
import { treuRetall } from './retall.mjs';

export const redueix = (svg, full) => optimize(svg, {
  floatPrecision: 3, multipass: true,
  plugins: [{ name: 'preset-default', params: { overrides: { cleanupIds: false } } }, { name: 'prefixIds', params: { prefix: full, delim: '_' } }, 'removeDimensions'],
}).data;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = new URL('../src/plafons/fulls/', import.meta.url);
  let abans = 0, despres = 0;
  for (const f of readdirSync(dir).filter(f => f.endsWith('.svg'))) {
    const url = new URL(f, dir), svg = readFileSync(url, 'utf8'), net = treuRetall(redueix(svg, f.replace('.svg', ''))).svg;
    abans += svg.length; despres += net.length;
    writeFileSync(url, net);
  }
  console.log(`${Math.round(abans / 1024)} KB → ${Math.round(despres / 1024)} KB`);
}
