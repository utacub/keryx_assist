// Diagnosi: el Safari de l'iPad virtual es tanca quan Appium toca la pantalla? També amb una pàgina de tres línies?
import { execSync, spawn } from 'node:child_process';
import { createServer, request } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import { setTimeout as espera } from 'node:timers/promises';
const U = process.env.UDID; mkdirSync('captures', { recursive: true });
const SIMPLE = '<!doctype html><meta name=viewport content="width=device-width"><title>simple</title><body style="background:#cde;font:40px sans-serif"><h1>Hola, control</h1><button onclick="this.textContent=\'tocat\'" style="font-size:40px">Un botó</button><script>window.punts=[];addEventListener("pointerdown",e=>punts.push([e.clientX,e.clientY]))</script>';
const APP = readFileSync('dist-web/index.html', 'utf8').replace('<head>', '<head><script>window.punts=[];addEventListener("pointerdown",e=>punts.push([e.clientX,e.clientY]),true)</script>');
createServer((q, r) => r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(q.url.startsWith('/app') ? APP : SIMPLE)).listen(4188);
const sh = c => { try { return execSync(c, { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'pipe'] }).trim(); } catch (e) { return `(${String(e.message).slice(0, 200)})`; } };
const viu = () => (sh(`xcrun simctl spawn ${U} launchctl list | grep -i mobilesafari`) || 'NO HI ÉS').replace(/\s+/g, ' ');
let n = 0; const foto = nom => sh(`xcrun simctl io ${U} screenshot captures/${String(++n).padStart(2, '0')}-${nom}.png`);
const appium = spawn('appium', ['--port', '4723', '--log-level', 'debug', '--log', 'captures/appium.log', '--log-no-colors'], { stdio: 'ignore' }); await espera(12_000);
let s = '';
const crida = (m, cami, cos) => new Promise((be, mal) => { const d = m === 'POST' ? JSON.stringify(cos ?? {}) : '', q = request({ host: '127.0.0.1', port: 4723, path: s + cami, method: m, headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(d) } }, r => { let t = ''; r.on('data', x => { t += x; }).on('end', () => { const j = JSON.parse(t); if (r.statusCode < 300) be(j.value); else mal(new Error(`${cami}: ${String(j.value?.message).split('\n')[0]}`)); }); }); q.on('error', mal).end(d); });
const js = c => crida('POST', '/execute/sync', { script: `return ${c}`, args: [] });
const mobil = (nom, a) => crida('POST', '/execute/sync', { script: `mobile: ${nom}`, args: [a] });
const pas = async (nom, f) => { let r; try { r = JSON.stringify(await f()); } catch (e) { r = `ERROR ${e.message}`; } await espera(3000); console.log(`${new Date().toISOString().slice(11, 19)} ${nom}: ${String(r).slice(0, 300)} · safari: ${viu()}`); foto(nom.replace(/[^\w]+/g, '-')); };
const sessio = async url => { s = ''; const r = await crida('POST', '/session', { capabilities: { alwaysMatch: { platformName: 'iOS', browserName: 'Safari', 'appium:automationName': 'XCUITest', 'appium:udid': U, 'appium:safariInitialUrl': url, 'appium:usePreinstalledWDA': true, 'appium:prebuiltWDAPath': process.env.WDA, 'appium:noReset': true, 'appium:wdaLaunchTimeout': 600_000, 'appium:wdaConnectionTimeout': 600_000, 'appium:webviewConnectTimeout': 60_000 }, firstMatch: [{}] } }); s = `/session/${r.sessionId}`; };
for (const quina of ['simple', 'app']) {
  await pas(`${quina} sessio`, () => sessio(`http://localhost:4188/${quina}`));
  await pas(`${quina} titol`, () => js('[document.title, innerWidth, innerHeight]'));
  await pas(`${quina} nomes esperar`, () => espera(6000));
  await pas(`${quina} toc W3C`, () => crida('POST', '/actions', { actions: [{ type: 'pointer', id: 'dit', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: 400, y: 620 }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, { type: 'pointerUp', button: 0 }] }] }));
  await pas(`${quina} on ha arribat`, () => js('window.punts'));
  await pas(`${quina} toc mobile`, () => mobil('tap', { x: 400, y: 640 }));
  await pas(`${quina} on ha arribat 2`, () => js('window.punts'));
  await pas(`${quina} navega`, () => crida('POST', '/url', { url: `http://localhost:4188/${quina}?2` }));
  await pas(`${quina} toc final`, () => mobil('tap', { x: 400, y: 660 }));
  await pas(`${quina} final`, () => js('[document.title, window.punts]'));
  await crida('DELETE', '').catch(() => {}); await espera(3000);
}
// Sense Appium: s'obre l'app i s'espera, per veure si es tanca sola.
sh(`xcrun simctl openurl ${U} http://localhost:4188/app`); await espera(15_000); console.log('sense Appium:', viu()); foto('sense-appium');
await espera(15_000);
console.log(sh(`xcrun simctl spawn ${U} log show --last 12m --style compact --predicate '(eventMessage CONTAINS[c] "mobilesafari" OR process == "MobileSafari") AND (eventMessage CONTAINS[c] "crash" OR eventMessage CONTAINS[c] "terminat" OR eventMessage CONTAINS[c] "exited" OR eventMessage CONTAINS[c] "assertion failed" OR eventMessage CONTAINS[c] "uncaught" OR eventMessage CONTAINS[c] "kill")' | cut -c1-420 | tail -40`));
for (const f of sh(`find ~/Library/Logs/DiagnosticReports /Library/Logs/DiagnosticReports ~/Library/Developer/CoreSimulator/Devices/${U}/data/Library/Logs -type f -mmin -25 2>/dev/null; true`).split('\n').filter(Boolean)) {
  console.log('informe:', f); sh(`cp "${f}" captures/`);
  if (f.endsWith('.ips')) try { const d = JSON.parse(readFileSync(f, 'utf8').split('\n').slice(1).join('\n')), t = d.threads?.find(x => x.triggered); console.log(d.procName, JSON.stringify(d.exception), JSON.stringify(d.termination), JSON.stringify(d.asi)?.slice(0, 500), t?.frames.slice(0, 14).map(x => x.symbol).join(' < ')); } catch (e) { console.log(e.message); }
}
appium.kill(); process.exit(0);
