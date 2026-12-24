// Proves de la versió web als sistemes de debò: Windows, Mac, iPad, iPhone, Android, Chromebook i Linux.
// Un sol guió per a tots els navegadors, amb el protocol WebDriver i sense cap biblioteca. El fa córrer `.github/workflows/sistemes.yml`.
// Ús: npm run build:web && node tests/sistemes.mjs <chrome | edge | firefox | safari | ios | android | webkit | playwright>
//   CONDUCTOR=<programa>  NAVEGADOR=<programa>  APARELL=<nom del simulador>  CAPTURES=<carpeta>  VEU=1 (baixa una veu i la fa parlar)
//   PARTS=finestres,unPlafo,eines,premuda,senseConnexio,veu  MIDES=1180x820,820x1180 (al mòbil, natural,girada)  UA=<agent d'usuari>  ADB=<programa>  GIRA=<ordre que gira l'aparell>
import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as espera } from 'node:timers/promises';

const NAV = process.argv[2] ?? 'chrome', E = process.env, CAPTURES = E.CAPTURES ?? 'captures', PORT = Number(E.PORT ?? 4173), CAMI = '/keryx_assist/';
const ARREL = new URL('../dist-web/', import.meta.url), URL_APP = `http://localhost:${PORT}${CAMI}`;
const llegeix = f => JSON.parse(readFileSync(new URL(`../src/plafons/${f}`, import.meta.url)));
const dades = llegeix('dades.json'), fitxes = llegeix('fitxes.json');
let tactil = !['safari', 'webkit', 'playwright'].includes(NAV); const MOBIL = NAV === 'ios' || NAV === 'android';
mkdirSync(CAPTURES, { recursive: true });

let fets = 0, on = ''; const errors = [], notes = {};
const cal = (ok, que) => { fets++; if (!ok) { errors.push(`${on}: ${que}`); console.log(`  ✗ ${on}: ${que}`); } return ok; };

/* ── Dins de la pàgina: recull els errors i troba les coses pel nom, com ho faria una persona ── */
const AJUDA = () => {
  window.errors = [];
  addEventListener('error', e => window.errors.push(e.message || `no carrega ${e.target?.src || e.target?.href}`), true);
  addEventListener('unhandledrejection', e => window.errors.push(`promesa: ${e.reason?.message ?? e.reason}`));
  const veu = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[inert]'); };
  const nom = e => (e.getAttribute('aria-label') ?? e.textContent).trim();
  const ambit = () => [...document.querySelectorAll('dialog[open]')].at(-1) ?? document;
  window.T = {
    veu, nom,
    troba: (sel, t) => [...ambit().querySelectorAll(sel)].find(e => veu(e) && (t == null || nom(e) === t || nom(e).startsWith(t.endsWith('…') ? t.slice(0, -1) : '\0'))),
    /** On s'ha de tocar i si hi ha alguna cosa a sobre que ho tapi. */
    lloc(sel, t) {
      const e = T.troba(sel, t); if (!e) return null;
      let r = e.getBoundingClientRect();
      if (r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth || e.closest('.interior')) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); }
      const x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
      return { x, y, tapat: !h ? 'fora de la pantalla' : e.contains(h) || h.contains(e) ? '' : `${h.tagName}.${h.className}` };
    },
    text: () => document.querySelector('.missatge .cos')?.textContent ?? '',
    /** El que es veu malament a la pantalla d'ara. */
    malament() {
      const m = [], d = document.documentElement, A = ambit(), W = innerWidth, H = innerHeight, id = e => `${e.tagName.toLowerCase()}.${e.className?.baseVal ?? e.className} «${nom(e).slice(0, 30)}»`;
      if (d.scrollWidth > W + 1) m.push(`la pàgina es desborda ${d.scrollWidth - W} px`);
      for (const i of A.querySelectorAll('img')) if (veu(i) && !(i.complete && i.naturalWidth > 0)) m.push(`imatge sense dibuixar: ${i.className || i.alt}`);
      for (const b of A.querySelectorAll('button, select')) if (veu(b)) {
        const r = b.getBoundingClientRect(), t = b.querySelector('.text');
        if (b.tagName === 'BUTTON' && !b.matches('.targeta, .tecla') && b.scrollWidth > b.clientWidth + 1) m.push(`el text no hi cap: ${id(b)}`);
        if (r.right > W + 1 || r.left < -1) m.push(`surt pel costat: ${id(b)}`);
        if (A === document && document.querySelector('.treball') && !b.matches('.tecla') && (r.bottom > H + 1 || r.top < -1)) m.push(`surt de la pantalla: ${id(b)}`);
        if (t && getComputedStyle(t).position !== 'absolute' && b.matches('.boto:not(.interior .boto)') && t.getClientRects().length > 1 && b.closest('.cap')) m.push(`text en dues línies: ${id(b)}`);
      }
      for (const s of A.querySelectorAll('svg.icona')) { const r = s.getBoundingClientRect(); if (veu(s.parentElement) && (r.width < 10 || r.height < 10)) m.push(`icona massa petita: ${id(s.parentElement)}`); }
      const f = document.querySelector('.full'), c = f?.getBoundingClientRect();
      if (c) {
        if (Math.abs(c.width / c.height - 841.89 / 595.28) > .01) m.push(`el full no té la proporció A4: ${c.width}x${c.height}`);
        if (c.left < -1 || c.right > W + 1 || c.top < -1 || c.bottom > H + 1) m.push(`el full surt de la pantalla: ${JSON.stringify(c)} de ${W}x${H}`);
        const toca = e => { const r = e.getBoundingClientRect(); return r.right > c.left + 1 && r.left < c.right - 1 && r.bottom > c.top + 1 && r.top < c.bottom - 1; };
        for (const e of document.querySelectorAll('.eines, .missatge, .dalt .eina')) if (veu(e) && toca(e)) m.push(`${id(e)} trepitja el full`);
      }
      const q = A.matches?.('dialog') ? A.getBoundingClientRect() : null;
      if (q) {
        if (q.left < -1 || q.right > W + 1 || q.top < -1 || q.bottom > H + 1) m.push(`el diàleg surt de la pantalla: ${JSON.stringify(q)}`);
        const i = A.querySelector('.interior'); if (i && i.scrollWidth > i.clientWidth + 1) m.push(`el diàleg es desborda ${i.scrollWidth - i.clientWidth} px: ${[...i.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > i.getBoundingClientRect().left + i.clientWidth + 1).slice(0, 6).map(e => `${id(e)} ${JSON.stringify(e.getBoundingClientRect())}`).join(' · ')}`);
        if (i && i.scrollHeight > i.clientHeight + 1) { i.scrollTop = 1e6; if (i.scrollTop < 1) m.push('el diàleg no es pot desplaçar'); i.scrollTop = 0; }
      }
      if (!document.querySelector('[data-ple]') && !document.fonts.check('700 17px "Atkinson Hyperlegible"')) m.push('la lletra Atkinson no s’ha carregat');
      return m;
    },
    quieta: () => !document.querySelector('.marxa') && !(document.getAnimations?.() ?? []).some(a => a.animationName !== 'parpelleja' && a.playState === 'running'),
  };
};

