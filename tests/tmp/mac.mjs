// Control: una pàgina de tres línies i l'app, a la mateixa màquina. Quina part no es dibuixa?
import { spawn, execSync } from 'node:child_process'; import { createServer } from 'node:http'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { setTimeout as espera } from 'node:timers/promises';
mkdirSync('captures', { recursive: true }); const app = readFileSync('dist-web/index.html', 'utf8');
const PAG = { '/simple': '<!doctype html><meta charset=utf-8><body style="background:#cde;font:40px sans-serif"><h1>Hola, control</h1><div style="width:200px;height:200px;background:red;border-radius:30px"></div><button>Un botó</button><p>text</p>', '/app': app, '/app-sense-lletra': app.replace(/@font-face\s*\{[^}]*\}/g, ''), '/app-sense-degradats': app.replace(/backdrop-filter:[^;}]*[;]?/g, '').replace(/will-change:[^;}]*;?/g, '') };
createServer((q, r) => r.setHeader('content-type', 'text/html; charset=utf-8').end(PAG[q.url] ?? '')).listen(4188);
spawn('safaridriver', ['-p', '5555'], { stdio: 'inherit' }); let s = '';
const wd = async (m, c, b) => { const r = await fetch(`http://127.0.0.1:5555${s}${c}`, { method: m, ...(m === 'POST' && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(b ?? {}) }) }); const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300)); return j.value; };
for (let i = 0; i < 40; i++) try { await wd('GET', '/status'); break; } catch { await espera(500); }
const v = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } }); s = `/session/${v.sessionId}`; console.log(v.capabilities.browserVersion);
await wd('POST', '/window/rect', { x: 0, y: 0, width: 1000, height: 700 });
for (const u of [...Object.keys(PAG).map(x => `http://localhost:4188${x}`), 'https://example.com/', 'https://www.wikipedia.org/']) { try { await wd('POST', '/url', { url: u }); } catch (e) { console.log(u, e.message); } await espera(2500); const n = u.split('/').filter(Boolean).pop(); writeFileSync(`captures/${n}.png`, Buffer.from(await wd('GET', '/screenshot'), 'base64')); execSync(`screencapture -x captures/${n}-pantalla.png`); }
await wd('DELETE', '').catch(() => {}); console.log(execSync('system_profiler SPDisplaysDataType').toString()); process.exit();
