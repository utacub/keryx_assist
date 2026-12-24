// Proves de l'app muntada (dist/index.html) en un navegador real, a les mides de tauleta més habituals.
// Ús: npm run build && npm run test:pantalla   (o només una part: node tests/pantalla.mjs escriu | aspecte | moviment | completa | mides)
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const URL_APP = new URL('../dist/index.html', import.meta.url).href;
const dades = JSON.parse(readFileSync(new URL('../src/plafons/dades.json', import.meta.url)));
const fitxes = JSON.parse(readFileSync(new URL('../src/plafons/fitxes.json', import.meta.url)));
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let fets = 0; const errors = [];
const cal = (ok, que) => { fets++; if (!ok) errors.push(que); };

async function obre(opcions, id, ajustos = {}) {
  // Sense moviment, si la prova no el demana: així cada comprovació mira la pantalla ja quieta.
  const c = await b.newContext({ reducedMotion: 'reduce', ...opcions }), p = await c.newPage(); p.setDefaultTimeout(4000);
  p.on('pageerror', e => errors.push(`${id}: ${e.message}`));
  await p.goto(URL_APP);
  if (Object.keys(ajustos).length) { await p.evaluate(a => localStorage.setItem('assist.ajustos', JSON.stringify(a)), ajustos); await p.reload(); }
  if (id) await p.locator('button.targeta').filter({ has: p.locator('strong', { hasText: new RegExp(`^${fitxes[id].nom}$`) }) }).click();
  if (id) await p.locator('.full').waitFor();
  return p;
}
const NOM = { ESPAI: 'Espai', ERROR: 'Error, esborra l’última lletra' };
const tecla = (p, t) => p.locator(`.tecla[aria-label="${NOM[t] ?? t}"]`);
const codi = (p, k) => p.locator(`.tecla[aria-label="${/\d/.test(k) ? 'Número' : 'Color'} ${k}"]`);
const text = p => p.evaluate(() => document.querySelector('.missatge .cos').textContent);
const TAULETA = { viewport: { width: 1180, height: 820 }, hasTouch: true }, AMB_MOVIMENT = { ...TAULETA, reducedMotion: 'no-preference' };
const perBlocs = id => dades[id].pagines.length > 1 || (/blocs|etran/.test(id));
const mig = async l => { const r = await l.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };

/* Cada casella de cada plafó, tocant el mateix que tocaria l'interlocutor, escriu el que hi diu. */
async function escriuTot(id) {
  // Amb les animacions en marxa: no han de bloquejar ni desviar cap toc, per ràpid que sigui.
  const p = await obre(AMB_MOVIMENT, id), pag = dades[id].pagines[0], sol = t => id === 'etran-per-passos-color' && ['ESPAI', 'ERROR'].includes(t);
  let esperat = ''; await p.waitForTimeout(450);
  for (const c of pag.caselles) {
    if (!perBlocs(id) && pag.codis) {
      if (c === pag.caselles[0]) cal(await p.locator('.tecla').count() === 6, `${id}: hi ha caselles actives que no són els sis números`);
      const m = await p.locator('.full').boundingBox(); await p.touchscreen.tap(m.x + (c.r[0] + c.r[2] / 2) / 841.89 * m.width, m.y + (c.r[1] + c.r[3] / 2) / 595.28 * m.height);
      cal(await text(p) === esperat, `${id}: tocar la lletra ${c.t} fa alguna cosa`);
      for (const k of c.k) await codi(p, k).tap({ force: true });
    } else {
      await tecla(p, c.t).tap({ force: true });
      if (perBlocs(id) && !sol(c.t)) {
        cal(await text(p) === esperat, `${id}: el primer toc sobre ${c.t} ja escriu`);
        if (pag.codis) { cal(await p.locator('.tecla').count() === 6, `${id}: al bloc de ${c.t} no hi ha els sis codis`); await codi(p, c.k).tap({ force: true }); } else await tecla(p, c.t).tap({ force: true });
      }
    }
    esperat = c.t === 'ESPAI' ? esperat + ' ' : c.t === 'ERROR' ? esperat.slice(0, -1) : c.t.length > 1 ? `${esperat}${/\S$/.test(esperat) ? ' ' : ''}${c.t} ` : esperat + c.t;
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
  await p.evaluate(() => { for (const e of document.querySelectorAll('.full .capa, .full .tecles, .full .capes')) e.remove(); });
  const z = await p.screenshot({ clip: caixa });
  cal(a.equals(z), `${id}: hi ha alguna cosa pintada sobre el plafó`);
  cal(Math.abs(caixa.width / caixa.height - 841.89 / 595.28) < 0.002, `${id}: el full no té la proporció A4`);
  await p.context().close();
}

const unio = cs => Math.max(...cs.map(c => c.r[0] + c.r[2])) - Math.min(...cs.map(c => c.r[0]));
/* En obrir un bloc: els codis són els impresos, el bloc és gran i al centre, i la resta del full queda en blanc. */
async function blocObert(id) {
  const { codis = [], caselles } = dades[id].pagines[0];
  const p = await obre({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }, id);
  const f = await p.locator('.full').boundingBox(), esc = f.width / 841.89;
  const foto = k => p.screenshot({ clip: { x: f.x + k.r[0] * esc, y: f.y + k.r[1] * esc, width: k.r[2] * esc, height: k.r[3] * esc } });
  const abans = []; for (const k of codis.filter(k => !k.rodo)) abans.push([k, await foto(k)]);
  for (let g = 0; g <= Math.max(...caselles.map(c => c.g)); g++) {
    const nom = `${id}, bloc ${g + 1}`;
    await tecla(p, caselles.find(c => c.g === g).t).click({ force: true }); await p.mouse.move(2, 2); await p.waitForTimeout(260);
    for (const [k, a] of abans) cal(a.equals(await foto(k)), `${nom}: el codi ${k.k} canvia`);
    const b = await p.locator('.peca').boundingBox(), m = { x: b.x + b.width / 2 - f.x - f.width / 2, y: b.y + b.height / 2 - f.y - f.height / 2 };
    cal(Math.abs(m.x) < 1 && Math.abs(m.y) < 1, `${nom}: no és al centre`);
    cal(b.x >= f.x && b.y >= f.y && b.width <= f.width && b.height <= f.height && Math.abs(b.width / esc / unio(caselles.filter(c => c.g === g)) - 1.5) < 0.04, `${nom}: no és un 50 % més gran o surt del full`);
    // Fora del bloc i dels codis, tot ha de ser blanc; a dins, no.
    const zones = [[b.x - f.x, b.y - f.y, b.width, b.height], ...codis.map(k => k.r.map(v => v * esc))].map(z => z.map(v => v * 2));
    const [taques, buides] = await p.evaluate(async ([foto, zones]) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + foto; await i.decode();
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0);
      const tinta = (a, b, w, h) => { const d = x.getImageData(a, b, w, h).data; let n = 0; for (let j = 0; j < d.length; j += 4) if (Math.min(d[j], d[j + 1], d[j + 2]) < 235) n++; return n; };
      const plenes = zones.map(z => tinta(...z.map(Math.round))); x.fillStyle = '#fff'; for (const [a, b, w, h] of zones) x.fillRect(a - 6, b - 6, w + 12, h + 12);
      return [tinta(4, 4, c.width - 8, c.height - 8), plenes.filter(n => n < 500).length];
    }, [(await p.screenshot({ clip: f })).toString('base64'), zones]);
    cal(taques === 0, `${nom}: es veu alguna cosa més (${taques} píxels)`); cal(buides === 0, `${nom}: falten ${buides} codis o el bloc`);
    await p.getByRole('button', { name: 'Torna a tots els blocs' }).click();
    cal(await p.locator('.peca').count() === 0, `${nom}: no es pot tornar a tots els blocs`);
  }
  await p.context().close();
}