/* ── Un servidor com el de GitHub Pages, que es pot aturar i on es pot pujar una versió nova ── */
const TIPUS = { html: 'text/html; charset=utf-8', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png' };
let viu = true, nova = false;
const servidor = createServer((q, r) => {
  if (!viu) { q.socket.destroy(); return; }
  const cami = new URL(q.url, 'http://x').pathname, f = cami === CAMI ? 'index.html' : cami.startsWith(CAMI) ? cami.slice(CAMI.length) : '', u = f && new URL(f, ARREL);
  if (!u || !existsSync(u)) { r.writeHead(404).end(); return; }
  let t = readFileSync(u);
  if (f === 'index.html') t = t.toString().replace('<head>', () => `<head><script>(${AJUDA})()</script>${nova ? '<meta name="prova" content="nova">' : ''}`);
  if (f === 'sw.js' && nova) t = t.toString().replace(/assist-[\d.]+-\w+/, 'assist-9.9.9-nova');
  r.writeHead(200, { 'content-type': TIPUS[f.split('.').pop()] ?? 'text/plain', 'cache-control': 'max-age=600' }).end(t);
});
await new Promise(be => servidor.listen(PORT, be));

/* ── WebDriver ── */
const base = PORT + 1000, conductor = { chrome: 'chromedriver', android: 'chromedriver', edge: 'msedgedriver', firefox: 'geckodriver', safari: 'safaridriver', webkit: 'WebKitWebDriver' }[NAV];
const pont = NAV === 'playwright' ? (await import('./playwright.mjs')).ordre : NAV === 'ios' ? (await import('./appium.mjs')).ordre : null;
const proces = pont ? null : spawn(E.CONDUCTOR ?? conductor, conductor === 'safaridriver' ? ['-p', base] : [`--port=${base}`], { stdio: ['ignore', 'ignore', 'inherit'] }); proces?.on('error', e => { console.error(e.message); process.exit(1); });
let sessio = '', amfitrio = '127.0.0.1';
async function wd(metode, cami, cos, massa = 120_000) {
  if (pont) return pont(metode, cami, cos);
  const r = await fetch(`http://${amfitrio}:${base}${sessio}${cami}`, { method: metode, signal: AbortSignal.timeout(massa), ...(metode === 'POST' && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(cos ?? {}) }) });
  const j = await r.json(); if (!r.ok) throw Object.assign(new Error(`${cami}: ${j.value?.error} ${String(j.value?.message).split('\n')[0]}`), { tot: j.value?.message }); return j.value;
}
const executa = (f, ...a) => wd('POST', '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: a });
const executaAsync = (f, ...a) => wd('POST', '/execute/async', { script: `const fi = arguments[arguments.length - 1]; (${f}).apply(null, [...arguments].slice(0, -1)).then(fi, e => fi({ error: String(e) }))`, args: a });
async function fins(f, a = [], massa = 8000, que = '') {
  if (NAV === 'ios') massa *= 3;   // els simuladors van molt a poc a poc
  const t = Date.now(); let v, darrer;
  do { try { v = await executa(f, ...a); if (v) return v; } catch (e) { darrer = e; } await espera(100); } while (Date.now() - t < massa);
  throw new Error(`no arriba: ${que || String(f).slice(0, 120)}${darrer ? ` (${darrer.message})` : ''}`);
}
/** Tocs de debò, un darrere l'altre: [x, y, ms que es manté]. */
async function toca(...punts) {
  const actions = punts.flatMap(([x, y, ms = 40]) => [{ type: 'pointerMove', duration: 0, origin: 'viewport', x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: ms }, { type: 'pointerUp', button: 0 }, { type: 'pause', duration: 40 }]);
  await wd('POST', '/actions', { actions: [{ type: 'pointer', id: tactil ? 'dit' : 'ratoli', parameters: { pointerType: tactil ? 'touch' : 'mouse' }, actions }] }); if (NAV === 'ios') await espera(250);   // l'iPad fa el clic una mica després d'aixecar el dit
}
/** Un dit que llisca pel plafó, com en un encercament. */
async function llisca(x, y, dx, dy) {
  const passos = Array.from({ length: 6 }, (_, i) => ({ type: 'pointerMove', duration: 50, origin: 'viewport', x: Math.round(x + dx * (i + 1) / 6), y: Math.round(y + dy * (i + 1) / 6) }));
  await wd('POST', '/actions', { actions: [{ type: 'pointer', id: 'dit', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, origin: 'viewport', x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, ...passos, { type: 'pointerUp', button: 0 }] }] }); await espera(NAV === 'ios' ? 1200 : 300);
}
async function prem(sel, nom, ms) {
  let l = await fins((s, n) => T.quieta() && T.lloc(s, n), [sel, nom ?? undefined], 8000, `trobar ${sel} «${nom ?? ''}»`);
  // En desplaçar la pàgina, les barres del Safari del mòbil s'encongeixen i ho mouen tot: es toca quan ja és quiet.
  if (NAV === 'ios') for (let i = 0; i < 12; i++) { const abans = l; await espera(250); l = await executa((s, n) => T.lloc(s, n), sel, nom ?? undefined) ?? l; if (Math.abs(l.x - abans.x) + Math.abs(l.y - abans.y) < 1) break; }
  cal(!l.tapat, `«${nom ?? sel}» és tapat per ${l.tapat}`); await toca([l.x, l.y, ms]);
}
const boto = (nom, ms) => prem('button', nom, ms);
const text = () => executa(() => T.text());
const quieta = () => fins(() => T.quieta(), [], 6000, 'que s’aturi el moviment').catch(async e => {
  // Diu si és l'app o és que l'aparell virtual ha deixat de dibuixar: quantes imatges fa en mig segon i per on va cada moviment.
  const que = await executaAsync(async () => { let n = 0, seguim = true; const f = () => { n++; if (seguim) requestAnimationFrame(f); }; requestAnimationFrame(f); await new Promise(r => setTimeout(r, 500)); seguim = false; return { imatges: n, visible: document.visibilityState, moviments: document.getAnimations().map(a => [a.effect?.target?.className?.baseVal ?? a.effect?.target?.className, a.animationName, a.playState, a.pending, Math.round(a.currentTime)].join(' ')) }; }).catch(x => x.message);
  throw new Error(`${e.message} ${JSON.stringify(que)}`);
});
/** Al mòbil, la pantalla sencera de l'aparell, amb les barres del sistema i del navegador: el que veu la persona. */
async function foto(nom) {
  await espera(MOBIL ? 400 : 120); const f = `${CAPTURES}/${nom.replace(/[^\w.-]+/g, '-')}.png`;
  if (NAV === 'android') writeFileSync(f, execSync('adb exec-out screencap -p', { maxBuffer: 1e8 }));
  else if (NAV === 'ios') execSync(`xcrun simctl io booted screenshot "${f}"`, { stdio: 'ignore' });
  else writeFileSync(f, Buffer.from(await wd('GET', '/screenshot'), 'base64'));
  if (NAV === 'safari') try { execSync(`screencapture -x "${f.replace('.png', '-pantalla.png')}"`, { stdio: 'ignore' }); } catch { /* sense permís */ }
}
/** Mira la pantalla d'ara i en desa la imatge. */
async function mira(nom, ambFoto = true) { await quieta(); for (const m of await executa(() => T.malament())) cal(false, `${nom}: ${m}`); fets++; if (ambFoto) await foto(`${prefix}${nom}`); }
async function tanca() { await boto('Tanca'); await fins(() => !document.querySelector('dialog'), [], 4000, 'que es tanqui el diàleg'); }
/** Com el botó de recarregar. L'ordre pròpia de WebDriver, al Firefox, se salta la memòria de l'app. */
async function recarrega(f, a, massa, que) { await executa(() => { window.vella = true; setTimeout(() => location.reload(), 30); }); await fins(() => !!window.T && !window.vella, [], massa, que); await fins(f, a, massa, que); }
const obreApp = async () => { await wd('POST', '/url', { url: URL_APP }); await fins(() => !!window.T && !!document.querySelector('.titular, .full'), [], 40_000, 'que s’obri l’app'); };
async function neteja(ajustos = {}) { await executa(a => { localStorage.setItem('assist.ajustos', JSON.stringify(a)); sessionStorage.clear(); localStorage.removeItem('assist.sessio'); }, ajustos); await obreApp(); if (await executa(() => !!document.querySelector('.full'))) { await boto('Canvia de plafó'); await quieta(); } }
async function plafo(id) {
  const nom = await executa(i => document.querySelector(`.graella-plafons [data-plafo="${i}"] strong`)?.textContent, id);
  // Si no s'obre, diu què n'ha arribat a la pàgina: així se sap si el toc s'ha perdut abans.
  await executa(() => { window.tocs = []; window.escolta ??= (() => { for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'click', 'scroll']) addEventListener(t, e => window.tocs.push(`${t} ${Math.round(e.clientX ?? scrollX)},${Math.round(e.clientY ?? scrollY)} ${e.target?.closest?.('[data-plafo]')?.dataset.plafo ?? e.target?.nodeName}`), true); return true; })(); });
  await prem(`.graella-plafons [data-plafo="${id}"]`); await fins(() => !!document.querySelector('.full'), [], 8000, `obrir ${id}`).catch(async e => { throw new Error(`${e.message} ${JSON.stringify(await executa(() => window.tocs))}`); }); await quieta();
  const titol = await executa(() => document.title); cal(titol.startsWith(`${nom} · `), `en tocar «${nom}» s’obre «${titol}»`);
}
const inici = async () => { await boto('Canvia de plafó'); await fins(() => !!document.querySelector('.titular'), [], 5000, 'tornar a l’inici'); await quieta(); };
const NOM = { ESPAI: 'Espai', ERROR: 'Error, esborra l’última lletra' };

