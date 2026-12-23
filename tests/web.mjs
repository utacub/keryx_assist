// Proves de la versió web en un navegador real: instal·lació, ús sense connexió, versions noves i veu suplent.
// Ús: npm run build:web && node tests/web.mjs
//     VEUS=<carpeta> node tests/web.mjs    també fa parlar una veu Piper de debò amb el servidor aturat
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
const CARPETA = process.env.VEUS, ARREL = new URL('../dist-web/', import.meta.url), CAMI = '/keryx_assist/';
const TIPUS = { html: 'text/html; charset=utf-8', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png' };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
let fets = 0; const errors = [];
const cal = (ok, que) => { fets++; if (!ok) errors.push(que); };

/** Un servidor com el de GitHub Pages, que es pot aturar i on es pot pujar una versió nova. */
async function servidor() {
  let canvi = (_, t) => t, viu = true; const demanats = [];
  const s = createServer((q, r) => {
    const cami = new URL(q.url, 'http://x').pathname; demanats.push(cami);
    if (!viu) { q.socket.destroy(); return; }
    const f = cami === CAMI ? 'index.html' : cami.startsWith(CAMI) ? cami.slice(CAMI.length) : '', u = f && new URL(f, ARREL);
    if (!u || !existsSync(u)) { r.writeHead(404).end(); return; }
    const t = readFileSync(u); r.writeHead(200, { 'content-type': TIPUS[f.split('.').pop()] ?? 'text/plain', 'cache-control': 'max-age=600' });
    r.end(/\.(html|js)$/.test(f) ? canvi(f, t.toString()) : t);
  });
  await new Promise(be => s.listen(0, '127.0.0.1', be));
  return { url: `http://localhost:${s.address().port}${CAMI}`, demanats, atura() { viu = false; s.closeAllConnections(); }, engega() { viu = true; }, puja(f) { canvi = f; }, tanca: () => { s.closeAllConnections(); s.close(); } };
}
/** Veus del sistema simulades. Les que són en línia fallen si `falla` ho diu. */
const simula = () => {
  const veu = (name, lang, localService = true) => ({ name, lang, localService, voiceURI: name, default: false });
  window.sistema = [veu('Montse', 'ca-ES'), veu('Microsoft Joana Online (Natural) - Catalan', 'ca-ES', false)];
  window.dites = []; window.falla = ''; let ara = null;
  speechSynthesis.getVoices = () => window.sistema;
  window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
  speechSynthesis.speak = u => {
    if (u.text.trim()) window.dites.push(`${u.voice.name.replace('Microsoft ', '').split(' ')[0]}: ${u.text}`);
    ara = u; const mal = !u.voice.localService && window.falla;
    if (mal === 'mut') return;
    setTimeout(() => { if (ara !== u) return; if (mal) { u.onerror?.({ error: 'network' }); return; } u.onstart?.(); setTimeout(() => { if (ara === u) { ara = null; u.onend?.(); } }, 30); }, 5);
  };
  speechSynthesis.cancel = () => { ara = null; };
  Object.defineProperty(speechSynthesis, 'speaking', { get: () => !!ara });
};
const comApp = () => { const m = window.matchMedia.bind(window); window.matchMedia = q => (/display-mode: standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : m(q)); };

async function obre(s, { prepara = [], ajustos, ua, mida = { width: 1180, height: 820 } } = {}) {
  const c = await b.newContext({ viewport: mida, reducedMotion: 'reduce', ...(ua && { userAgent: ua, hasTouch: true }) }), p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push(e.message)); for (const f of prepara) await p.addInitScript(f);
  if (ajustos) await p.addInitScript(a => { if (location.protocol !== 'about:' && !localStorage.getItem('assist.ajustos')) localStorage.setItem('assist.ajustos', JSON.stringify(a)); }, ajustos);
  await p.goto(s.url); return p;
}
const desada = p => p.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
const franja = p => p.locator('.franja'), escriu = (p, t) => p.locator(`.tecla[aria-label="${t}"]`).click({ force: true });
const tancaTot = async (p, s) => { await p.context().close(); s.tanca(); };
const obreAeiou = async p => { await p.locator('[data-plafo="plafo-aeiou"]').click(); await p.locator('.full').waitFor(); };
const ajustos = p => p.getByRole('button', { name: 'Ajustos' }).click();