/* Temps de premuda: tocar assenyala, mantenir escriu, lliscar no escriu. */
async function premuda() {
  const p = await obre(TAULETA, 'plafo-aeiou'), B = n => p.getByRole('button', { name: n, exact: true });
  await B('Ajustos').tap();
  for (let i = 0; i < 6; i++) await B('Més temps').tap();
  cal(await p.locator('.valor').textContent() === '0,6 s', 'el control no marca 0,6 s');
  await B('Tanca').tap();
  const cdp = await p.context().newCDPSession(p);
  const toc = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
  const [Bb, C, D] = [await mig(tecla(p, 'B')), await mig(tecla(p, 'C')), await mig(tecla(p, 'D'))];
  await toc('touchStart', Bb); await p.waitForTimeout(250);
  cal(await p.locator('.capa .progres').count() === 1, 'no es veu el progrés de la premuda');
  await toc('touchEnd');
  cal(await text(p) === '', 'un toc curt ha escrit'); cal(await p.locator('.marques g:not(.surt) .anell').count() === 1, 'un toc curt no assenyala');
  await toc('touchStart', Bb); await p.waitForTimeout(900); cal(await text(p) === 'B', 'mantenir premut no ha escrit la B'); await p.waitForTimeout(700); await toc('touchEnd');
  cal(await text(p) === 'B', 'mantenir premut ha escrit més d’un cop');
  await toc('touchStart', Bb); await toc('touchMove', C); await p.waitForTimeout(900); await toc('touchMove', D); await p.waitForTimeout(900); await toc('touchEnd');
  cal(await text(p) === 'B', 'lliscar el dit ha escrit');
  await p.reload(); cal(await text(p) === 'B', 'recarregar perd el missatge');
  await B('Canvia de plafó').tap(); await p.locator('button.targeta', { hasText: 'Plafó de blocs amb codi de color' }).tap();
  const G = await mig(tecla(p, 'G'));
  await toc('touchStart', G); await toc('touchEnd'); cal(await p.locator('.peca').count() === 0 && await p.locator('.marques g:not(.surt) .anell').count() === 1, 'un toc curt obre el bloc');
  await toc('touchStart', G); await p.waitForTimeout(900); await toc('touchEnd'); cal(await p.locator('.peca').count() === 1 && await p.locator('.tecla').count() === 6, 'mantenir premut no obre el bloc');
  const T = await mig(codi(p, 'taronja'));
  await toc('touchStart', T); await toc('touchEnd'); cal(await text(p) === 'B' && await p.locator('.marques g:not(.surt) .anell').count() === 2, 'un toc curt al color no assenyala el color i la lletra');
  await toc('touchStart', T); await p.waitForTimeout(900); await toc('touchEnd'); cal(await text(p) === 'BG', 'mantenir premut el color no escriu la lletra');
  await p.context().close();
}