/* ── Els onze plafons, tocats com els tocaria l'interlocutor ── */
const perBlocs = id => dades[id].pagines.length > 1 || /blocs|etran/.test(id);
const afegeix = (e, t) => (t === 'ESPAI' ? e + ' ' : t === 'ERROR' ? e.slice(0, -1) : t.length > 1 ? `${e}${/\S$/.test(e) ? ' ' : ''}${t} ` : e + t);
async function unPlafo(id) {
  on = id; await plafo(id); await mira(id);
  const pag = dades[id].pagines[0], f = await executa(() => { const r = document.querySelector('.full').getBoundingClientRect(); return [r.left, r.top, r.width / 841.89]; });
  const mig = r => [f[0] + (r[0] + r[2] / 2) * f[2], f[1] + (r[1] + r[3] / 2) * f[2]];
  let esperat = '';
  if (!perBlocs(id)) {
    // Totes les caselles, amb una sola tirada de tocs.
    const tocs = pag.caselles.flatMap(c => (pag.codis ? [...c.k].map(k => mig(pag.codis.find(x => x.k === k).r)) : [mig(c.r)]));
    for (let i = 0; i < tocs.length; i += 12) await toca(...tocs.slice(i, i + 12));
    for (const c of pag.caselles) esperat = afegeix(esperat, c.t);
    const t = await text(); cal(t === esperat, `en tocar totes les caselles surt «${t}» i no «${esperat}»`);
  } else {
    // Una lletra de cada bloc: el primer toc l'obre i el segon escriu.
    const vistos = new Set(), tria = pag.caselles.filter(c => !vistos.has(c.g) && vistos.add(c.g));
    for (const c of tria) {
      const sol = id === 'etran-per-passos-color' && ['ESPAI', 'ERROR'].includes(c.t);
      await toca(mig(c.r));
      if (!sol) {
        cal(await text() === esperat, `el primer toc sobre ${c.t} ja escriu`); await quieta();
        if (c === tria[1]) await mira(`${id}-obert`);
        if (pag.codis) await toca(mig(pag.codis.find(x => x.k === c.k).r)); else await prem('.tecla', NOM[c.t] ?? c.t);
      }
      esperat = afegeix(esperat, c.t); await quieta();
      const t = await text(); cal(t === esperat, `després de ${c.t} hi ha «${t}» i no «${esperat}»`);
      await fins(() => !document.querySelector('.peca'), [], 1000).catch(() => cal(false, `després de ${c.t} no torna a tots els blocs`));
    }
  }
  if (esperat) await boto('Esborra-ho tot'); await inici();
}

