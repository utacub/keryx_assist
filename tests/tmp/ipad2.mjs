// Diagnosi: per què el plafó queda desplaçat a l'iPad ajagut, i què fa la pantalla completa del Safari quan es toca o s'hi arrossega el dit.
import { execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { setTimeout as espera } from 'node:timers/promises';
mkdirSync('captures', { recursive: true });
createServer((q, r) => { const c = new URL(q.url, 'http://x').pathname.replace('/keryx_assist/', ''), f = `dist-web/${c || 'index.html'}`; if (c === 'sw.js' || !existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': c.endsWith('.webmanifest') ? 'application/manifest+json' : c.endsWith('.png') ? 'image/png' : 'text/html; charset=utf-8' }).end(readFileSync(f)); }).listen(4173);
const { ordre } = await import('../appium.mjs');
const js = (f, ...a) => ordre('POST', '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: a });
const mobil = (nom, a) => ordre('POST', '/execute/sync', { script: `mobile: ${nom}`, args: [a] });
const toca = (x, y) => ordre('POST', '/actions', { actions: [{ actions: [{ type: 'pointerMove', x, y }, { type: 'pointerDown' }, { type: 'pointerUp' }] }] });
let n = 0; const foto = nom => execSync(`xcrun simctl io ${process.env.UDID} screenshot captures/${String(++n).padStart(2, '0')}-${nom}.png`, { stdio: 'ignore' });
const mida = () => js(() => {
  const u = {}; for (const h of ['100%', '100vh', '100dvh', '100svh', '100lvh', 'env(safe-area-inset-top)', 'env(safe-area-inset-bottom)']) { const d = document.createElement('div'); d.style.cssText = `position:absolute;top:0;width:1px;height:${h}`; document.documentElement.append(d); u[h] = Math.round(d.getBoundingClientRect().height); d.remove(); }
  const f = document.createElement('div'); f.style.cssText = 'position:fixed;inset:0;visibility:hidden'; document.body.append(f); const F = f.getBoundingClientRect(); f.remove();
  const r = s => { const e = document.querySelector(s); if (!e) return null; const c = e.getBoundingClientRect(); return [c.top, c.bottom].map(Math.round); }, d = document.documentElement, v = visualViewport;
  return { dins: [innerWidth, innerHeight], client: d.clientHeight, desplacable: d.scrollHeight, scrollY: Math.round(scrollY), vv: [v.height, v.offsetTop, v.pageTop].map(Math.round), fix: [F.top, F.bottom].map(Math.round), treball: r('.treball'), dalt: r('.dalt'), full: r('.full'), u, ple: !!document.fullscreenElement };
});
const pas = async (nom, f) => { let r; try { r = await f?.(); } catch (e) { r = `ERROR ${e.message}`; } await espera(1500); console.log(`## ${nom}${r == null ? '' : ` → ${JSON.stringify(r)}`}\n   ${JSON.stringify(await mida().catch(e => e.message))}`); foto(nom.replace(/[^\w]+/g, '-')); };
const lloc = sel => js(s => { const e = document.querySelector(s); let r = e.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) { e.scrollIntoView({ block: 'center' }); r = e.getBoundingClientRect(); } return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
const tocaA = async sel => { let l = await lloc(sel); for (let i = 0; i < 8; i++) { await espera(300); const m = await lloc(sel); const igual = Math.abs(m[1] - l[1]) < 1; l = m; if (igual) break; } await toca(...l); await espera(1500); };
const boto = nom => js(t => { [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t || b.getAttribute('aria-label') === t).click(); }, nom);
for (let i = 0; i < 60; i++) { try { await ordre('GET', '/status'); break; } catch { await espera(1000); } }
const r = await ordre('POST', '/session'); console.log(JSON.stringify(r)); await ordre('POST', '/timeouts', { script: 60000 });
const VARIANTS = { ara: '', fixa: '.treball{position:fixed;inset:0;height:auto}', dvh: 'html,body,#app{height:100dvh}', tancada: 'html:has(.treball),html:has(.treball) body{overflow:hidden}.treball{position:fixed;inset:0;height:auto}' };
for (const o of ['LANDSCAPE', 'PORTRAIT']) {
  await ordre('POST', '/orientation', { orientation: o }); await espera(3000);
  for (const [v, css] of Object.entries(VARIANTS)) {
    await ordre('POST', '/url', { url: process.env.URL_INICI }); await js(() => { sessionStorage.clear(); localStorage.clear(); }); await ordre('POST', '/url', { url: process.env.URL_INICI }); await espera(1500);
    await js(c => { document.head.append(Object.assign(document.createElement('style'), { textContent: c })); }, css);
    if (v === 'ara') await pas(`${o} ${v} inici`);
    const { dins: [w, h] } = await mida(); await pas(`${o} ${v} desplaça amb el dit`, () => mobil('dragFromToForDuration', { fromX: w / 2, fromY: h - 60, toX: w / 2, toY: h - 260, duration: 0.2 }));
    await pas(`${o} ${v} plafó`, () => tocaA('[data-plafo="etran-codi-color"]'));
    await pas(`${o} ${v} arrossega avall`, () => mobil('dragFromToForDuration', { fromX: w / 2, fromY: h / 2 - 100, toX: w / 2, toY: h / 2 + 150, duration: 0.2 }));
  }
  // Pantalla completa. A dins, la pàgina comença a dalt de tot: els tocs van sense corregir.
  const cru = (x, y) => mobil('tap', { x, y }), text = () => js(() => document.querySelector('.missatge .cos').textContent);
  for (const [v, prepara] of [['ara', null], ['sense gest', () => { for (const t of ['touchstart', 'touchmove']) document.addEventListener(t, e => e.preventDefault(), { passive: false, capture: true }); }]]) {
    await ordre('POST', '/url', { url: process.env.URL_INICI }); await espera(1000); if (await js(() => !document.querySelector('.treball'))) await tocaA('[data-plafo="plafo-aeiou"]'); if (prepara) await js(prepara);
    await js(() => { window.canvis = []; document.addEventListener('fullscreenchange', () => window.canvis.push([Math.round(performance.now()), !!document.fullscreenElement])); });
    const entra = async () => { if (await js(() => !document.fullscreenElement)) { if (await js(() => 'ple' in document.querySelector('.quadre').dataset)) await boto('Surt de la pantalla completa'); await espera(1500); const l = await js(() => { const b = [...document.querySelectorAll('.eines button')].find(x => x.textContent.includes('Pantalla')), r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await toca(...l); await espera(2500); } };
    await pas(`${o} ple ${v} entra`, entra); await espera(8000); await pas(`${o} ple ${v} al cap de deu segons`);
    const c = l => js(t => { const r = [...document.querySelectorAll('.tecla')].find(b => b.getAttribute('aria-label') === t).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, l);
    for (const l of 'KUA') await pas(`${o} ple ${v} toca ${l}`, async () => { const [x, y, w, h] = await c(l); await cru(x + w / 2, y + h / 2); await espera(600); return text(); });
    await pas(`${o} ple ${v} toca la cantonada de la A`, async () => { const [x, y] = await c('A'); await cru(x + 14, y + 14); await espera(1500); return text(); }); await entra();
    for (const [nom, dy, s] of [['ràpid', 330, 0.1], ['lent', 330, 1.2], ['curt', 90, 0.1]]) { await pas(`${o} ple ${v} arrossega ${nom}`, async () => { const [x, y, w, h] = await c('B'); await mobil('dragFromToForDuration', { fromX: x + w / 2, fromY: y + h / 2, toX: x + w / 2, toY: y + h / 2 + dy, duration: s }); await espera(1500); return [await text(), await js(() => window.canvis)]; }); await entra(); }
    await pas(`${o} ple ${v} surt amb la tecla`, async () => { const [x, y] = await js(() => { const r = document.querySelector('.surt-ple').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await cru(x, y); await espera(2500); return js(() => [window.canvis, 'ple' in document.querySelector('.quadre').dataset]); });
  }
}
await ordre('DELETE', '').catch(() => {}); process.exit(0);
