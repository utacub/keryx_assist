import { spawn, execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { setTimeout as espera } from 'node:timers/promises';
mkdirSync('captures', { recursive: true });
const p = spawn('safaridriver', ['-p', '5555'], { stdio: 'inherit' }); p.on('exit', c => console.log('driver surt', c));
let H = '', s = '';
for (let i = 0; i < 60 && !H; i++) { for (const h of ['127.0.0.1', '[::1]', 'localhost']) { try { const r = await fetch(`http://${h}:5555/status`, { signal: AbortSignal.timeout(3000) }); console.log(h, i, r.status, await r.text()); H = h; break; } catch (e) { if (i % 10 === 0) console.log(h, i, e.message, e.cause?.code); } } await espera(500); }
const wd = async (m, c, b) => { const r = await fetch(`http://${H}:5555${s}${c}`, { method: m, ...(m === 'POST' && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(b ?? {}) }) }); const j = await r.json(); if (!r.ok) throw new Error(JSON.stringify(j).slice(0, 300)); return j.value; };
const v = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } }); s = `/session/${v.sessionId}`; console.log(v.capabilities.browserVersion);
await wd('POST', '/window/rect', { x: 0, y: 0, width: 1180, height: 820 });
const fes = async n => { await espera(2500); writeFileSync(`captures/${n}-wd.png`, Buffer.from(await wd('GET', '/screenshot'), 'base64')); try { execSync(`screencapture -x captures/${n}-pantalla.png`, { stdio: 'inherit' }); } catch (e) { console.log(e.message); } };
await wd('POST', '/url', { url: 'data:text/html,<body style="background:%23cde"><h1>Hola, control</h1><div style="width:200px;height:200px;background:red;border-radius:20px"></div><p>text</p>' }); await fes('control');
await wd('POST', '/url', { url: 'https://example.com/' }); await fes('example');
await wd('POST', '/url', { url: 'https://utacub.github.io/keryx_assist/' }); await fes('app');
await wd('DELETE', '').catch(() => {}); p.kill();