async function instalar() {
  const s = await servidor(), p = await obre(s), cdp = await p.context().newCDPSession(p); await desada(p);
  const m = await cdp.send('Page.getAppManifest'), e = await cdp.send('Page.getInstallabilityErrors');
  cal(!m.errors.length && m.url.endsWith('/keryx_assist/manifest.webmanifest'), 'manifest amb errors: ' + JSON.stringify(m.errors));
  // El mode privat és l'únic impediment acceptable: les proves s'hi fan.
  cal(e.installabilityErrors.every(x => x.errorId === 'in-incognito'), 'no es pot instal·lar: ' + JSON.stringify(e.installabilityErrors));
  const j = JSON.parse(m.data); cal(j.id === '/keryx_assist/', 'l’app no té un id propi');
  for (const i of [...j.icons, ...j.screenshots]) {
    const [w, h] = await p.evaluate(u => new Promise(be => { const i = new Image(); i.onload = () => be([i.naturalWidth, i.naturalHeight]); i.onerror = () => be([0, 0]); i.src = u; }), i.src);
    cal(`${w}x${h}` === i.sizes, `${i.src}: ${w}x${h} i no ${i.sizes}`);
  }
  // Sense proposta del navegador, explica els passos. Amb proposta, la fa servir.
  await franja(p).getByRole('button', { name: 'Instal·la' }).click(); await p.getByText('Edge: obre el menú').waitFor(); await p.keyboard.press('Escape');
  await p.evaluate(() => { window.demanades = 0; const ev = new Event('beforeinstallprompt', { cancelable: true }); ev.prompt = () => { window.demanades++; return Promise.resolve({ outcome: 'accepted' }); }; dispatchEvent(ev); window.aturat = ev.defaultPrevented; });
  await franja(p).getByRole('button', { name: 'Instal·la' }).click(); cal(await p.evaluate(() => demanades === 1 && aturat), 'no fa servir la proposta del navegador');
  await p.evaluate(() => dispatchEvent(new Event('appinstalled'))); await franja(p).waitFor({ state: 'hidden' }); fets++;
  await ajustos(p); await p.getByText('App instal·lada. Ja la pots obrir des de la seva icona.').waitFor(); await p.getByText('ja funcionen sense connexió').waitFor(); fets += 2;
  await tancaTot(p, s);
  // L'avís s'amaga per sempre si es tanca.
  const s2 = await servidor(), q = await obre(s2); await franja(q).getByRole('button', { name: 'Amaga aquest avís' }).click(); await q.reload(); await q.locator('.targeta').first().waitFor(); cal(await franja(q).isHidden(), 'l’avís d’instal·lar torna a sortir');
  await tancaTot(q, s2);
}
async function passosIpad() {
  const s = await servidor(), p = await obre(s, { mida: { width: 820, height: 1180 }, prepara: [() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 })], ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15' });
  await franja(p).getByRole('button', { name: 'Instal·la' }).click(); cal((await p.locator('dialog h3').first().innerText()) === 'iPad i iPhone', 'a l’iPad no explica primer els passos de l’iPad');
  await tancaTot(p, s);
}

/* Amb el servidor aturat de debò, l'app s'ha d'obrir i s'ha de poder fer servir tota. */
async function senseConnexio() {
  const s = await servidor(), p = await obre(s, { prepara: [simula] }); await desada(p); s.atura(); s.demanats.length = 0;
  await p.context().setOffline(true); const fora = []; p.on('request', r => { if (/^https?:/.test(r.url()) && !r.url().startsWith(s.url)) fora.push(r.url()); }); p.on('requestfailed', r => errors.push('sense connexió, falla ' + r.url()));
  await p.goto('about:blank'); await p.goto(s.url); const ids = await p.locator('[data-plafo]').evaluateAll(l => [...new Set(l.map(x => x.dataset.plafo))]); cal(ids.length === 11, `sense connexió hi ha ${ids.length} plafons`);
  for (const id of ids) {
    await p.locator(`.graella-plafons [data-plafo="${id}"]`).click(); await p.locator('.full').waitFor(); await p.waitForTimeout(60);
    cal(await p.evaluate(() => [...document.querySelectorAll('.full img')].length > 0 && [...document.querySelectorAll('.full img')].every(i => i.complete && i.naturalWidth > 0)), `${id}: el plafó no es dibuixa sense connexió`);
    await p.getByRole('button', { name: 'Ajuda' }).first().click(); await p.locator('dialog[open]').waitFor(); await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({ state: 'detached' });
    await p.getByRole('button', { name: 'Canvia de plafó' }).click(); await p.locator('.titular').waitFor();
  }
  await obreAeiou(p); for (const t of 'HOLA') await escriu(p, t); await p.getByRole('button', { name: 'Parla', exact: true }).click(); await p.waitForFunction(() => dites.length); cal((await p.evaluate(() => dites))[0].startsWith('Montse: '), 'sense connexió no parla la veu del dispositiu');
  await p.reload(); await p.locator('.missatge .cos').filter({ hasText: 'HOLA' }).waitFor(); fets++;
  for (const x of ['index.html', '?des=icona']) { await p.goto(s.url + x); await p.locator('.full').waitFor(); fets++; }
  // El navegador mira pel seu compte si hi ha un sw.js nou: que no el trobi no té cap efecte.
  const demanats = [...fora, ...s.demanats].filter(x => !x.endsWith('/sw.js')); cal(!demanats.length, 'demana coses a la xarxa: ' + demanats.join(' '));
  await tancaTot(p, s);
}

