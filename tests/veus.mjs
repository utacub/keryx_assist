// Proves de les veus en un navegador real: ajustos, lectura mentre s'escriu i descàrrega de veus Piper.
// Ús: npm run build && node tests/veus.mjs            veus simulades, sense connexió
//     VEUS=<carpeta> node tests/veus.mjs              també fa parlar les veus de debò. A la carpeta hi ha d'haver els .onnx, els
//                                                     .onnx.json i els tres fitxers del motor (les adreces són a src/motor/piper).
import { chromium } from 'playwright-core';
import { existsSync, readFileSync } from 'node:fs';
const URL_APP = new URL('../dist/index.html', import.meta.url), CARPETA = process.env.VEUS;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
let fets = 0; const errors = [];
const cal = (ok, que) => { fets++; if (!ok) errors.push(que); };
const PERMES = { 'access-control-allow-origin': '*' };

/** Un sistema amb quatre veus que apunta què se li demana i acaba cada frase quan se li diu. */
const simula = () => {
  const veu = (name, lang, localService = true) => ({ name, lang, localService, voiceURI: name, default: false });
  const v = [veu('Montse', 'ca-ES'), veu('Joana', 'ca-ES', false), veu('Mónica', 'es-ES'), veu('Carmela', 'gl-ES')];
  window.dites = []; window.triga = 0; window.falla = false;
  let ara = null;
  speechSynthesis.getVoices = () => v;
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  speechSynthesis.speak = u => { ara = u; if (u.text.trim()) window.dites.push({ t: u.text, v: u.voice?.name, r: u.rate, p: u.pitch, vol: u.volume }); setTimeout(() => { if (ara !== u) return; if (window.falla) { u.onerror?.({ error: 'network' }); return; } u.onstart?.(); setTimeout(() => { if (ara === u) { ara = null; u.onend?.(); } }, window.triga); }); };
  speechSynthesis.cancel = () => { ara = null; };
  Object.defineProperty(speechSynthesis, 'speaking', { get: () => !!ara });
};
/** Guarda tot el so que les veus Piper fan sonar. */
const escolta = () => { window.sons = []; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { const d = this.buffer.getChannelData(0); window.sons.push({ seg: this.buffer.duration, fort: Math.sqrt(d.reduce((n, x) => n + x * x, 0) / d.length) }); return s.apply(this, a); }; };

