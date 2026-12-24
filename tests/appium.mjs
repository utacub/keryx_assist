// Perquè `sistemes.mjs` pugui tocar l'iPad i l'iPhone: el conductor de Safari no sap fer tocs als simuladors, i Appium sí (els fa el mateix sistema, amb XCTest).
// Cal tenir engegat el simulador i `npm i -g appium && appium driver install xcuitest`. UDID=<identificador del simulador>
// WDA=<WebDriverAgentRunner-Runner.app ja muntat> estalvia compilar-lo, que en una màquina lenta són vint minuts.
import { execSync, spawn } from 'node:child_process';
import { request } from 'node:http';
import { setTimeout as espera } from 'node:timers/promises';

const PORT = 4723; let sessio = '', origen = null, vista = false; const origens = {};
const proces = spawn('appium', ['--port', String(PORT), '--log-level', 'error:warn'], { stdio: ['ignore', 'inherit', 'inherit'] });
/** Amb `fetch` no es pot esperar més de cinc minuts, i el primer cop triga més. */
const crida = (metode, cami, cos) => new Promise((be, mal) => {
  const d = metode === 'POST' ? JSON.stringify(cos ?? {}) : '', q = request({ host: '127.0.0.1', port: PORT, path: `${sessio}${cami}`, method: metode, headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(d) } }, r => {
    let t = ''; r.on('data', x => { t += x; }).on('end', () => { let j; try { j = JSON.parse(t); } catch { j = { value: { error: t.slice(0, 200) } }; } if (r.statusCode < 300) be(j.value); else mal(Object.assign(new Error(`${cami}: ${j.value?.error} ${String(j.value?.message).split('\n')[0]}`), { tot: j.value?.message })); });
  });
  q.on('error', mal).end(d);
});
const executa = (f, ...a) => crida('POST', '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: a });
const mobil = (nom, args) => crida('POST', '/execute/sync', { script: `mobile: ${nom}`, args: [args] });
/** On comença la pàgina dins de la pantalla: es toca un punt conegut i es mira on ha arribat. */
async function calibra(cops = 6) {
  const [w, h] = await executa(() => {
    const d = document.createElement('div'); d.id = 'calibra'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;touch-action:none'; window.punt = null;
    d.addEventListener('pointerdown', e => { window.punt = [e.clientX, e.clientY]; }); d.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); (document.querySelector('dialog[open]') ?? document.body).append(d); return [innerWidth, innerHeight];
  });
  try {
    for (let i = 0; i < cops; i++) { await espera(1000); await mobil('tap', { x: Math.round(w / 2), y: Math.round(h / 2) }); await espera(700); const p = await executa(() => window.punt); if (p) { origen = [Math.round(w / 2) - p[0], Math.round(h / 2) - p[1]]; console.log(`la pàgina comença a ${origen.map(Math.round)}`); return; } }
    throw new Error('els tocs no arriben a la pàgina');
  } finally { await executa(() => document.getElementById('calibra')?.remove()); }
}
/** A l'iPad virtual, Appium carrega la pàgina en una pestanya i Safari continua ensenyant la d'inici: els tocs hi anirien a parar. S'obre com ho fa el sistema, en una pestanya que sí que es veu, i s'hi canvia. */
async function ensenya() {
  for (let i = 1; i < 5; i++) {
    execSync(`xcrun simctl openurl ${process.env.UDID} '${process.env.URL_INICI}?${i}'`); await espera(10_000);
    for (const handle of (await crida('GET', '/window/handles')).reverse()) {
      await crida('POST', '/window', { handle }); if (await executa(() => location.search) !== `?${i}`) continue;
      try { await calibra(2); vista = true; return; } catch (e) { console.log(`  pestanya ${i}: ${e.message}`); }
    }
  }
  throw new Error('la pàgina no es veu a la pantalla');
}
const fes = {
  'GET /status': () => crida('GET', '/status'),
  'POST /session': async () => {
    const r = await crida('POST', '/session', { capabilities: { alwaysMatch: { platformName: 'iOS', browserName: 'Safari', 'appium:automationName': 'XCUITest', 'appium:udid': process.env.UDID, ...(process.env.URL_INICI && { 'appium:safariInitialUrl': process.env.URL_INICI }), ...(process.env.WDA && { 'appium:usePreinstalledWDA': true, 'appium:prebuiltWDAPath': process.env.WDA }), 'appium:noReset': true, 'appium:newCommandTimeout': 900, 'appium:wdaLaunchTimeout': 900_000, 'appium:wdaConnectionTimeout': 900_000, 'appium:simulatorStartupTimeout': 600_000, 'appium:webviewConnectTimeout': 120_000, 'appium:webviewConnectRetries': 30 }, firstMatch: [{}] } });
    sessio = `/session/${r.sessionId}`; console.log('contextos:', JSON.stringify(await mobil('getContexts', {}).catch(e => e.message)), '· finestres:', JSON.stringify(await crida('GET', '/window/handles').catch(e => e.message))); if (/^iPad/.test(process.env.APARELL)) await ensenya();
    return { sessionId: r.sessionId, capabilities: { browserName: 'Safari', browserVersion: '', platformName: 'iOS', 'safari:platformVersion': r.capabilities.platformVersion ?? r.capabilities.sdkVersion } };
  },
  'DELETE ': async () => { await crida('DELETE', ''); proces.kill(); },
  'POST /timeouts': c => crida('POST', '/timeouts', c),
  'POST /url': async c => {
    // Si el Safari del simulador s'ha tancat, es torna a obrir i es diu: el perquè queda als informes del sistema.
    try { await crida('POST', '/url', c); } catch (e) {
      if (!/appIdKey|not running|not connected/i.test(e.message)) throw e;
      console.log('  el Safari del simulador s’ha tancat; es torna a obrir'); await crida('POST', '/context', { name: 'NATIVE_APP' }); await mobil('activateApp', { bundleId: 'com.apple.mobilesafari' }); await espera(8000);
      const web = (await crida('GET', '/contexts')).filter(x => x !== 'NATIVE_APP').at(-1); if (!web) throw e; await crida('POST', '/context', { name: web }); await crida('POST', '/url', c);
    }
    if (!vista) { await espera(3000); await calibra(); vista = true; }
  },
  'POST /orientation': async c => { await crida('POST', '/orientation', c); await espera(3000); },
  'POST /execute/sync': c => crida('POST', '/execute/sync', c),
  'POST /execute/async': c => crida('POST', '/execute/async', c),
  'POST /actions': async c => {
    // Les barres del Safari s'amaguen i tornen, i a pantalla completa no n'hi ha: per cada mida de la pàgina es mira un cop on comença.
    const clau = await executa(() => `${innerWidth}x${innerHeight} ${!!document.fullscreenElement}`);
    if (!origens[clau]) { await calibra(); origens[clau] = origen; } origen = origens[clau];
    let x = 0, y = 0, baixat = false, ms = 0, inici = [0, 0];
    for (const a of c.actions[0].actions) {
      if (a.type === 'pointerMove') { ({ x, y } = a); } else if (a.type === 'pointerDown') { baixat = true; ms = 0; inici = [x, y]; } else if (a.type === 'pause' && baixat) ms += a.duration;
      else if (a.type === 'pointerUp') { baixat = false; const p = { x: x + origen[0], y: y + origen[1] }; await (x !== inici[0] || y !== inici[1] ? mobil('dragFromToForDuration', { fromX: inici[0] + origen[0], fromY: inici[1] + origen[1], toX: p.x, toY: p.y, duration: 0.1 }) : ms > 100 ? mobil('touchAndHold', { ...p, duration: ms / 1000 }) : mobil('tap', p)); }
    }
  },
};
export async function ordre(metode, cami, cos) { const f = fes[`${metode} ${cami}`]; if (!f) throw new Error(`no hi ha ${metode} ${cami}`); return f(cos ?? {}); }
