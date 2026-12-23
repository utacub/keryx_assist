/* Adaptat d'UTAC Keryx 0.7.4 (KeryxWriting) i d'UTAC LECAA Docs. GPL-3.0-or-later. */
import { tr } from '../idioma';

const PARAULA = /[\p{L}\p{M}\p{N}·]+(?:['’-][\p{L}\p{M}\p{N}·]+)*/gu;

/** Moltes veus llegeixen lletra per lletra una paraula tota en majúscules: es diu en minúscules. */
export function perParlar(text: string): string {
  const tot = /\p{Lu}/u.test(text) && !/\p{Ll}/u.test(text);
  return text.replace(PARAULA, p => {
    const ll = p.match(/\p{L}/gu) ?? [];
    if (!ll.some(l => /\p{Lu}/u.test(l)) || ll.some(l => /\p{Ll}/u.test(l))) return p;
    return ll.length < 2 && !tot ? p : p.toLocaleLowerCase();
  });
}

export type Llengua = 'ca' | 'es' | 'eu' | 'gl' | 'en' | 'fr';
/** Les sis llengües de veu de Keryx, amb el text per provar cadascuna. */
export const LLENGUES: Record<Llengua, { nom: string; prova: string }> = {
  ca: { get nom() { return tr('Català', 'Catalán'); }, prova: 'Hola, aquesta és la meva veu.' },
  es: { get nom() { return tr('Castellà', 'Castellano'); }, prova: 'Hola, esta es mi voz.' },
  eu: { get nom() { return tr('Basc', 'Euskera'); }, prova: 'Kaixo, hau da nire ahotsa.' },
  gl: { get nom() { return tr('Gallec', 'Gallego'); }, prova: 'Ola, esta é a miña voz.' },
  en: { get nom() { return tr('Anglès', 'Inglés'); }, prova: 'Hello, this is my voice.' },
  fr: { get nom() { return tr('Francès', 'Francés'); }, prova: 'Bonjour, voici ma voix.' },
};
export const CODIS = Object.keys(LLENGUES) as Llengua[];

const NOMS: Record<Llengua, Record<string, string>> = {
  ca: {
    a: 'a', b: 'be', c: 'ce', 'ç': 'ce trencada', d: 'de', e: 'e', f: 'efa', g: 'ge', h: 'hac', i: 'i', j: 'jota', k: 'ca', l: 'ela',
    m: 'ema', n: 'ena', 'ñ': 'enye', o: 'o', p: 'pe', q: 'cu', r: 'erra', s: 'essa', t: 'te', u: 'u', v: 've baixa', w: 've doble',
    x: 'ics', y: 'i grega', z: 'zeta', 'à': 'a amb accent obert', 'è': 'e amb accent obert', 'é': 'e amb accent tancat', 'í': 'i amb accent',
    'ò': 'o amb accent obert', 'ó': 'o amb accent tancat', 'ú': 'u amb accent', 'ï': 'i amb dièresi', 'ü': 'u amb dièresi', '·': 'punt volat',
    espai: 'espai', error: 'error',
  },
  es: {
    a: 'a', b: 'be', c: 'ce', 'ç': 'ce cedilla', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele',
    m: 'eme', n: 'ene', 'ñ': 'eñe', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'uve doble',
    x: 'equis', y: 'ye', z: 'zeta', 'á': 'a con tilde', 'é': 'e con tilde', 'í': 'i con tilde', 'ó': 'o con tilde', 'ú': 'u con tilde',
    'ü': 'u con diéresis', 'à': 'a con acento grave', 'è': 'e con acento grave', 'ò': 'o con acento grave', 'ï': 'i con diéresis',
    '·': 'punto medio', espai: 'espacio', error: 'error',
  },
  eu: {
    a: 'a', b: 'be', c: 'ze', 'ç': 'ze zedilla', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hatxe', i: 'i', j: 'jota', k: 'ka', l: 'ele',
    m: 'eme', n: 'ene', 'ñ': 'eñe', o: 'o', p: 'pe', q: 'ku', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'uve bikoitza',
    x: 'ixa', y: 'i grekoa', z: 'zeta', 'á': 'a azentuduna', 'é': 'e azentuduna', 'í': 'i azentuduna', 'ó': 'o azentuduna',
    'ú': 'u azentuduna', 'ü': 'u dieresiduna', espai: 'zuriunea', error: 'errorea',
  },
  gl: {
    a: 'a', b: 'be', c: 'ce', 'ç': 'ce cedilla', d: 'de', e: 'e', f: 'efe', g: 'gue', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele',
    m: 'eme', n: 'ene', 'ñ': 'eñe', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'uve dobre',
    x: 'xis', y: 'i grego', z: 'zeta', 'á': 'a con til', 'é': 'e con til', 'í': 'i con til', 'ó': 'o con til', 'ú': 'u con til',
    'ü': 'u con diérese', espai: 'espazo', error: 'erro',
  },
  en: { espai: 'space', error: 'error' },
  fr: {
    'à': 'A accent grave', 'â': 'A accent circonflexe', 'ç': 'C cédille', 'é': 'E accent aigu', 'è': 'E accent grave', 'ê': 'E accent circonflexe',
    'ë': 'E tréma', 'î': 'I accent circonflexe', 'ï': 'I tréma', 'ô': 'O accent circonflexe', 'ù': 'U accent grave', 'û': 'U accent circonflexe',
    'ü': 'U tréma', 'ÿ': 'Y tréma', 'œ': 'E dans l’O', 'æ': 'E dans l’A', espai: 'espace', error: 'erreur',
  },
};
/** El nom d'una lletra o d'una tecla. En anglès i en francès, les veus ja diuen el nom d'una lletra majúscula sola. */
export const nomLletra = (t: string, ll: Llengua): string => NOMS[ll][t.toLocaleLowerCase()] ?? t;

/* ── Llegir mentre s'escriu ──────────────────────────────────────────────────────────────── */

export interface Lectura { text: string; /** Es diu tal com és, sense passar-ho a minúscules. */ literal: boolean }
export interface QueLlegeix { diuLletres: boolean; diuParaules: boolean; diuFrases: boolean }

export function darreraParaula(text: string): string {
  if (/\s$/u.test(text)) return '';
  return text.replace(/[.,;:!?…"»”)}\]]+$/u, '').match(/[\p{L}\p{M}\p{N}·]+(?:['’-][\p{L}\p{M}\p{N}·]+)*$/u)?.[0] ?? '';
}
export function darreraFrase(text: string): string {
  const t = text.trimEnd(), cos = t.replace(/[.!?…]+$/u, '');
  const f = t.slice(Math.max(...[...'.!?…\n'].map(c => cos.lastIndexOf(c))) + 1).trim();
  return /[\p{L}\p{N}]/u.test(f) ? f : '';
}

/** Què cal llegir quan s'afegeix `escrit` després d'`abans`. `tecla`: el nom de la tecla, si n'és una de paraula sencera. */
export function lectures(abans: string, escrit: string, que: QueLlegeix, ll: Llengua, tecla?: string): Lectura[] {
  const out: Lectura[] = [], diu = (text: string, literal: boolean): void => { if (text) out.push({ text, literal }); };
  if (tecla && [...tecla].length > 1 && tecla !== 'ESPAI') { if (que.diuLletres || (que.diuParaules && tecla !== 'ERROR')) diu(nomLletra(tecla, ll), false); return out; }
  let p = abans;
  for (const c of escrit) {
    if (/\s/u.test(c)) { const w = que.diuParaules ? darreraParaula(p) : ''; if (w) diu(w, false); else if (que.diuLletres) diu(nomLletra('espai', ll), true); }
    else if (que.diuLletres && /[\p{L}\p{N}]/u.test(c)) diu(nomLletra(c, ll), true);
    if (que.diuFrases && /[.!?…]/u.test(c) && !/[.!?…]\s*$/u.test(p)) diu(darreraFrase(p + c), false);
    p += c;
  }
  return out;
}