async function obre({ ajustos = {}, plafo, url = URL_APP.href, prepara } = {}) {
  const c = await b.newContext({ viewport: { width: 1180, height: 820 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(6000);
  p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(simula); await p.addInitScript(escolta);
  await prepara?.(p);
  await p.goto(url); await p.evaluate(a => { if (!localStorage.getItem('assist.ajustos')) localStorage.setItem('assist.ajustos', JSON.stringify(a)); }, ajustos); await p.reload();
  if (plafo) { await p.locator(`[data-plafo="${plafo}"]`).click(); await p.locator('.full').waitFor(); } else await p.getByRole('button', { name: 'Ajustos' }).click();
  return p;
}
const tanca = p => p.context().close();
const tecla = (p, t) => p.locator(`.tecla[aria-label="${t}"]`).click({ force: true });
const dites = p => p.evaluate(() => window.dites.map(d => d.t)), estat = p => p.locator('.estat-veu').first().textContent();
const guardat = p => p.evaluate(() => JSON.parse(localStorage.getItem('assist.ajustos')));
const veu = p => p.getByRole('combobox', { name: 'Veu', exact: true }), llengua = p => p.getByRole('combobox', { name: 'Llengua de la veu' });

async function ajustosDeVeu() {
  const p = await obre();
  cal(await llengua(p).locator('option').count() === 6, 'no hi ha les sis llengües');
  cal((await estat(p)).startsWith('Montse · ca-ES'), 'la veu automàtica no és la local: ' + await estat(p));
  await p.getByRole('button', { name: 'Prova la veu' }).click(); await p.waitForFunction(() => dites.length);
  cal((await dites(p))[0] === 'Hola, aquesta és la meva veu.', 'el text de prova no sona');
  await veu(p).selectOption('Joana|ca-ES');
  cal((await guardat(p)).enLinia && await p.getByRole('switch', { name: /Permet veus en línia/ }).isChecked(), 'triar una veu en línia no l’activa');
  await p.getByRole('switch', { name: /Permet veus en línia/ }).uncheck();
  cal(/desactivada/.test(await estat(p)), 'no diu que la veu en línia està desactivada');
  await veu(p).selectOption(''); const max = p.getByRole('slider', { name: 'Velocitat' }); await max.fill('1.5'); await p.getByRole('slider', { name: 'To' }).fill('0.8'); await p.getByRole('slider', { name: 'Volum' }).fill('0.5');
  await p.getByRole('button', { name: 'Prova la veu' }).click(); await p.waitForFunction(() => dites.length > 1);
  const d = await p.evaluate(() => dites.at(-1)); cal(d.v === 'Montse' && d.r === 1.5 && d.p === 0.8 && d.vol === 0.5, 'velocitat, to o volum no s’apliquen: ' + JSON.stringify(d));
  await p.getByRole('button', { name: 'Prova la veu' }).waitFor();                              // la segona prova ja ha acabat
  await p.evaluate(() => { triga = 1e6; }); await p.getByRole('button', { name: 'Prova la veu' }).click(); await p.getByText('Parlant…').waitFor();
  await p.getByRole('button', { name: 'Atura' }).click(); await p.getByRole('button', { name: 'Prova la veu' }).waitFor();
  await p.evaluate(() => { falla = true; }); await p.getByRole('button', { name: 'Prova la veu' }).click(); await p.getByText('No s’ha pogut reproduir la veu.').waitFor();
  await veu(p).selectOption('Joana|ca-ES'); await p.getByRole('button', { name: 'Prova la veu' }).click(); await p.waitForFunction(() => dites.slice(-2).map(d => d.v).join() === 'Joana,Montse'); await p.getByText('No s’ha pogut reproduir la veu.').waitFor(); await veu(p).selectOption('');   // ni l'en línia ni la suplent
  await p.evaluate(() => { falla = false; });
  await llengua(p).selectOption('gl'); cal(await p.getByText('no pronuncien el gallec com una veu gallega').isVisible(), 'en gallec no surt l’avís');
  await llengua(p).selectOption('eu'); cal(/No hi ha cap veu/.test(await estat(p)), 'en basc no diu que no hi ha cap veu');
  await llengua(p).selectOption('fr'); await p.getByRole('button', { name: /^Veus per descarregar/ }).click(); cal(await p.getByText('No hi ha veus per descarregar en aquesta llengua').isVisible(), 'en francès ofereix veus que no hi són');
  await p.keyboard.press('Escape'); await p.reload(); await p.getByRole('button', { name: 'Ajustos' }).click();
  cal(await llengua(p).inputValue() === 'fr' && await p.getByRole('slider', { name: 'Velocitat' }).inputValue() === '1.5', 'els ajustos de veu no es conserven');
  await tanca(p);
}

async function mentreEscrius() {
  const p = await obre({ plafo: 'plafo-aeiou', ajustos: { diuLletres: true, diuParaules: true, diuFrases: true } });
  await p.evaluate(() => { triga = 60; });
  for (const t of ['H', 'O', 'L', 'A', 'Espai']) await tecla(p, t);
  await p.waitForFunction(() => dites.length === 5); cal((await dites(p)).join() === 'hac,o,ela,a,hola', 'lletres i paraula: ' + await dites(p));
  await p.waitForTimeout(150); await p.evaluate(() => { dites.length = 0; }); await p.keyboard.type('NOI.'); await p.waitForFunction(() => dites.length === 4);
  cal((await dites(p)).at(-1) === 'hola noi.', 'frase: ' + await dites(p));
  await p.waitForTimeout(150); await p.evaluate(() => { triga = 1e6; dites.length = 0; }); await tecla(p, 'A'); await tecla(p, 'B'); await p.getByRole('button', { name: 'Parla', exact: true }).click();
  await p.waitForFunction(() => dites.length === 2); cal((await dites(p)).join('|') === 'a|hola noi.ab', '«Parla» no té prioritat: ' + await dites(p));
  await tecla(p, 'C'); await p.waitForTimeout(80); cal((await dites(p)).length === 2, 'una lletra interromp el missatge');
  await p.getByRole('button', { name: 'Atura la veu' }).click(); cal(await p.getByRole('button', { name: 'Parla', exact: true }).isVisible(), 'no s’atura');
  await tanca(p);
  const q = await obre({ plafo: 'plafo-aeiou', ajustos: { llengua: 'eu' } }); await tecla(q, 'A'); await q.getByRole('button', { name: 'Parla', exact: true }).click();
  await q.getByText('No hi ha cap veu en basc').waitFor(); await q.locator('.avis').getByRole('button', { name: 'Ajustos' }).click();
  cal(await llengua(q).evaluate(e => { const r = e.getBoundingClientRect(); return r.top > 0 && r.bottom < innerHeight; }), 'l’avís no porta als ajustos de veu');
  await tanca(q);
}

/* Fitxers buits de la mida que toca: aquí només es comprova la descàrrega. */
const CONFIG = JSON.stringify({ audio: { sample_rate: 22050 }, espeak: { voice: 'ca' }, inference: { noise_scale: 1, length_scale: 1, noise_w: 1 } });
const MIDES = { 'piper_phonemize.wasm': 635_212, 'piper_phonemize.data': 18_077_249, 'ort-wasm-simd.wasm': 10_595_041, 'ca_ES-upc_ona-medium.onnx': 63_221_984 };
async function descarrega() {
  let espera = null, xarxa = true;
  const p = await obre({ prepara: p => p.route(/^https:/, async r => {
    const n = r.request().url().split('/').pop(); if (n.endsWith('.onnx') && espera) await espera;
    if (!xarxa) return r.abort();
    return r.fulfill({ headers: PERMES, body: n.endsWith('.json') ? CONFIG : Buffer.alloc(MIDES[n] ?? 0) }).catch(() => {});
  }) });
  await p.getByRole('button', { name: /^Veus per descarregar/ }).click();
  const d = p.locator('dialog.veus'), baixa = d.getByRole('button', { name: /^Descarrega \(/ });
  cal((await baixa.innerText()).trim() === 'Descarrega (93 MB)', 'la mida no és la bona: ' + (await baixa.innerText()).trim());
  let solta; espera = new Promise(r => { solta = r; }); await baixa.click(); await d.getByText('29 MB de 93 MB').waitFor();
  await d.getByRole('button', { name: 'Cancel·la la descàrrega' }).click(); await d.getByText('Descàrrega cancel·lada.').waitFor(); solta(); espera = null;
  cal((await baixa.innerText()).trim() === 'Descarrega (63 MB)', 'torna a baixar el motor compartit: ' + (await baixa.innerText()).trim());
  xarxa = false; await baixa.click(); await d.getByText('No s’ha pogut desar la veu.').waitFor(); xarxa = true;
  await baixa.click(); await d.getByText('Descarregada · funciona sense connexió').waitFor({ timeout: 20000 }); await d.getByRole('button', { name: 'Veu triada' }).waitFor();
  await d.getByRole('button', { name: 'Tanca' }).click(); cal((await estat(p)).startsWith('Ona · central'), 'la veu descarregada no queda triada: ' + await estat(p));
  cal(await p.getByRole('slider', { name: 'To' }).isDisabled(), 'el to es pot canviar amb una veu Piper');
  await p.reload(); await p.getByRole('button', { name: 'Ajustos' }).click(); await p.getByText('Ona · central · ca-ES · descarregada').first().waitFor();
  await p.getByRole('button', { name: /^Veus per descarregar/ }).click(); await d.getByRole('button', { name: 'Esborra del dispositiu' }).click(); await p.getByRole('button', { name: 'Esborra-la' }).click();
  await d.getByText('Encara no descarregada').waitFor(); cal((await guardat(p)).veus.ca === '', 'la veu esborrada encara està triada');
  await tanca(p);
}

/* En una pàgina que no deixa connectar enlloc, com la del prototip, ho ha de dir. */
async function bloquejada() {
  const p = await obre({ url: 'http://prova.test/', prepara: p => p.route('http://prova.test/**', r => r.fulfill({ contentType: 'text/html', body: readFileSync(URL_APP), headers: { 'content-security-policy': "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:" } })) });
  await p.getByRole('button', { name: /^Veus per descarregar/ }).click(); await p.getByRole('button', { name: /^Descarrega \(/ }).click();
  await p.getByText('La pàgina on has obert l’app no permet descarregar veus.').waitFor(); fets++;
  await tanca(p);
}

/** El primer context d'àudio de la pàgina no s'engega mai i no ho diu, com passa de vegades a l'iPad. */
const encalla = () => { const D = AudioContext; let n = 0; window.AudioContext = class extends D { constructor(...a) { super(...a); if (n++) return; Object.defineProperty(this, 'state', { get: () => 'suspended' }); this.resume = () => new Promise(() => {}); } }; };

/* Les veus de debò, una llengua cada vegada: descarregar, triar i parlar. */
const real = ll => async () => {
  const p = await obre({ prepara: async p => { if (ll === 'ca') await p.addInitScript(encalla); await p.route(/^https:/, r => { const f = `${CARPETA}/${decodeURIComponent(r.request().url().split('/').pop())}`; return existsSync(f) ? r.fulfill({ path: f, headers: PERMES }) : r.fulfill({ status: 404, headers: PERMES }); }); } });
  await llengua(p).selectOption(ll); await p.getByRole('button', { name: /^Veus per descarregar/ }).click();
  for (const t of await p.locator('dialog.veus section').all()) { await t.getByRole('button', { name: /^Descarrega \(/ }).click(); await t.getByText('Descarregada · funciona').waitFor({ timeout: 30000 }); }
  await p.locator('dialog.veus').getByRole('button', { name: 'Tanca' }).click(); await p.locator('dialog.veus').waitFor({ state: 'detached' });
  const veus = (await veu(p).locator('option').evaluateAll(o => o.map(x => x.value))).filter(v => v.startsWith('piper:')); cal(veus.length > 0, `${ll}: cap veu Piper`);
  if (ll === 'ca') {
    await veu(p).selectOption(veus[0]); await p.getByRole('button', { name: 'Prova la veu' }).click(); await p.getByText('No s’ha pogut reproduir la veu.').first().waitFor({ timeout: 9000 });
    cal(await p.evaluate(() => sons.length) === 0, 'el context encallat ha sonat');   // el toc següent, dins del bucle, ja ha de sonar
  }
  for (const v of veus) {
    await veu(p).selectOption(v); await p.evaluate(() => { sons.length = 0; }); await p.getByRole('button', { name: 'Prova la veu' }).click();
    await p.waitForFunction(() => sons.length, null, { timeout: 40000 }); const [s] = await p.evaluate(() => sons);
    cal(s.seg > 0.8 && s.seg < 6 && s.fort > 0.01, `${v}: el so no sembla parla: ${JSON.stringify(s)}`);
    await p.getByRole('button', { name: 'Prova la veu' }).waitFor({ timeout: 12000 });          // acaba sola
    cal(!/No s’ha pogut/.test(await estat(p)), `${v}: ${await estat(p)}`);
  }
  await tanca(p);
};

const feines = [ajustosDeVeu, mentreEscrius, descarrega, bloquejada, ...(CARPETA ? ['ca', 'es', 'eu', 'gl'].map(real) : [])];
await Promise.all([1, 2, 3, 4].map(async () => { while (feines.length) { const f = feines.shift(); try { await f(); } catch (e) { errors.push(`${f.name}: ${String(e).replace(/\s+/g, ' ').slice(0, 500)}`); } } }));
await b.close();
console.log(`${fets - errors.length} de ${fets} comprovacions passades`);
errors.forEach(e => console.log(' ✗', e));
process.exit(errors.length ? 1 : 0);