/* El moviment: les peces surten del seu lloc i hi tornen, un toc enmig no les encalla, i en acabar no en queda rastre. */
async function moviment(id) {
  const [tots, un] = dades[id].pagines, { codis } = tots, p = await obre({ ...AMB_MOVIMENT, deviceScaleFactor: 1 }, id);
  const quieta = () => p.waitForFunction(() => !document.getAnimations().some(a => a.animationName !== 'parpelleja')), f = () => p.locator('.full').boundingBox();
  await quieta(); const z = await f(), esc = z.width / 841.89, foto = () => p.screenshot({ clip: { x: Math.ceil(z.x) + 3, y: Math.ceil(z.y) + 3, width: Math.floor(z.width) - 7, height: Math.floor(z.height) - 7 } }), abans = await foto();
  const A = tots.caselles[0], B = tots.caselles.find(c => c.g === 0 && c !== A), lloc = c => [z.x + (c.r[0] + c.r[2] / 2) * esc, z.y + (c.r[1] + c.r[3] / 2) * esc];
  // Primer i últim instant del moviment, amb el rellotge a mà.
  const inicial = async quan => p.evaluate(q => { const m = document.getAnimations().filter(a => a.effect.target?.className === 'peca'); m.forEach(a => { a.pause(); a.currentTime = q ? a.effect.getComputedTiming().endTime - 0.01 : 0; }); const r = [...document.querySelectorAll('.peca')].map(e => e.getBoundingClientRect()); m.forEach(a => a.play()); return [r.length, Math.min(...r.map(c => c.x)), Math.min(...r.map(c => c.y)), Math.max(...r.map(c => c.right)), Math.max(...r.map(c => c.bottom))]; }, quan);
  const seves = tots.caselles.filter(c => c.g === 0), vol = [z.x + Math.min(...seves.map(c => c.r[0])) * esc, z.y + Math.min(...seves.map(c => c.r[1])) * esc, z.x + Math.max(...seves.map(c => c.r[0] + c.r[2])) * esc, z.y + Math.max(...seves.map(c => c.r[1] + c.r[3])) * esc];
  const aprop = (r, que) => cal(r[0] === (un ? 6 : 1) && vol.every((v, i) => Math.abs(v - r[i + 1]) < 8), `${id}: ${que}: ${r.map(Math.round)} i no ${vol.map(Math.round)}`);
  await p.touchscreen.tap(...lloc(A)); aprop(await inicial(false), 'el bloc no surt del seu lloc');
  await p.waitForTimeout(70); await (codis ? codi(p, B.k) : tecla(p, B.t)).tap({ force: true });   // segon toc abans que s'aturi
  cal(await text(p) === B.t, `${id}: el segon toc, amb el bloc en marxa, escriu «${await text(p)}»`);
  aprop(await inicial(true), 'el bloc no torna al seu lloc');
  await quieta(); cal(await p.locator('.peca').count() === 0 && abans.equals(await foto()), `${id}: en tornar, el plafó no queda com estava`);
  await p.touchscreen.tap(...lloc(A)); await quieta(); await p.touchscreen.tap(z.x + 0.5 * z.width, z.y + (un ? 0.5 : 0.985) * z.height); await quieta();
  cal(await p.locator('.full').getAttribute('data-pagina') === '0' && await text(p) === B.t, `${id}: tocar el paper en blanc no torna a tots els blocs`);
  for (let i = 0; i < 4; i++) { await p.touchscreen.tap(...lloc(A)); await p.waitForTimeout(30 * i); await (codis ? codi(p, A.k) : tecla(p, A.t)).tap({ force: true }); await p.waitForTimeout(40); }
  await quieta(); cal(await text(p) === B.t + A.t.repeat(4) && abans.equals(await foto()), `${id}: escriure de pressa falla: ${await text(p)}`);
  await p.context().close();
}