/* Una versió nova no entra mai sola enmig d'un missatge. */
async function versioNova() {
  const s = await servidor(), p = await obre(s, { prepara: [comApp, simula] }); await desada(p); await obreAeiou(p); for (const t of 'HOLA') await escriu(p, t);
  s.puja((f, t) => (f === 'sw.js' ? t.replace(/assist-[\d.]+-\w+/, 'assist-9.9.9-nova') : t.replace('<title>', '<meta name="prova" content="nova"><title>')));
  await p.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update()); await p.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).waiting);
  const nova = () => p.locator('meta[name="prova"]').count();
  await p.reload(); await p.locator('.missatge .cos').filter({ hasText: 'HOLA' }).waitFor(); cal(await nova() === 0, 'la versió nova ha entrat sola');
  await p.getByRole('button', { name: 'Canvia de plafó' }).click(); await franja(p).getByText('Hi ha una versió nova').waitFor(); await franja(p).getByRole('button', { name: 'Actualitza' }).click();
  await p.waitForFunction(() => document.querySelector('meta[name="prova"]')); await p.getByText('«HOLA»').waitFor(); fets += 2;
  cal(JSON.stringify(await p.evaluate(async () => { await caches.open('keryx-prova'); return (await caches.keys()).filter(k => k.startsWith('assist-')); })) === '["assist-9.9.9-nova"]', 'queden memòries velles');
  s.atura(); await p.reload(); await p.getByText('«HOLA»').waitFor(); cal(await nova() === 1, 'sense connexió torna la versió vella');
  await tancaTot(p, s);
}

