// Instal·la la versió web de debò, tanca el navegador i obre l'app per la seva icona amb el servidor aturat. Chrome o Edge, a Windows, Mac i Linux.
// Ús: npm run build:web && node tests/installa.mjs <programa del navegador> [carpeta de captures]
import { chromium } from 'playwright-core';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as espera } from 'node:timers/promises';

const [, , navegador, captures = 'captures'] = process.argv, ARREL = new URL('../dist-web/', import.meta.url), CAMI = '/keryx_assist/';
const TIPUS = { html: 'text/html; charset=utf-8', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png' };
let viu = true, fets = 0; const errors = [], cal = (ok, que) => { fets++; if (!ok) errors.push(que); return ok; };
const s = createServer((q, r) => {
  const cami = new URL(q.url, 'http://x').pathname, f = cami.slice(CAMI.length) || 'index.html', u = new URL(f, ARREL);
  if (!viu) { q.socket.destroy(); return; }
  if (!cami.startsWith(CAMI) || !existsSync(u)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TIPUS[f.split('.').pop()] ?? 'text/plain' }).end(readFileSync(u));
});
await new Promise(be => s.listen(0, '127.0.0.1', be)); mkdirSync(captures, { recursive: true });
const url = `http://localhost:${s.address().port}${CAMI}`, perfil = mkdtempSync(join(tmpdir(), 'installa-')), PORT = 9777;
// Chromium dona a cada app un codi que surt de la seva adreça: amb aquest codi s'obre igual que des de la icona.
const app = [...createHash('sha256').update(createHash('sha256').update(url).digest()).digest('hex').slice(0, 32)].map(c => String.fromCharCode(97 + parseInt(c, 16))).join('');

const c = await chromium.launchPersistentContext(perfil, { executablePath: navegador, headless: false, viewport: null, args: ['--no-sandbox', '--enable-devtools-pwa-handler'] });
const p = c.pages()[0]; await p.goto(url); await p.waitForFunction(async () => (await navigator.serviceWorker.getRegistration())?.active?.state === 'activated');
const cdp = await c.newCDPSession(p); await cdp.send('PWA.install', { manifestId: url }); await cdp.send('PWA.changeAppUserSettings', { manifestId: url, displayMode: 'standalone' }); await espera(3000);
await Promise.race([cdp.send('Browser.close').catch(() => {}), espera(5000)]); await espera(2500);
// A Windows, Edge pot quedar engegat al fons, i llavors l'app s'obriria dins d'aquell procés, on no es pot mirar: s'acaba de tancar el d'aquest perfil.
const meus = acaba => process.platform !== 'win32' ? '' : execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${perfil.split(/[\\/]/).pop()}*' -and $_.Name -ne 'powershell.exe' } | ForEach-Object { "$($_.Name) $($_.ProcessId) $("$($_.CommandLine)".Substring(0, [Math]::Min(160, "$($_.CommandLine)".Length)))"; ${acaba ? 'Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue' : ''} }`], { encoding: 'utf8' }).trim();
{ const m = meus(true); if (m) console.log(`encara en marxa després de tancar:\n${m}`); await espera(1500); }

viu = false; s.closeAllConnections();
const proces = spawn(navegador, [`--user-data-dir=${perfil}`, `--app-id=${app}`, `--remote-debugging-port=${PORT}`, '--no-sandbox', '--no-first-run', '--no-default-browser-check'], { stdio: 'ignore' });
let b, f; for (let i = 0; i < 60 && !f; i++) { await espera(500); b ??= await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`).catch(() => null); f = b?.contexts().flatMap(x => x.pages()).find(x => x.url().startsWith(url)); }
// En alguns Windows, Edge torna a obrir l'app ell mateix per la seva icona, sense el port de proves: allà es mira la finestra i se'n desa una foto de la pantalla.
let sola = '';
if (!f && process.platform === 'win32') {
  sola = execFileSync('powershell', ['-NoProfile', '-Command', `Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $m = [System.Windows.Forms.SystemInformation]::VirtualScreen; $i = New-Object System.Drawing.Bitmap $m.Width, $m.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen($m.Location, [System.Drawing.Point]::Empty, $m.Size); $i.Save('${join(process.cwd(), captures, 'installada-pantalla.png')}'); Get-Process | Where-Object { $_.MainWindowTitle } | ForEach-Object { "$($_.Name): $($_.MainWindowTitle)" }`], { encoding: 'utf8' }).trim();
  console.log(`finestres obertes: ${sola}\n${meus(false)}`);
}
if (sola.includes('Keryx Assist')) { fets++; console.log('oberta per la seva icona, sense connexió: cal mirar-ne la foto'); meus(true); }
else if (cal(f, 'l’app instal·lada no s’obre sense connexió')) {
  f.setDefaultTimeout(10_000); f.on('pageerror', e => errors.push(e.message)); await f.locator('.titular').waitFor(); await espera(2500);
  const v = await f.evaluate(() => ({ app: matchMedia('(display-mode: standalone)').matches, finestra: `${innerWidth}x${innerHeight}`, boto: document.querySelector('.pas:not([hidden])')?.textContent.trim() ?? 'cap', plafons: document.querySelectorAll('.graella-plafons [data-plafo]').length }));
  console.log(await f.evaluate(() => navigator.userAgent), JSON.stringify(v)); cal(v.app, 'no s’obre en una finestra pròpia'); cal(v.plafons === 11, `${v.plafons} plafons`); cal(v.boto !== 'Instal·la', 'encara demana instal·lar-la');
  await f.screenshot({ path: join(captures, 'installada-inici.png') });
  await f.locator('.graella-plafons [data-plafo="plafo-aeiou"]').click(); await espera(900); for (const t of 'HOLA') await f.locator(`.tecla[aria-label="${t}"]`).click({ force: true });
  cal(await f.locator('.missatge .cos').textContent() === 'HOLA', 'no hi escriu'); await espera(600); await f.screenshot({ path: join(captures, 'installada-plafo.png') });
  await f.getByRole('button', { name: 'Ajustos' }).click(); await f.getByText('App instal·lada en aquest dispositiu.').waitFor(); await f.getByText('ja funcionen sense connexió').waitFor(); fets += 2;
}
await Promise.race([b?.close(), espera(2000)]); proces.kill(); s.close();
console.log(errors.length ? `${errors.length} de ${fets} fallen:\n${errors.join('\n')}` : `Instal·lada: ${fets}/${fets} correctes`); process.exit(errors.length ? 1 : 0);
