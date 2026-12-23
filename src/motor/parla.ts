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

export const estatVeu = (): EstatVeu => estat;
/** Si sona, o es prepara, un missatge sencer. */
export const parlaMissatge = (): boolean => mode === 'missatge';
export const totes = (ll: Llengua = ajustos.llengua): Veu[] => veus(ll, [...piper.veus(ll), ...(sistema?.getVoices() ?? [])]);
export const veuTriada = (ll: Llengua = ajustos.llengua): Veu | null => triaVeu(ll, ajustos.veus[ll], ajustos.enLinia, totes(ll));

/** Alguns navegadors tarden uns segons a oferir totes les veus i no sempre n'avisen. */
export function refrescaVeus(): void { sistema?.getVoices(); avisa(); for (const ms of [250, 1000, 3000, 6000]) setTimeout(avisa, ms); }

/** Si la veu triada és de les descarregades, la té a punt. */
export function escalfaVeu(): void { void piper.llest.then(() => { const v = veuTriada(); if (esPiper(v)) piper.escalfa(v); }); }

function engega(text: string, v: Veu): boolean {
  const o = { velocitat: ajustos.velocitat, to: ajustos.to, volum: ajustos.volum };
  delSistema.calla(); piper.calla();
  return esPiper(v) ? piper.parla(text, v, o) : delSistema.parla(text, v, o);
}

export type Resultat = 'parla' | 'cap' | 'tria' | 'sense-connexio';
/** Diu un text sencer. Si no pot, diu per què. */
export function parla(text: string): Resultat {
  calla();
  const v = veuTriada();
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
  const l = cua.shift(), v = l && veuTriada();
  if (!l) return;
  if (!v || (!v.localService && !navigator.onLine)) { cua = []; return; }
  mode = 'lectura'; engega(l.literal ? l.text : perParlar(l.text), v);
}

/** A l'iPad només sona el que neix d'un toc. Amb temps de premuda, la lletra s'escriu amb el dit quiet: el toc anterior obre el pas. */
export function desbloquejaVeu(): void {
  let fet = false;
  addEventListener('pointerup', () => {
    if (fet || !(ajustos.diuLletres || ajustos.diuParaules || ajustos.diuFrases) || mode) return;
    const v = veuTriada(); if (!v) return;
    fet = true;
    if (esPiper(v)) { void audioLlest(); return; }
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; sistema?.speak(u);
  }, true);
}

export function calla(): void {
  cua = []; mode = null; delSistema.calla(); piper.calla();
  if (estat !== 'quiet') { estat = 'quiet'; avisa(); }
}