const JOANA = { enLinia: true, veus: { ca: 'Microsoft Joana Online (Natural) - Catalan|ca-ES' } };
const digues = async (p, n) => { await p.evaluate(() => { dites.length = 0; }); await p.getByRole('button', { name: 'Parla', exact: true }).click(); await p.waitForFunction(n => dites.length >= n, n, { timeout: 9000 }); await p.getByRole('button', { name: 'Parla', exact: true }).waitFor(); return p.evaluate(() => dites.map(d => d.split(':')[0]).join(' ')); };
async function veuSuplent() {
  const s = await servidor(), p = await obre(s, { prepara: [comApp, simula], ajustos: JOANA }); await desada(p); await obreAeiou(p); for (const t of 'HOLA') await escriu(p, t);
  cal(await digues(p, 1) === 'Joana', 'amb connexió no parla la veu en línia triada');
  await p.context().setOffline(true); cal(await digues(p, 1) === 'Montse', 'sense connexió no parla la veu local'); await p.locator('.avis').filter({ hasText: 'Sense connexió, mentrestant parla Montse.' }).waitFor(); fets++;
  await p.waitForTimeout(6300); await digues(p, 1); cal(await p.locator('.avis').count() === 0, 'repeteix l’avís de la suplent');
  await ajustos(p); await p.getByText('mentrestant parla Montse').first().waitFor(); cal((await p.getByRole('combobox', { name: 'Veu', exact: true }).inputValue()) === JOANA.veus.ca, 'la tria ha canviat'); await p.keyboard.press('Escape'); await p.locator('dialog').waitFor({ state: 'detached' });
  // Alguns navegadors deixen d'oferir les veus en línia quan no hi ha connexió.
  await p.evaluate(() => { sistema.pop(); }); cal(await digues(p, 1) === 'Montse', 'si la veu en línia desapareix, no parla ningú'); await p.evaluate(() => { sistema.push({ name: 'Microsoft Joana Online (Natural) - Catalan', lang: 'ca-ES', localService: false, voiceURI: 'Microsoft Joana Online (Natural) - Catalan' }); });
  await p.context().setOffline(false); cal(await digues(p, 1) === 'Joana', 'amb la connexió no torna la veu en línia');
  // El dispositiu diu que té xarxa, però la veu en línia falla o no respon.
  await p.evaluate(() => { falla = 'error'; }); cal(await digues(p, 2) === 'Joana Montse', 'si la veu en línia falla, no ho diu la local'); cal(await digues(p, 1) === 'Montse', 'torna a esperar una veu que acaba de fallar');
  await p.evaluate(() => { dispatchEvent(new Event('online')); falla = 'mut'; }); const t0 = Date.now(); cal(await digues(p, 2) === 'Joana Montse' && Date.now() - t0 < 8000, 'si la veu en línia no respon, no ho diu la local');
  // Sense cap veu local, ho explica i conserva el missatge.
  await p.evaluate(() => { sistema.shift(); }); await p.context().setOffline(true); await p.getByRole('button', { name: 'Parla', exact: true }).click(); await p.getByText('Aquesta veu necessita connexió.').waitFor(); fets++;
  await p.context().setOffline(false); await p.evaluate(() => { falla = 'error'; }); await p.getByRole('button', { name: 'Parla', exact: true }).click(); await p.getByText('No s’ha pogut reproduir la veu en línia. Comprova la connexió').waitFor(); cal((await p.locator('.missatge .cos').innerText()).includes('HOLA'), 'es perd el missatge');
  await tancaTot(p, s);
}
/* Instal·lada i sense cap veu local, ho avisa i porta a descarregar-ne una. */
async function faltaVeu() {
  const s = await servidor(), p = await obre(s, { prepara: [comApp, simula, () => { window.sistema.shift(); }] });
  await franja(p).getByText('Falta una veu per a quan no hi hagi connexió').waitFor(); await franja(p).getByRole('button', { name: 'Tria-la' }).click(); await p.getByRole('heading', { name: 'Veus per descarregar · Català' }).waitFor(); await p.keyboard.press('Escape');
  await p.locator('dialog').waitFor({ state: 'detached' }); await ajustos(p); await p.getByText('App instal·lada en aquest dispositiu.').waitFor(); await p.getByText('Cap veu sense connexió en català.').waitFor(); fets += 4;
  cal(await p.getByRole('button', { name: 'Instal·la', exact: true }).isHidden(), 'instal·lada, encara ofereix instal·lar-la');
  await tancaTot(p, s);
}
/* Una veu Piper de debò: es descarrega amb connexió i parla amb el servidor aturat. */
async function piperSenseConnexio() {
  const s = await servidor(), sona = () => { window.sons = []; const f = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { const d = this.buffer.getChannelData(0); window.sons.push([this.buffer.duration, Math.sqrt(d.reduce((n, x) => n + x * x, 0) / d.length)]); return f.apply(this, a); }; };
  const p = await obre(s, { prepara: [comApp, simula, sona, () => { window.sistema.shift(); }], ajustos: JOANA }); await desada(p);
  await p.route(/^https:/, r => { const f = `${CARPETA}/${decodeURIComponent(r.request().url().split('/').pop())}`; return existsSync(f) ? r.fulfill({ path: f, headers: { 'access-control-allow-origin': '*' } }) : r.abort(); });
  await franja(p).getByRole('button', { name: 'Tria-la' }).click(); await p.getByRole('button', { name: /^Descarrega \(/ }).click(); await p.getByText('Descarregada · funciona').waitFor({ timeout: 30000 });
  await p.unroute(/^https:/); s.atura(); await p.context().setOffline(true); await p.goto('about:blank'); await p.goto(s.url); await obreAeiou(p); for (const t of 'HOLA') await escriu(p, t);
  await p.getByRole('button', { name: 'Parla', exact: true }).click(); await p.waitForFunction(() => sons.length, null, { timeout: 40000 }); const [seg, fort] = (await p.evaluate(() => sons))[0]; cal(seg > .3 && fort > .01, `Ona no sona sense connexió: ${seg} s, ${fort}`);
  cal((await p.evaluate(() => dites)).length === 0 && (await p.locator('.avis').innerText()).includes('mentrestant parla Ona'), 'la suplent no és la veu descarregada');
  await tancaTot(p, s);
}
/* El fitxer sol no intenta instal·lar res. */
async function fitxerSol() {
  const u = new URL('../dist/index.html', import.meta.url); if (!existsSync(u)) return;
  const c = await b.newContext(), p = await c.newPage(); await p.goto(u.href); await p.locator('.targeta').first().waitFor(); cal(await franja(p).count() === 0, 'el fitxer sol ofereix instal·lar-se'); await ajustos(p); cal(await p.getByText('Instal·lació i ús sense connexió').count() === 0, 'el fitxer sol té l’apartat d’instal·lació'); await c.close();
}

const feines = [instalar, passosIpad, senseConnexio, versioNova, veuSuplent, faltaVeu, fitxerSol, ...(CARPETA ? [piperSenseConnexio] : [])];
await Promise.all([1, 2, 3, 4].map(async () => { while (feines.length) { const f = feines.shift(); try { await f(); } catch (e) { errors.push(`${f.name}: ${String(e).replace(/\s+/g, ' ').slice(0, 500)}`); } } }));
await b.close();
console.log(`${fets - errors.length} de ${fets} comprovacions passades`);
for (const e of errors) console.log(' ✗', e);
process.exit(errors.length ? 1 : 0);