/* ── Els botons, el missatge i les opcions de l'interlocutor ── */
async function eines() {
  on = 'eines'; await plafo('plafo-aeiou');
  { const d = await executa(() => { const [a, b, c] = ['.missatge', '.missatge .cursor', '.missatge .buit'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top + r.height / 2; }); return [b - a, c - a]; }); cal(d.every(x => Math.abs(x) < 8), `el missatge no queda centrat: ${d.map(Math.round)}`); }
  for (const t of 'HOLA') await prem('.tecla', t);
  cal(await text() === 'HOLA', `s'ha escrit «${await text()}»`);
  await boto('Esborra l’última lletra'); cal(await text() === 'HOL', 'no esborra la lletra'); await boto('Desfés'); cal(await text() === 'HOLA', 'no desfà'); await boto('Refés'); cal(await text() === 'HOL', 'no refà'); await boto('Desfés');
  await prem('.tecla', 'Espai'); for (const t of 'SOL') await prem('.tecla', t); await boto('Esborra l’última paraula'); cal((await text()).trim() === 'HOLA', `en esborrar la paraula queda «${await text()}»`);
  // Tocar entremig del text hi porta el cursor.
  const lloc = await executa(() => { const n = document.querySelector('.missatge .cos').firstChild, r = document.createRange(); r.setStart(n, 1); r.setEnd(n, 2); const c = r.getBoundingClientRect(); return [c.left + 2, c.top + c.height / 2]; });
  await executa(() => { window.clics = []; for (const t of ['pointerdown', 'pointercancel', 'click']) addEventListener(t, e => { const c = document.caretRangeFromPoint?.(e.clientX, e.clientY); window.clics.push([t, e.clientX, e.clientY, e.target.className, c?.startContainer.data ?? c?.startContainer.className, c?.startOffset]); }, true); });
  await toca(lloc); await fins(() => window.clics.some(c => c[0] === 'click'), [], 3000).catch(() => {}); const clics = await executa(() => window.clics.splice(0));
  await prem('.tecla', 'X'); cal((await text()).trim() === 'HXOLA', `tocar el missatge a ${lloc.map(Math.round)} no hi porta el cursor: «${await text()}» ${JSON.stringify(clics)}`); await boto('Desfés');
  await boto('Més lletres i signes'); await mira('lletres'); await tanca();
  await boto('Ajuda d’aquest plafó'); await mira('ajuda'); await tanca();
  await boto('Esborra-ho tot'); cal(await text() === '', 'la paperera no ho esborra tot'); await boto('Desfés', 40); cal((await text()).trim() === 'HOLA', 'la paperera no es pot desfer');
  // Tornar a carregar la pàgina no perd el missatge.
  await recarrega(() => T.text().includes('HOLA'), [], 15_000, 'conservar el missatge en recarregar'); await quieta();
  if (!MOBIL) {
    await wd('POST', '/actions', { actions: [{ type: 'key', id: 'teclat', actions: [...' si'].flatMap(k => [{ type: 'keyDown', value: k }, { type: 'keyUp', value: k }]) }] });
    cal(/HOLA +SI/.test(await text()), `el teclat físic escriu «${await text()}»`); for (let i = 0; i < 3; i++) await boto('Desfés');
  }
  on = 'pantalla completa'; const mida = await executa(() => [innerWidth, innerHeight].join()); await boto('Pantalla completa'); await espera(1200); await mira('completa');
  notes[`pantalla completa ${prefix}`] = await executa(() => ({ navegador: !!document.fullscreenElement, full: Math.round(document.querySelector('.full').getBoundingClientRect().width), finestra: [innerWidth, innerHeight] }));
  if (NAV === 'ios') cal(await executa(() => !document.fullscreenElement), 'demana la pantalla completa del Safari, que s’acaba en lliscar el dit avall');
  if (tactil) {
    const f = await executa(() => { const r = document.querySelector('.full').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 4, 0, r.height / 2]; }); await llisca(...f);
    cal(await executa(() => 'ple' in document.querySelector('.quadre').dataset), 'lliscar el dit avall pel plafó fa sortir de la pantalla completa');
  }
  await prem('.tecla', 'B'); cal(/B$/.test(await text()), 'a pantalla completa no escriu'); await boto('Surt de la pantalla completa'); await espera(900); await fins(() => !document.fullscreenElement, [], 5000).catch(() => {});
  await fins(m => [innerWidth, innerHeight].join() === m, [mida], 8000).catch(() => {}); await espera(300);   // les barres del navegador tornen a poc a poc i ho mouen tot
  await mira('de-tornada', false);
  // El Safari 16.4 de Playwright no surt de la pantalla completa ni amb una pàgina de tres línies: allà només es mira què fa l'app.
  const queda = await executa(sol => [!sol && document.fullscreenElement && 'el navegador', 'ple' in document.querySelector('.quadre').dataset && 'l’app'].filter(Boolean).join(' i '), NAV === 'playwright'); cal(!queda, `no surt de la pantalla completa: hi queda ${queda}`);
  await inici();
}
async function premuda() {
  on = 'temps de premuda'; await neteja({ premuda: 600 }); await plafo('plafo-aeiou');
  const l = await executa(() => T.lloc('.tecla', 'B'));
  // Una màquina molt carregada pot allargar un toc de 150 ms més enllà dels 600: es mira quant ha durat de debò i, si no ha estat curt, es repeteix.
  await executa(() => { window.dits = []; for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'contextmenu']) addEventListener(t, e => { window.dits.push([t, Math.round(performance.now()), Math.round(e.timeStamp)]); }, true); });
  let dura = Infinity; for (let i = 0; i < 6; i++) {
    await toca([l.x, l.y, 150]); await fins(() => /up|cancel/.test(window.dits.at(-1)), [], 3000, 'aixecar el dit').catch(() => {});
    const d = await executa(() => window.dits.splice(0)); dura = d.at(-1)?.[0] === 'pointerup' ? d.at(-1)[1] - d[0][1] : Infinity; console.log(`  toc curt: ${JSON.stringify(d)}`);
    if (dura < 550) break;
    if (await text()) { await boto('Desfés'); await executa(() => { window.dits = []; }); }
  }
  cal(dura < 550 && await text() === '', `un toc curt, de ${dura} ms, ha escrit «${await text()}»`);
  await toca([l.x, l.y, 1100]); cal(await text() === 'B', `mantenir premut escriu «${await text()}»`);
  await toca([l.x, l.y, 1900]); cal(await text() === 'BB', `mantenir més temps escriu «${await text()}»`);
  cal(await executa(() => String(getSelection()) === '' && !!document.querySelector('.full')), 'mantenir premut selecciona text'); await foto(`${prefix}premuda`);
  await inici(); await neteja();
}
async function finestres() {
  on = 'inici'; await mira('inici'); cal(await executa(() => document.querySelectorAll('.graella-plafons [data-plafo]').length === 11), 'no hi ha els onze plafons');
  // La primera vegada, el Safari de l'iPhone ensenya un consell propi, i el primer toc només el tanca: es toca un lloc que no fa res.
  if (NAV === 'ios') { await espera(2000); await prem('.titular'); await espera(1000); }
  await boto('Castellano'); await fins(() => document.documentElement.lang === 'es', [], 3000).catch(() => {}); cal(await executa(() => document.documentElement.lang === 'es' && document.querySelector('.idiomes [aria-pressed=true]').textContent.includes('ES')), 'no canvia al castellà'); await mira('inici-es'); await boto('Català');
  on = 'dit mantingut'; await prem('.graella-plafons [data-plafo="plafo-aeiou"]', null, 900); await espera(400);
  cal(await executa(() => String(getSelection()) === ''), 'mantenir el dit sobre una fitxa en selecciona el text'); if (await executa(() => !!document.querySelector('.full'))) await inici();
  on = 'informació'; await boto('Informació de Keryx Assist'); await mira('informacio'); await executa(() => document.querySelector('.institucions').scrollIntoView({ block: 'center' })); await foto(`${prefix}informacio-logos`); await tanca();
  on = 'instal·lació';
  await fins(() => { navigator.serviceWorker.getRegistration().then(r => { window.activa = r?.active?.state === 'activated'; }); return !!window.activa; }, [], 15_000, 'desar l’app per a quan no hi hagi connexió').catch(async e => cal(false, `${e.message} · ${JSON.stringify(await executaAsync(async () => { const r = await navigator.serviceWorker.getRegistration(); return { activa: r?.active?.state, espera: r?.waiting?.state, entra: r?.installing?.state, memories: await caches.keys(), nova: !!document.querySelector('meta[name=prova]') }; }))}`));
  notes.instalable = await executa(() => T.troba('.pas')?.textContent.trim() ?? 'cap botó');
  if (!['chrome', 'edge', 'android'].includes(NAV)) { await prem('.pas'); await mira('instal-passos'); notes.passos = await executa(() => document.querySelector('dialog h3').textContent); await tanca(); }
  on = 'ajustos'; await boto('Ajustos'); await mira('ajustos');
  await boto('Més temps'); await boto('Menys temps'); { const v = await executa(() => document.querySelector('.valor').textContent); cal(v === 'Sense espera', `el temps de premuda queda a «${v}»`); } await boto('Grans'); await executa(() => document.querySelector('dialog .camps').scrollIntoView({ block: 'center' })); await foto(`${prefix}ajustos-veu`); await tanca();
  await plafo('plafo-blocs-codi-color'); await mira('botons-grans'); await inici();
  await boto('Ajustos'); await boto('Petits'); await tanca();
}
/* ── Sense connexió i amb una versió nova ── */
async function senseConnexio() {
  on = 'sense connexió'; await plafo('plafo-aeiou'); for (const t of 'SI') await prem('.tecla', t);
  viu = false; servidor.closeAllConnections();
  try { await recarrega(() => T.text().includes('SI'), [], 15_000, 'obrir-se amb el servidor aturat'); await prem('.tecla', 'M'); cal(await text() === 'SIM', 'sense connexió no escriu'); await mira('sense-connexio'); }
  catch (e) { cal(false, e.message); } finally { viu = true; }
  on = 'versió nova'; nova = true;
  await executaAsync(async () => { await (await navigator.serviceWorker.getRegistration()).update(); return true; });
  await inici(); await fins(() => T.troba('.pas')?.textContent.includes('Actualitza'), [], 20_000, 'el botó «Actualitza»'); await prem('.pas');
  await fins(() => !!document.querySelector('meta[name="prova"]') && document.body.textContent.includes('«SIM»'), [], 15_000, 'posar la versió nova i conservar el missatge');
}
/* ── La veu ── */
async function veu() {
  on = 'veu'; await neteja(); await espera(1500);
  notes.veus = await executa(() => { const v = globalThis.speechSynthesis?.getVoices() ?? []; return { total: v.length, nostres: v.filter(x => /^(ca|es|eu|gl)/i.test(x.lang)).map(x => `${x.name} (${x.lang})${x.localService ? '' : ' en línia'}`).slice(0, 40) }; });
  const una = notes.veus.nostres.find(v => !/en línia/.test(v)), ll = una?.match(/\((\w\w)/)?.[1];
  if (una && !E.SENSE_SISTEMA) {
    await neteja({ llengua: ll }); await plafo('plafo-aeiou'); for (const t of 'HOLA') await prem('.tecla', t); await boto('Parla');
    try { await fins(() => document.querySelector('.dalt .principal').getAttribute('aria-label') === 'Atura la veu', [], 4000, 'començar a parlar'); await fins(() => document.querySelector('.dalt .principal').getAttribute('aria-label') === 'Parla', [], 15_000, 'acabar de parlar'); notes.veuSistema = `parla: ${una}`; }
    catch (e) { notes.veuSistema = `${una}: ${e.message}; ${await executa(() => document.querySelector('.avis')?.textContent ?? '')}`; await boto('Atura la veu').catch(() => {}); }
    await inici();
  }
  if (!E.VEU) return;
  on = 'veu descarregada'; await neteja({ llengua: 'ca' });
  await executa(() => {
    window.sons = []; window.motors = []; const f = AudioBufferSourceNode.prototype.start, g = AudioContext.prototype.resume;
    AudioContext.prototype.resume = function () { const t = performance.now(), x = [this.state]; window.motors.push(x); const fi = c => () => x.push(`${c} ${this.state} ${Math.round(performance.now() - t)} ms`), r = g.apply(this); r.then(fi('sí'), fi('no')); return r; };
    AudioBufferSourceNode.prototype.start = function (...a) { const d = this.buffer.getChannelData(0); let n = 0; for (const x of d) n += x * x; const s = { seg: this.buffer.duration, fort: Math.sqrt(n / d.length), acabat: false, estat: this.context.state }; window.sons.push(s); this.addEventListener('ended', () => { s.acabat = true; }); return f.apply(this, a); };
  });
  await boto('Ajustos'); await prem('.fila', 'Veus per descarregar…').catch(async () => { notes.files = await executa(() => [...document.querySelectorAll('dialog .fila')].map(e => T.nom(e))); throw new Error('no hi ha la fila de les veus per descarregar'); });
  await mira('veus'); await prem('button', 'Descarrega (…'); const t0 = Date.now();
  await fins(() => { const d = [...document.querySelectorAll('dialog[open]')].at(-1).textContent; if (/No s’ha pogut/.test(d)) throw new Error(d.match(/No s’ha pogut[^.]*\./)[0]); return d.includes('Descarregada · funciona'); }, [], 240_000, 'descarregar la veu'); notes.descarrega = `${Math.round((Date.now() - t0) / 1000)} s`;
  await foto(`${prefix}veu-descarregada`); await tancaTots(); viu = false; servidor.closeAllConnections();
  try {
    await plafo('plafo-aeiou'); for (const t of 'BON DIA') await prem('.tecla', t === ' ' ? 'Espai' : t); const t1 = Date.now(); await boto('Parla');
    const r = await fins(() => window.sons.length ? 'sona' : document.querySelector('.avis')?.textContent, [], 90_000, 'sentir la veu descarregada');
    // Una màquina de proves pot no tenir cap sortida de so. Firefox ho nota, i l'app ho ha de dir.
    if (NAV === 'firefox' && process.platform === 'win32' && r.includes('No s’ha pogut reproduir')) { notes.so = `sense sortida de so: «${r}»`; return; }
    if (r !== 'sona') {   // PROVA TEMPORAL
      const mira2 = async que => console.log(`  ${que}: ${JSON.stringify(await executa(() => ({ sons: window.sons.length, motors: window.motors, sessio: [navigator.audioSession?.type, navigator.audioSession?.state], parla: speechSynthesis.speaking, altre: window.altre })))}`);
      await mira2('després de fallar'); await boto('Parla'); await espera(12_000); await mira2('segon toc');
      await executa(() => { const b = document.createElement('button'); b.id = 'altre'; b.textContent = 'altre'; b.style.cssText = 'position:fixed;left:200px;top:300px;width:300px;height:200px;z-index:99;font-size:40px;background:orange'; b.onclick = () => { const c = new AudioContext(), x = window.altre = [c.state]; c.onstatechange = () => x.push('canvi ' + c.state); c.resume().then(() => x.push('sí ' + c.state), e => x.push('no ' + e)); const m = document.createElement('audio'); x.push('toc'); }; document.body.append(b); });
      await prem('button', 'altre'); await espera(8000); await mira2('context nou'); await executa(() => document.getElementById('altre').remove());
      await espera(3000); await boto('Parla'); await espera(12_000); await mira2('tercer toc');
    }
    cal(r === 'sona', `en lloc de sonar, avisa: ${r.trim()} · represes del so: ${JSON.stringify(await executa(() => window.motors))}`); notes.primeraVeu = `${((Date.now() - t1) / 1000).toFixed(1)} s`;
    await fins(() => window.sons[0].acabat, [], 20_000, 'acabar de sentir la veu descarregada').catch(e => cal(false, e.message));
    const [s] = await executa(() => window.sons); notes.so = s; cal(s.seg > .3 && s.fort > .01, `el so no és bo: ${JSON.stringify(s)}`);
  } finally { viu = true; }
  await recarrega(() => !!document.querySelector('.full'), [], 15_000, 'tornar-se a obrir'); await inici();
  await boto('Ajustos'); await fins(() => document.querySelector('dialog').textContent.includes('Ona'), [], 5000, 'conservar la veu descarregada').catch(e => cal(false, e.message)); await tancaTots();
}
async function tancaTots() { for (let i = 0; i < 4 && await executa(() => !!document.querySelector('dialog[open]')); i++) { await boto('Tanca'); await espera(600); } }

/* ── En marxa ── */
const chromium = extra => ({ args: ['--no-first-run', '--no-default-browser-check', '--window-size=1200,900', ...(process.platform === 'linux' && !MOBIL ? ['--no-sandbox'] : []), ...(E.UA ? [`--user-agent=${E.UA}`, '--touch-events=enabled'] : []), ...(E.ARGS?.split(' ') ?? [])], ...(E.NAVEGADOR && { binary: E.NAVEGADOR }), ...extra });
const CAPACITATS = {
  chrome: () => ({ browserName: 'chrome', 'goog:chromeOptions': chromium() }), edge: () => ({ browserName: 'MicrosoftEdge', 'ms:edgeOptions': chromium() }),
  android: () => ({ browserName: 'chrome', 'goog:chromeOptions': { androidPackage: 'com.android.chrome', androidKeepAppDataDir: true, args: ['--no-first-run', '--disable-fre'] } }),
  firefox: () => ({ browserName: 'firefox', 'moz:firefoxOptions': { ...(E.NAVEGADOR && { binary: E.NAVEGADOR }), prefs: { 'intl.accept_languages': 'ca' } } }),
  safari: () => ({ browserName: 'safari' }), ios: () => ({}),
  playwright: () => ({}),
  webkit: () => ({ browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: E.NAVEGADOR ?? '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } }),
};
const pertoca = f => !E.PARTS || E.PARTS.split(',').includes(f.name);
let prefix = '', codi = 0; const comenca = Date.now();
async function prova(f, ...a) {
  try { await f(...a); } catch (e) {
    cal(false, `s’ha aturat: ${e.message}`); try { await foto(`error-${prefix}${on}`); viu = true; await neteja(); } catch (x) { console.log('  no es pot refer:', x.message); }
  }
  const e = await executa(() => window.errors.splice(0)).catch(() => []); if (e.length) cal(false, `errors de la pàgina: ${e.join(' | ')}`);
}
try {
  for (let i = 0; ; i++) { try { await wd('GET', '/status', undefined, 3000); break; } catch (e) { if (i > 80) throw e; amfitrio = amfitrio === '[::1]' ? '127.0.0.1' : '[::1]'; await espera(500); } }
  let r; for (let i = 0; ; i++) { try { r = await wd('POST', '/session', { capabilities: { alwaysMatch: CAPACITATS[NAV]() } }, 300_000); break; } catch (e) { console.log('sessió:', e.tot ?? e.message); if (i > 2) throw e; await espera(5000); } }
  sessio = `/session/${r.sessionId}`; notes.sistema = `${r.capabilities.browserName} ${r.capabilities.browserVersion} · ${r.capabilities.platformName ?? ''} ${r.capabilities['safari:platformVersion'] ?? ''} ${E.APARELL ?? ''}`; console.log(notes.sistema);
  await wd('POST', '/timeouts', { script: 60_000, pageLoad: 90_000 });
  const mides = (E.MIDES ?? (MOBIL ? 'natural,girada' : '1180x820,820x1180')).split(',');
  for (const m of mides) {
    prefix = `${m}-`;
    if (!MOBIL) { const [width, height] = m.split('x').map(Number); await wd('POST', '/window/rect', { x: 0, y: 0, width, height }); if (m !== mides[0]) tactil = false; }   // primer amb el dit i després amb el ratolí
    else if (m === 'girada') { if (NAV === 'ios') await wd('POST', '/orientation', { orientation: 'LANDSCAPE' }); else if (!E.GIRA) break; else execSync(E.GIRA, { stdio: 'inherit' }); await espera(4000); }
    await obreApp(); if (m === mides[0]) { notes.agent = await executa(() => navigator.userAgent); }
    notes[`finestra ${m}`] = await executa(() => `${innerWidth}x${innerHeight} · ${devicePixelRatio}x · tocs ${navigator.maxTouchPoints}`);
    await neteja(); if (pertoca(finestres)) await prova(finestres);
    if (pertoca(unPlafo)) for (const id of Object.keys(dades)) await prova(unPlafo, id);
    for (const f of [eines, ...(m === mides[0] ? [premuda, senseConnexio, veu] : [])]) if (pertoca(f)) await prova(f);
  }
} catch (e) { cal(false, `les proves s’han aturat: ${e.message}`); codi = 1; }
finally { if (sessio) await wd('DELETE', '', undefined, 20_000).catch(() => {}); proces?.kill(); servidor.closeAllConnections(); servidor.close(); }
notes.durada = `${Math.round((Date.now() - comenca) / 1000)} s`;
console.log(JSON.stringify(notes, null, 1)); writeFileSync(`${CAPTURES}/resultat.json`, JSON.stringify({ nav: NAV, fets, errors, notes }, null, 1));
console.log(errors.length ? `${errors.length} de ${fets} fallen:\n${errors.join('\n')}` : `${fets}/${fets} correctes`);
process.exit(errors.length || codi ? 1 : 0);