/* Anar i tornar de l'inici, i pantalla completa: només el plafó i una tecla que no tapa cap lletra. */
async function pantalles() {
  const p = await obre(AMB_MOVIMENT, null);
  const quieta = () => p.waitForFunction(() => !document.getAnimations().some(a => a.animationName !== 'parpelleja'));
  await p.evaluate(() => scrollTo(0, 500)); await p.waitForTimeout(50); const y = await p.evaluate(() => scrollY);
  await p.locator('[data-plafo="etran-codi-color"]').tap(); await p.locator('.full').waitFor(); await quieta();
  cal(await p.locator('.marxa').count() === 0, 'la pantalla anterior no marxa');
  await p.getByRole('button', { name: 'Canvia de plafó' }).tap(); await p.locator('.inici').waitFor(); await quieta();
  const m = await p.locator('[data-plafo="etran-codi-color"]').boundingBox(); cal(await p.locator('.marxa').count() === 0 && y > 0 && m.y >= 0 && m.y < 820, 'en tornar, el plafó no és a la vista');
  await p.context().close();
}
async function completa([w, h]) {
  for (const id of w === 1180 && h === 820 ? IDS : ['plafo-blocs']) {
    const nom = `${id}, pantalla completa ${w}×${h}`, p = await obre({ viewport: { width: w, height: h }, hasTouch: true }, id);
    await p.evaluate(() => { document.documentElement.requestFullscreen = undefined; });          // com al mòbil o dins d'una altra pàgina
    await p.getByRole('button', { name: 'Pantalla completa', exact: true }).tap();
    const v = await p.evaluate(() => [...document.querySelectorAll('.treball button:not(.tecla), .missatge')].filter(e => e.getClientRects().length).map(e => e.getAttribute('aria-label')));
    cal(v.length === 1 && v[0] === 'Surt de la pantalla completa', `${nom}: es veuen ${v}`);
    const f = await p.locator('.full').boundingBox(), t = await p.locator('.surt-ple').boundingBox(), esc = f.width / 841.89;
    cal(Math.abs(Math.max(f.width / w, f.height / h) - 1) < 0.01 && f.width <= w + 1 && f.height <= h + 1, `${nom}: el plafó no ocupa tota la pantalla`);
    cal(t.x >= 0 && t.y >= 0 && t.x + t.width <= w && t.y + t.height <= h && t.width >= 36 && t.height >= 36, `${nom}: la tecla per sortir no hi cap`);
    const tapa = dades[id].pagines.flatMap(g => [...g.caselles, ...g.codis ?? []]).filter(c => f.x + (c.r[0] + c.r[2]) * esc > t.x && f.x + c.r[0] * esc < t.x + t.width && f.y + (c.r[1] + c.r[3]) * esc > t.y && f.y + c.r[1] * esc < t.y + t.height).map(c => c.t ?? c.k);
    cal(!tapa.length, `${nom}: la tecla per sortir tapa ${tapa}`);
    await p.locator('.surt-ple').tap(); cal(await p.locator('.missatge').isVisible(), `${nom}: no se'n pot sortir`);
    if (w === 1180) { await p.getByRole('button', { name: 'Pantalla completa', exact: true }).tap(); await p.keyboard.press('Escape'); cal(await p.locator('.missatge').isVisible(), `${nom}: Esc no en surt`); }
    await p.context().close();
  }
}

