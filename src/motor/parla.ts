/* Tot el que l'app diu en veu alta passa per aquí: el missatge, la prova de veu i la lectura mentre s'escriu. */
import { ajustos } from '../ajustos';
import { perParlar, type Lectura, type Llengua } from './text-keryx';
import { CuaSistema, esPiper, triaVeu, veus, type EstatVeu, type Veu } from './veu';
import { Piper } from './piper/piper';
import { audioLlest } from './audio';

const oients = new Set<() => void>();
const avisa = (): void => oients.forEach(f => f());
/** Avisa quan canvia l'estat de la veu o la llista de veus. Torna la manera de deixar-ho. */
export function quanCanviiLaVeu(f: () => void): () => void { oients.add(f); return () => { oients.delete(f); }; }

const sistema = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
/** Què sona: un missatge («Parla» o la prova) o la lectura mentre s'escriu. */
let mode: 'missatge' | 'lectura' | null = null, estat: EstatVeu = 'quiet', cua: Lectura[] = [];

function passa(e: EstatVeu): void {
  // La veu en línia ha fallat, o no ha arribat a començar: ho diu la suplent.
  if (dita && !dita.veu.localService && (e === 'error' || (e === 'temps' && estat !== 'parla'))) {
    caiguda = Date.now(); const s = suplent();
    if (s) { engega(dita.text, s); return; }
  }
  estat = e;
  if (e !== 'prepara' && e !== 'parla') {
    const era = mode; mode = null;
    if (era === 'lectura') { if (e === 'fet') { seguent(); } else cua = []; }
  }
  avisa();
}
export const piper = new Piper(passa, avisa);
const delSistema = new CuaSistema(sistema, passa);
sistema?.addEventListener?.('voiceschanged', avisa);
addEventListener('offline', () => { avisa(); if (enUs) escalfaVeu(); });
addEventListener('online', () => { caiguda = 0; avisa(); });

export const estatVeu = (): EstatVeu => estat;
/** Si sona, o es prepara, un missatge sencer. */
export const parlaMissatge = (): boolean => mode === 'missatge';
export const totes = (ll: Llengua = ajustos.llengua): Veu[] => veus(ll, [...piper.veus(ll), ...(sistema?.getVoices() ?? [])]);
export const veuTriada = (ll: Llengua = ajustos.llengua): Veu | null => triaVeu(ll, ajustos.veus[ll], ajustos.enLinia, totes(ll));

/** La primera veu de la llengua que funciona sense connexió: una de descarregada o, si no, una del dispositiu. */
export const veuLocal = (ll: Llengua = ajustos.llengua): Veu | null => triaVeu(ll, '', false, totes(ll));

/* Quan la veu triada és en línia i no hi ha connexió, parla una veu local. És només una suplència: la tria no canvia, i la veu
   en línia torna sola amb la connexió. Mai al revés: una veu local no se substitueix per una que envia el text. */
let caiguda = 0, dita: { text: string; veu: Veu } | null = null;
const SENSE_PROVAR = 60_000, ESPERA_AMB_SUPLENT = 6000;
/** La veu que fa de suplent ara mateix, si en cal cap. */
export function suplent(ll: Llengua = ajustos.llengua): Veu | null {
  const v = veuTriada(ll), fora = !navigator.onLine;
  if (v ? v.localService || !(fora || Date.now() - caiguda < SENSE_PROVAR) : !(fora && ajustos.enLinia && ajustos.veus[ll])) return null;
  return veuLocal(ll);
}
/** La veu que parlarà ara. */
const veuAra = (): Veu | null => suplent() ?? veuTriada();

/** Alguns navegadors tarden uns segons a oferir totes les veus i no sempre n'avisen. */
export function refrescaVeus(): void { sistema?.getVoices(); avisa(); for (const ms of [250, 1000, 3000, 6000]) setTimeout(avisa, ms); }

let enUs = false;
/** Si la veu que ha de parlar és de les descarregades, la té a punt. */
export function escalfaVeu(): void { enUs = true; void piper.llest.then(() => { const v = veuAra(); if (esPiper(v)) piper.escalfa(v); }); }

function engega(text: string, v: Veu): boolean {
  const o = { velocitat: ajustos.velocitat, to: ajustos.to, volum: ajustos.volum, ...(!v.localService && veuLocal() && { espera: ESPERA_AMB_SUPLENT }) };
  dita = { text, veu: v };
  delSistema.calla(); piper.calla();
  return esPiper(v) ? piper.parla(text, v, o) : delSistema.parla(text, v, o);
}

export type Resultat = 'parla' | 'cap' | 'tria' | 'sense-connexio';
/** Diu un text sencer. Si no pot, diu per què. */
export function parla(text: string): Resultat {
  calla();
  const v = veuAra();
  if (!v) { const n = totes().some(x => !x.localService); if (!n) passa('cap'); return n ? 'tria' : 'cap'; }
  if (!v.localService && !navigator.onLine) return 'sense-connexio';
  mode = 'missatge'; engega(perParlar(text), v);
  return 'parla';
}

/** Llegeix el que s'acaba d'escriure. Les lectures van una darrere l'altra, i «Parla» té prioritat. */
export function llegeix(l: Lectura[]): void {
  if (mode === 'missatge' || !l.length) return;
  cua.push(...l);
  if (mode === null) seguent();
}
function seguent(): void {
  const l = cua.shift(), v = l && veuAra();
  if (!l) return;
  if (!v || (!v.localService && !navigator.onLine)) { cua = []; return; }
  mode = 'lectura'; engega(l.literal ? l.text : perParlar(l.text), v);
}

/** A l'iPad només sona el que neix d'un toc. Amb temps de premuda, la lletra s'escriu amb el dit quiet: el toc anterior obre el pas. */
export function desbloquejaVeu(): void {
  let fet = false;
  addEventListener('pointerup', () => {
    if (fet || !(ajustos.diuLletres || ajustos.diuParaules || ajustos.diuFrases) || mode) return;
    const v = veuAra(); if (!v) return;
    fet = true;
    if (esPiper(v)) { void audioLlest(); return; }
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; sistema?.speak(u);
  }, true);
}

export function calla(): void {
  cua = []; mode = null; delSistema.calla(); piper.calla();
  if (estat !== 'quiet') { estat = 'quiet'; avisa(); }
}
