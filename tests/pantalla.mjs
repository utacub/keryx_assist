// Proves de l'app muntada (dist/index.html) en un navegador real, a les mides de tauleta més habituals.
// Ús: npm run build && npm run test:pantalla   (o només una part: node tests/pantalla.mjs plafons | mides)
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const URL_APP = new URL('../dist/index.html', import.meta.url).href;
const dades = JSON.parse(readFileSync(new URL('../src/plafons/dades.json', import.meta.url)));
const fitxes = JSON.parse(readFileSync(new URL('../src/plafons/fitxes.json', import.meta.url)));
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let fets = 0; const errors = [];
const cal = (ok, que) => { fets++; if (!ok) errors.push(que); };

async function obre(opcions, id, mode) {
  const c = await b.newContext(opcions), p = await c.newPage(); p.setDefaultTimeout(4000);
  p.on('pageerror', e => errors.push(`${id}: ${e.message}`));
  await p.goto(URL_APP);
  if (id) await p.locator('button.targeta').filter({ has: p.locator('strong', { hasText: new RegExp(`^${fitxes[id].nom}$`) }) }).click();
  if (mode) await p.locator('.segments button', { hasText: mode }).click();
  return p;
}
const NOM = { ESPAI: 'Espai', ERROR: 'Error, esborra l’última lletra' };
const tecla = (p, t) => p.locator(`.tecla[aria-label="${NOM[t] ?? t}"]`);
const text = p => p.evaluate(() => { const c = document.querySelector('.missatge .cos'); return c.textContent; });

/* Cada casella de cada plafó, tocada de veritat al centre, escriu el que hi diu. */
async function escriuTot(id) {
  const p = await obre({ viewport: { width: 1180, height: 820 }, hasTouch: true }, id);
  let esperat = '';
  for (const c of dades[id].pagines[0].caselles) {
    await tecla(p, c.t).tap({ force: true });
    if (dades[id].pagines.length > 1 && !['ESPAI', 'ERROR'].includes(c.t)) await tecla(p, c.t).tap({ force: true });
    if (c.t === 'SÍ' || c.t === 'NO') {
      cal(await p.locator('.gran-dialeg p').textContent() === c.t, `${id}: ${c.t} no es mostra en gran`);
      await p.locator('.gran-dialeg button', { hasText: 'Tanca' }).tap();
    } else esperat = c.t === 'ESPAI' ? esperat + ' ' : c.t === 'ERROR' ? esperat.slice(0, -1) : esperat + c.t;
    const t = await text(p); cal(t === esperat, `${id}: després de ${c.t} hi ha «${t}» i no «${esperat}»`);
  }
  await p.context().close();
}

/* El plafó en pantalla és píxel a píxel el dibuix del full, sense res a sobre. */
async function mateixPlafo(id) {
  const p = await obre({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }, id);
  await p.waitForTimeout(150);
  const caixa = await p.locator('.full').boundingBox();
  const a = await p.screenshot({ clip: caixa });
  await p.evaluate(() => { for (const e of document.querySelectorAll('.full .capa, .full .tecles')) e.remove(); });
  const z = await p.screenshot({ clip: caixa });
  cal(a.equals(z), `${id}: hi ha alguna cosa pintada sobre el plafó`);
  cal(Math.abs(caixa.width / caixa.height - 841.89 / 595.28) < 0.002, `${id}: el full no té la proporció A4`);
  await p.context().close();
}

