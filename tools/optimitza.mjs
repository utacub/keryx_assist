// Redueix els SVG dels fulls sense canviar-ne l'aspecte i dona identificadors únics a cada full.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { optimize } from 'svgo';
const dir = new URL('../src/plafons/fulls/', import.meta.url);
let abans = 0, despres = 0;
for (const f of readdirSync(dir).filter(f => f.endsWith('.svg'))) {
  const url = new URL(f, dir), svg = readFileSync(url, 'utf8');
  const { data } = optimize(svg, {
    floatPrecision: 3, multipass: true,
    plugins: [{ name: 'preset-default', params: { overrides: { cleanupIds: false } } }, { name: 'prefixIds', params: { prefix: f.replace('.svg', ''), delim: '_' } }, 'removeDimensions'],
  });
  abans += svg.length; despres += data.length;
  writeFileSync(url, data);
}
console.log(`${Math.round(abans / 1024)} KB → ${Math.round(despres / 1024)} KB`);