/* Botons, ajustos, teclat físic, lletres que falten i diàlegs. */
async function eines() {
  const p = await obre({ viewport: { width: 1180, height: 820 } }, 'plafo-aeiou'), B = n => p.getByRole('button', { name: n, exact: true });
  const veus = () => p.evaluate(() => [...document.querySelectorAll('.treball button:not(.tecla)')].filter(e => e.getClientRects().length).map(e => e.getAttribute('aria-label')).join(' | '));
  const DEFECTE = 'Canvia de plafó | Parla | Esborra l’última lletra | Esborra l’última paraula | Desfés | Refés | Més lletres i signes | Esborra-ho tot | Pantalla completa | Ajuda d’aquest plafó | Ajustos';
  cal(await veus() === DEFECTE, 'els botons per defecte no són els que toca: ' + await veus());
  await p.keyboard.type('cafe'); cal(await text(p) === 'CAFE', 'el teclat físic no escriu');
  await B('Més lletres i signes').click(); await B('È').first().click(); await B('?').click(); await p.keyboard.press('Escape');
  cal(await text(p) === 'CAFÈ?', 'accentuar o posar signes falla: ' + await text(p));
  await p.keyboard.type(' NO'); await B('Esborra l’última paraula').click(); cal(await text(p) === 'CAFÈ? ', 'esborrar paraula falla');
  await B('Esborra-ho tot').click(); cal(await text(p) === '', 'la paperera no ho esborra tot');
  const avis = await p.locator('.avis:not(.surt)').boundingBox(), full = await p.locator('.full').boundingBox(); cal(avis.y + avis.height <= full.y + 8, 'l’avís tapa el plafó');
  await p.locator('.avis:not(.surt) button').click(); cal(await text(p) === 'CAFÈ? ', 'no es pot desfer la paperera');
  await B('Ajustos').click();
  cal(await p.locator('.dialeg h3').first().textContent() === 'Temps de premuda', 'el temps de premuda no és el primer ajust');
  const w = async () => (await p.locator('.treball .eina').nth(3).boundingBox()).width, petit = await w();
  await p.locator('.segments button', { hasText: 'Grans' }).click(); cal(await w() > petit * 1.5, 'els botons no es fan grans');
  await p.locator('.segments button', { hasText: 'Mitjans' }).click(); cal(await w() > petit && await w() < petit * 1.5, 'els botons no es fan mitjans');
  for (const n of ['Mostra el missatge en gran', 'Copia el missatge', 'Refés']) await p.locator('.tria-botons label', { hasText: n }).click();
  await B('Tanca').click();
  cal(await veus() === DEFECTE.replace(' | Refés', '').replace('signes |', 'signes | Mostra el missatge en gran | Copia el missatge |'), 'triar els botons falla: ' + await veus());
  await B('Mostra el missatge en gran').click(); cal(await p.locator('.gran-text p').textContent() === 'CAFÈ?', 'mostrar en gran falla'); await B('Gira').click(); await B('Tanca').click();
  await p.reload(); cal(!(await veus()).includes('Refés') && await w() > petit, 'els ajustos dels botons no es conserven');
  await B('Ajuda d’aquest plafó').click(); cal(await p.locator('.passos li').count() === 4, 'l’ajuda no té els quatre passos'); await p.keyboard.press('Escape');
  await tecla(p, 'A').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); cal(await text(p) === 'CAFÈ? B', 'el plafó no funciona amb el teclat: ' + await text(p));
  await B('Canvia de plafó').click(); cal((await p.locator('.continua').textContent()).includes('CAFÈ? B'), 'l’inici no ofereix continuar el missatge');
  await p.locator('button.targeta', { hasText: 'E-Tran amb codi de color' }).click(); cal(await text(p) === 'CAFÈ? B', 'canviar de plafó perd el missatge');
  await B('Espai').click(); cal(await text(p) === 'CAFÈ? B ', 'el botó Espai no surt o no escriu en un plafó sense la tecla ESPAI');
  await p.context().close();
}