/* Temps de premuda: tocar assenyala, mantenir escriu, lliscar no escriu. */
async function premuda() {
  const p = await obre({ viewport: { width: 1180, height: 820 }, hasTouch: true }, 'plafo-aeiou');
  await p.getByRole('button', { name: /Temps de premuda/ }).tap();
  for (let i = 0; i < 6; i++) await p.getByRole('button', { name: 'Més temps' }).tap();
  cal(await p.locator('.valor').textContent() === '0,6 s', 'el control no marca 0,6 s');
  await p.getByRole('button', { name: 'Tanca' }).tap();
  const cdp = await p.context().newCDPSession(p);
  const lloc = async t => { const r = await tecla(p, t).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
  const toc = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
  const B = await lloc('B'), C = await lloc('C'), D = await lloc('D');
  await toc('touchStart', B); await p.waitForTimeout(250);
  cal(await p.locator('.capa .progres').count() === 1, 'no es veu el progrés de la premuda');
  await toc('touchEnd');
  cal(await text(p) === '', 'un toc curt ha escrit'); cal(await p.locator('.capa .anell').count() === 1, 'un toc curt no assenyala');
  await toc('touchStart', B); await p.waitForTimeout(900); cal(await text(p) === 'B', 'mantenir premut no ha escrit la B'); await p.waitForTimeout(700); await toc('touchEnd');
  cal(await text(p) === 'B', 'mantenir premut ha escrit més d’un cop');
  await toc('touchStart', B); await toc('touchMove', C); await p.waitForTimeout(900); await toc('touchMove', D); await p.waitForTimeout(900); await toc('touchEnd');
  cal(await text(p) === 'B', 'lliscar el dit ha escrit');
  await p.locator('.segments button', { hasText: 'Encercament' }).tap();
  const I = await lloc('I'), K = await lloc('K');
  await toc('touchStart', I); await toc('touchEnd'); cal((await p.locator('.guia .que').textContent()) === 'IJKLMN', 'tocar una fila no l’assenyala');
  await toc('touchStart', K); await p.waitForTimeout(900); await toc('touchEnd'); cal((await p.locator('.guia .que').textContent()) === 'I', 'mantenir premuda la fila no passa a les lletres');
  await toc('touchStart', K); await toc('touchEnd'); cal(await text(p) === 'B', 'un toc curt en encercament ha escrit');
  await toc('touchStart', K); await p.waitForTimeout(900); await toc('touchEnd'); cal(await text(p) === 'BK', 'mantenir premuda la lletra no l’escriu en encercament');
  await p.reload(); cal(await text(p) === 'BK', 'recarregar perd el missatge'); cal(/0,6 s/.test(await p.locator('.xip').textContent()), 'el temps de premuda no es conserva');
  await p.context().close();
}

/* Eines, teclat físic, lletres que falten i diàlegs. */
async function eines() {
  const p = await obre({ viewport: { width: 1180, height: 820 } }, 'plafo-aeiou'), B = n => p.getByRole('button', { name: n, exact: true });
  await p.keyboard.type('cafe'); cal(await text(p) === 'CAFE', 'el teclat físic no escriu');
  await B('Més lletres i signes').click(); await B('È').first().click(); await B('?').click(); await p.keyboard.press('Escape');
  cal(await text(p) === 'CAFÈ?', 'accentuar o posar signes falla: ' + await text(p));
  await B('Espai').first().click(); await p.keyboard.type('NO'); await B('Esborra l’última paraula').click(); cal(await text(p) === 'CAFÈ? ', 'esborrar paraula falla');
  await B('Missatge nou').click(); cal(await text(p) === '', 'missatge nou no esborra'); await p.locator('.avis button').click(); cal(await text(p) === 'CAFÈ? ', 'no es pot desfer el missatge nou');
  await B('Mostra').click(); cal(await p.locator('.gran-text p').textContent() === 'CAFÈ?', 'mostrar en gran falla'); await B('Gira').click(); await B('Tanca').click();
  await B('Ajuda d’aquest plafó').click(); cal(await p.locator('.passos li').count() === 4, 'l’ajuda no té els quatre passos'); await p.keyboard.press('Escape');
  await tecla(p, 'A').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); cal(await text(p) === 'CAFÈ? B', 'el plafó no funciona amb el teclat: ' + await text(p));
  await B('Plafons').click(); cal((await p.locator('.continua').textContent()).includes('CAFÈ? B'), 'l’inici no ofereix continuar el missatge');
  await p.locator('button.targeta').nth(3).click(); cal(await text(p) === 'CAFÈ? B', 'canviar de plafó perd el missatge');
  await p.context().close();
}

