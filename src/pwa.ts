/* La versió web es pot instal·lar i funciona sense connexió. El fitxer sol i el prototip no tenen manifest: aquí no hi fan res. */

/** El navegador ofereix instal·lar l'app (Chrome, Edge i altres de la mateixa família). */
interface Proposta extends Event { prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }> }

export const esWeb = !!document.querySelector('link[rel="manifest"]') && 'serviceWorker' in navigator;

const oients = new Set<() => void>();
const avisa = (): void => oients.forEach(f => f());
/** Avisa quan canvia res de la instal·lació. Torna la manera de deixar-ho. */
export function quanCanviiInstal(f: () => void): () => void { oients.add(f); return () => { oients.delete(f); }; }

const FINESTRES = ['standalone', 'minimal-ui', 'window-controls-overlay'].map(m => matchMedia(`(display-mode: ${m})`));
let proposta: Proposta | null = null, nova: ServiceWorker | null = null, dins = false, acabada = false, aPunt = false, falla = false;

/** `dins`: s'ha obert com a app instal·lada. `aPunt`: ja es pot obrir sense connexió. `nova`: hi ha una versió nova baixada. */
export const instal = () => ({ dins, acabada, aPunt, falla, nova: !!nova, potDemanar: !!proposta });

export async function instala(): Promise<void> {
  const p = proposta; if (!p) return;
  proposta = null;                             // cada proposta del navegador només serveix una vegada
  await p.prompt(); avisa();
}
/** Entra la versió nova. El missatge i el plafó oberts es conserven. */
export function actualitza(): void {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  nova?.postMessage('actualitza');
}

function mira(r: ServiceWorkerRegistration): void {
  aPunt ||= !!r.active;
  if (r.waiting && r.active) nova = r.waiting;
  avisa();
}
async function registra(): Promise<void> {
  const r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  const segueix = (): void => { r.installing?.addEventListener('statechange', () => mira(r)); };
  r.addEventListener('updatefound', segueix); segueix(); mira(r);
  // Una app instal·lada pot passar dies oberta: en tornar-hi, mira si n'hi ha una de nova.
  let darrera = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine || Date.now() - darrera < 3_600_000) return;
    darrera = Date.now(); r.update().catch(() => {});
  });
}

if (esWeb) {
  const modes = (): void => { if (!dins && (FINESTRES.some(m => m.matches) || (navigator as { standalone?: boolean }).standalone === true)) { dins = true; void navigator.storage?.persist?.().catch(() => false); avisa(); } };
  modes(); FINESTRES.forEach(m => m.addEventListener('change', modes));
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); proposta = ev as Proposta; avisa(); });
  addEventListener('appinstalled', () => { proposta = null; acabada = true; avisa(); });
  registra().catch(() => { falla = true; avisa(); });
}