/* Mides: tot hi cap, res no se sobreposa, els botons es poden tocar i el plafó és gran. */
const MIDES = [[1180, 820], [1366, 1024], [1024, 768], [1280, 800], [1180, 700], [1024, 600], [820, 1180], [768, 1024], [800, 1280], [720, 900], [390, 844], [360, 740], [844, 390], /* iPhone SE i iPhone 17, amb les barres del Safari */ [375, 549], [667, 311], [750, 338]];
const TOTS = Object.fromEntries(['parla', 'espai', 'lletra', 'paraula', 'desfes', 'refes', 'mes', 'mostra', 'copia', 'tot', 'ajuda'].map(n => [n, true]));
const CASOS = [['plafo-aeiou', {}], ['etran-codi-color', { mida: 'petits', botons: TOTS }], ['etran-codi-numeric', { mida: 'mitjans', botons: TOTS }], ['etran-per-passos', { mida: 'grans', botons: TOTS }]];
async function mida([w, h], [id, aj]) {
  const p = await obre({ viewport: { width: w, height: h } }, id, aj), nom = `${id} ${aj.mida ?? 'per defecte'} ${w}×${h}`;
  await p.keyboard.type('BON DIA'); await p.waitForTimeout(80);
  const r = await p.evaluate(() => {
    const v = [...document.querySelectorAll('.treball button:not(.tecla), .missatge, .full')].filter(e => e.getClientRects().length).map(e => { const c = e.getBoundingClientRect(); return { n: (e.getAttribute('aria-label') ?? (e.className === 'full' ? 'plafó' : e.textContent)).trim(), b: e.tagName === 'BUTTON', x: c.x, y: c.y, w: c.width, h: c.height, talla: e.tagName === 'BUTTON' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) }; });
    const W = innerWidth, H = innerHeight, d = document.documentElement;
    return { v, fora: v.filter(c => c.x < -0.5 || c.y < -0.5 || c.x + c.w > W + 0.5 || c.y + c.h > H + 0.5).map(c => c.n), desplaca: d.scrollWidth > W || d.scrollHeight > H };
  });
  cal(!r.fora.length, `${nom}: fora de la pantalla: ${r.fora}`); cal(!r.desplaca, `${nom}: la pàgina es desplaça`);
  const petits = r.v.filter(c => c.b && (c.w < 39.5 || c.h < 39.5)).map(c => `${c.n} ${c.w.toFixed(0)}×${c.h.toFixed(0)}`); cal(!petits.length, `${nom}: botons massa petits: ${petits}`);
  const talla = r.v.filter(c => c.talla).map(c => c.n); cal(!talla.length, `${nom}: text tallat: ${talla}`);
  const xoc = []; r.v.forEach((a, i) => r.v.slice(i + 1).forEach(c => { if (Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 1 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 1) xoc.push(`${a.n} / ${c.n}`); })); cal(!xoc.length, `${nom}: se sobreposen: ${xoc}`);
  const f = r.v.find(c => c.n === 'plafó'), possible = Math.min(w, h * 841.89 / 595.28);
  const minim = aj.mida === 'grans' ? 0.7 : Math.max(w, h) < 900 ? 0.88 : 0.86; cal(f.w / possible > minim, `${nom}: el plafó només fa el ${(f.w / possible * 100).toFixed(0)} % del que hi cabria`);
  // L'avís no tapa ni el plafó ni cap botó.
  await p.getByRole('button', { name: 'Esborra-ho tot' }).click(); await p.waitForTimeout(500);
  const tapa = await p.evaluate(() => { const q = document.querySelector('.avis'), a = q.getBoundingClientRect(); return [...document.querySelectorAll('.treball button:not(.tecla), .full')].filter(e => { const c = e.getBoundingClientRect(); return Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1; }).map(e => e.getAttribute('aria-label') ?? e.className).concat(q.scrollWidth > q.clientWidth + 1 ? 'el seu text' : []); });
  cal(!tapa.length, `${nom}: l’avís tapa ${tapa}`);
  await p.context().close();
}

const part = process.argv[2];
const BLOCS = Object.keys(dades).filter(id => perBlocs(id) && dades[id].pagines.length === 1);
const IDS = Object.keys(dades), E = IDS.map(id => () => escriuTot(id)), A = [...IDS.map(id => () => mateixPlafo(id)), ...BLOCS.map(id => () => blocObert(id)), premuda, eines], V = [...IDS.filter(perBlocs).map(id => () => moviment(id)), pantalles], C = MIDES.map(m => () => completa(m)), M = MIDES.flatMap(m => CASOS.map(c => () => mida(m, c)));
const PARTS = { escriu: E, aspecte: A, moviment: V, completa: C, mides: M }, feines = PARTS[part] ?? Object.values(PARTS).flat();
await Promise.all([1, 2, 3, 4].map(async () => { while (feines.length) { const f = feines.shift(); try { await f(); } catch (e) { errors.push(String(e).replace(/\s+/g, ' ').slice(0, 700)); } } }));
await b.close();
console.log(`${fets - errors.length} de ${fets} comprovacions passades`);
errors.forEach(e => console.log(' ✗', e));
process.exit(errors.length ? 1 : 0);