/* Mides: tot hi cap, res no se sobreposa i els botons són prou grans. */
const MIDES = [[1180, 820], [1366, 1024], [1024, 768], [1280, 800], [1180, 700], [1024, 650], [820, 1180], [768, 1024], [800, 1280], [720, 900], [390, 844], [360, 740], [844, 390]];
const CASOS = [['plafo-aeiou', 'Teclat'], ['plafo-aeiou-numeros', 'Encercament'], ['plafo-blocs-codi-color', 'Mirada'], ['etran-per-passos', 'Encercament']];
async function mida([w, h], [id, mode]) {
  const p = await obre({ viewport: { width: w, height: h } }, id, mode), q = `${id} ${mode} ${w}×${h}`;
  if (mode === 'Mirada') { await tecla(p, 'C').click({ force: true }); await p.locator('[aria-label="Cercle taronja"]').click({ force: true }); }
  for (const gran of [false, true]) {
    if (gran) { const g = p.getByRole('button', { name: 'Plafó més gran' }); if (!await g.isVisible()) break; await g.click(); }
    await p.waitForTimeout(80);
    const r = await p.evaluate(() => {
      const v = [...document.querySelectorAll('.treball button:not(.tecla), .missatge, .full')].filter(e => e.getClientRects().length).map(e => { const c = e.getBoundingClientRect(); return { n: (e.getAttribute('aria-label') ?? e.textContent).trim(), b: e.tagName === 'BUTTON', x: c.x, y: c.y, w: c.width, h: c.height, talla: e.tagName === 'BUTTON' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) }; });
      const W = innerWidth, H = innerHeight, d = document.documentElement;
      return { v, fora: v.filter(c => c.x < -0.5 || c.y < -0.5 || c.x + c.w > W + 0.5 || c.y + c.h > H + 0.5).map(c => c.n), desplaca: d.scrollWidth > W || d.scrollHeight > H,
        guia: [...document.querySelectorAll('.guia:not([hidden]), .guia .que')].filter(e => e.getClientRects().length && e.scrollHeight > e.clientHeight + 1).map(e => e.className) };
    });
    const nom = q + (gran ? ' gran' : ''), min = Math.min(w, h) < 500 ? 32 : 44;
    cal(!r.fora.length, `${nom}: fora de la pantalla: ${r.fora}`); cal(!r.desplaca, `${nom}: la pàgina es desplaça`); cal(!r.guia.length, `${nom}: la guia no hi cap (${r.guia})`);
    const petits = r.v.filter(c => c.b && (c.w < min - 0.5 || c.h < min - 0.5)).map(c => `${c.n} ${c.w.toFixed(0)}×${c.h.toFixed(0)}`); cal(!petits.length, `${nom}: botons petits: ${petits}`);
    const talla = r.v.filter(c => c.talla).map(c => c.n); cal(!talla.length, `${nom}: text tallat: ${talla}`);
    const xoc = []; r.v.forEach((a, i) => r.v.slice(i + 1).forEach(c => { if (Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1) xoc.push(`${a.n} / ${c.n}`); })); cal(!xoc.length, `${nom}: se sobreposen: ${xoc}`);
  }
  await p.context().close();
}

const part = process.argv[2];
const A = [...Object.keys(dades).flatMap(id => [() => escriuTot(id), () => mateixPlafo(id)]), premuda, eines], M = MIDES.flatMap(m => CASOS.map(c => () => mida(m, c)));
const feines = part === 'plafons' ? A : part === 'mides' ? M : [...A, ...M];
await Promise.all([1, 2, 3, 4].map(async () => { while (feines.length) { const f = feines.shift(); try { await f(); } catch (e) { errors.push(String(e).replace(/\s+/g, ' ').slice(0, 700)); } } }));
await b.close();
console.log(`${fets - errors.length} de ${fets} comprovacions passades`);
errors.forEach(e => console.log(' ✗', e));
process.exit(errors.length ? 1 : 0);
