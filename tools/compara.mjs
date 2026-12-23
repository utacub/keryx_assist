// Compara cada full de l'app (SVG) amb la pàgina del PDF original, i dibuixa-hi les zones que es toquen.
// L'única diferència permesa són les marques de retall: es tapen de blanc al PDF, i a l'SVG hi ha d'haver blanc.
// Ús: node tools/compara.mjs <carpeta plafons-alfabetics> <carpeta de sortida>
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { redueix } from './optimitza.mjs';
import { treuRetall } from './retall.mjs';
// Amb un tercer argument (un número) esborra un traç de cada full: serveix per comprovar que la comparació el detecta.
const [origen, sortida, esborra] = process.argv.slice(2);
const dir = new URL('../src/plafons/', import.meta.url);
const dades = JSON.parse(readFileSync(new URL('dades.json', dir)));
const zones = {};
for (const p of Object.values(dades)) for (const pg of [...p.pagines, p.darrere].filter(Boolean)) zones[pg.full] = pg;
const fulls = readdirSync(new URL('fulls/', dir)).map(f => f.replace('.svg', ''));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const W = 1684, H = 1191;
async function un(ctx, full) {
  const [, id, n] = full.match(/(.*)-(\d+)$/);
  execFileSync('pdftocairo', ['-png', '-singlefile', '-f', n, '-l', n, '-scale-to-x', W, '-scale-to-y', H, `${origen}/${id}.pdf`, `${sortida}/pdf-${full}`]);
  const pdf = readFileSync(`${sortida}/pdf-${full}.png`).toString('base64');
  const original = execFileSync('pdftocairo', ['-svg', '-f', n, '-l', n, `${origen}/${id}.pdf`, '-'], { encoding: 'utf8', maxBuffer: 1e8 });
  const { svg: senseMarques, zones: retalls } = treuRetall(redueix(original, full)), notes = senseMarques.match(/<use /g)?.length !== redueix(original, full).match(/<use /g)?.length;
  let codi = readFileSync(new URL(`fulls/${full}.svg`, dir), 'utf8');
  if (esborra) { const usos = codi.match(/<use [^>]*>/g); codi = codi.replace(usos.at(-Number(esborra)), ''); }
  const svg = Buffer.from(codi).toString('base64');
  const p = await ctx.newPage();
  const r = await p.evaluate(async ({ pdf, svg, W, H, z, retalls, notes }) => {
    const im = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(i, 0, 0, W, H); return [c, x]; };
    const [, a] = await im('data:image/png;base64,' + pdf), [cb, bx] = await im('data:image/svg+xml;base64,' + svg);
    // Marques: la línia de cada rectangle i, a les finestres, també el text de dins.
    const u = W / 841.89; a.fillStyle = a.strokeStyle = '#fff'; a.lineWidth = 2.4 * u;
    for (const [x0, y0, x1, y1] of retalls) { const q = [x0 * u, y0 * u, (x1 - x0) * u, (y1 - y0) * u]; a.strokeRect(...q); if (notes) { a.fillRect(...q); } }
    const d1 = a.getImageData(0, 0, W, H).data, d2 = bx.getImageData(0, 0, W, H).data;
    // Cada motor arrodoneix les vores a la seva manera. Per comparar l'aspecte i no l'arrodoniment, es fa la
    // mitjana de cada quadrat de 4 × 4 píxels i es busca la millor coincidència a un píxel o menys de distància
    // (0,18 mm del full). Mig píxel de resta en una vora de contrast màxim fa
    // variar la mitjana 32 de 255; per això és diferent el quadrat que varia més de 45.
    const integral = d => { const I = [0, 1, 2].map(() => new Float64Array((W + 1) * (H + 1))); for (let c = 0; c < 3; c++) for (let y = 0; y < H; y++) { let f = 0; for (let x = 0; x < W; x++) { f += d[(y * W + x) * 4 + c]; I[c][(y + 1) * (W + 1) + x + 1] = I[c][y * (W + 1) + x + 1] + f; } } return I; };
    const m = (I, c, x, y) => (I[c][(y + 4) * (W + 1) + x + 4] - I[c][y * (W + 1) + x + 4] - I[c][(y + 4) * (W + 1) + x] + I[c][y * (W + 1) + x]) / 16;
    const I1 = integral(d1), I2 = integral(d2);
    let diferents = 0, maxim = 0;
    for (let y = 1; y + 5 < H; y += 2) for (let x = 1; x + 5 < W; x += 2) {
      let millor = 255;
      for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) millor = Math.min(millor, Math.max(...[0, 1, 2].map(c => Math.abs(m(I1, c, x + k, y + j) - m(I2, c, x, y)))));
      maxim = Math.max(maxim, millor); if (millor > 45) diferents++;
    }
    let imatge = null;
    if (z) {
      const e = W / 841.89; bx.lineWidth = 3;
      const q = (r, c) => { bx.strokeStyle = c; bx.strokeRect(r[0] * e, r[1] * e, r[2] * e, r[3] * e); };
      z.grups.forEach(g => q(g.r, '#00f')); z.caselles.forEach(c => q(c.r, '#f0f')); (z.codis || []).forEach(c => q(c.r, '#0c0'));
      bx.font = '20px sans-serif'; bx.fillStyle = '#f0f'; z.caselles.forEach(c => bx.fillText(c.t + (c.k ? '/' + c.k : ''), c.r[0] * e + 5, c.r[1] * e + 20));
      imatge = cb.toDataURL('image/png').split(',')[1];
    }
    return { diferents, maxim, imatge };
  }, { pdf, svg, W, H, z: zones[full], retalls, notes });
  if (r.imatge) writeFileSync(`${sortida}/zones-${full}.png`, Buffer.from(r.imatge, 'base64'));
  await p.close();
  return [full, r.diferents, r.maxim.toFixed(0), retalls.length];
}
const ctx = await b.newContext(); const cua = [...fulls], res = [];
await Promise.all([1, 2, 3, 4].map(async () => { while (cua.length) res.push(await un(ctx, cua.shift())); }));
res.sort().forEach(r => console.log(`${r[0]}: ${r[1]} quadrats diferents (variació màxima ${r[2]} de 255)${r[3] ? `, ${r[3]} marques de retall tretes` : ''}`));
await b.close();
console.log(`${res.filter(r => r[1] === 0).length} de ${res.length} fulls sense diferències`);
process.exit(res.some(r => r[1] > 0) ? 1 : 0);
