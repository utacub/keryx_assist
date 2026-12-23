import { spawn, execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs'; import { createServer } from 'node:http';
import { setTimeout as espera } from 'node:timers/promises';
mkdirSync('captures', { recursive: true });
const PAG = `<!doctype html><meta name=viewport content="width=device-width"><style>button{display:block;margin:60px;width:300px;height:120px;font-size:40px;touch-action:manipulation;-webkit-user-select:none}</style><button onclick="this.textContent='FET'">Toca</button><p>text</p>`;
createServer((q, r) => r.setHeader('content-type', 'text/html; charset=utf-8').end(PAG)).listen(4199);
spawn('safaridriver', ['-p', '5555'], { stdio: 'inherit' });
let H = '', s = '';
for (let i = 0; i < 120 && !H; i++) { for (const h of ['127.0.0.1', '[::1]']) { try { await (await fetch(`http://${h}:5555/status`, { signal: AbortSignal.timeout(3000) })).text(); H = h; console.log('status a', h, i); break; } catch {} } await espera(500); }
const wd = async (m, c, b) => { const r = await fetch(`http://${H}:5555${s}${c}`, { method: m, ...(m === 'POST' && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(b ?? {}) }) }); const j = await r.json(); if (!r.ok) throw new Error(`${c} ${JSON.stringify(j).slice(0, 300)}`); return j.value; };
let v; for (let i = 0; i < 5; i++) try { v = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': process.env.UDID } } }); break; } catch (e) { console.log(e.message); await espera(4000); }
s = `/session/${v.sessionId}`; console.log(v.capabilities['safari:deviceName'], v.capabilities['safari:platformVersion']);
const ex = (f, ...a) => wd('POST', '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: a });
const anota = () => ex(() => { window.ev = []; const t0 = performance.now(); for (const n of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'click', 'contextmenu', 'selectstart', 'gesturestart']) addEventListener(n, e => window.ev.push(`${n}@${Math.round(performance.now() - t0)}`), true); });
const llegeix = () => ex(() => window.ev.splice(0).join(' '));
const punt = sel => ex(q => { const r = document.querySelector(q).getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; }, sel);
const dit = (x, y, ...m) => wd('POST', '/actions', { actions: [{ type: 'pointer', id: 'dit', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, origin: 'viewport', x, y }, { type: 'pointerDown', button: 0 }, ...m, { type: 'pointerUp', button: 0 }] }] });
const formes = {
  'accions, pausa de 40': (x, y) => dit(x, y, { type: 'pause', duration: 40 }), 'accions sense pausa': (x, y) => dit(x, y), 'accions i deixar anar': async (x, y) => { await dit(x, y); await wd('DELETE', '/actions'); },
  'clic d’element': async (x, y, q) => { const e = await wd('POST', '/element', { using: 'css selector', value: q }); await wd('POST', `/element/${Object.values(e)[0]}/click`); },
};
for (const [url, q] of [['http://localhost:4199/', 'button'], ['https://utacub.github.io/keryx_assist/', '[data-plafo="plafo-aeiou"]']]) for (const [n, f] of Object.entries(formes)) {
  await wd('POST', '/url', { url }); await espera(4000); await anota(); const t = Date.now(); try { await f(...await punt(q), q); } catch (e) { console.log(e.message); } const d = Date.now() - t;
  await espera(500); const a = await llegeix(); await espera(4000); console.log(`${url} · ${n} · ${d} ms · ${a} || després: ${await llegeix()} || ${await ex(() => document.querySelector('.full') ? 'OBERT' : document.querySelector('button').textContent)}`);
}
await wd('DELETE', ''); process.exit();
