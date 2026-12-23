/* Adaptat d'UTAC Keryx 0.7.4 (KeryxWriting) i d'UTAC LECAA Docs. GPL-3.0-or-later. */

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

const CA: Record<string, string> = {
  a: 'a', b: 'be', c: 'ce', 'ç': 'ce trencada', d: 'de', e: 'e', f: 'efa', g: 'ge', h: 'hac', i: 'i', j: 'jota', k: 'ca', l: 'ela',
  m: 'ema', n: 'ena', 'ñ': 'enye', o: 'o', p: 'pe', q: 'cu', r: 'erra', s: 'essa', t: 'te', u: 'u', v: 've baixa', w: 've doble',
  x: 'ics', y: 'i grega', z: 'zeta', espai: 'espai', error: 'error',
};
const ES: Record<string, string> = {
  a: 'a', b: 'be', c: 'ce', 'ç': 'ce cedilla', d: 'de', e: 'e', f: 'efe', g: 'ge', h: 'hache', i: 'i', j: 'jota', k: 'ka', l: 'ele',
  m: 'eme', n: 'ene', 'ñ': 'eñe', o: 'o', p: 'pe', q: 'cu', r: 'erre', s: 'ese', t: 'te', u: 'u', v: 'uve', w: 'uve doble',
  x: 'equis', y: 'ye', z: 'zeta', espai: 'espacio', error: 'error',
};

export type Llengua = 'ca' | 'es';
export const nomLletra = (t: string, ll: Llengua): string => (ll === 'es' ? ES : CA)[t.toLocaleLowerCase()] ?? t;

export const darreraParaula = (text: string): string => text.trimEnd().match(/\S+$/u)?.[0] ?? '';
