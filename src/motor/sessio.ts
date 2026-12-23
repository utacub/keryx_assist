/* Estat d'una sessió d'escriptura: funcions pures, sense pantalla. GPL-3.0-or-later. */
import type { Casella, Plafo } from '../plafons';

export interface Text { text: string; ini: number; fi: number }

export interface Estat extends Text {
  desfer: Text[]; refer: Text[];
  /** Pàgina oberta. Als plafons de blocs, la 0 els té tots i cadascuna de les altres en té un. */
  pagina: number;
  /** El que s'assenyala amb el dit: una casella o un codi (índexs de la pàgina actual). */
  casella: number | null;
  codi: number | null;
  /** Primer número tocat, al plafó de dos dígits. */
  xifra: string | null;
}

/** La casella que s'acaba d'escriure i, si és un espai, el text que hi havia abans. */
export interface Escrit { casella: Casella; text: string }
export interface Resultat { estat: Estat; escrit?: Escrit }

const MAX_DESFER = 200;

export const inicial = (t: Text = { text: '', ini: 0, fi: 0 }): Estat => ({ ...t, desfer: [], refer: [], pagina: 0, casella: null, codi: null, xifra: null });

/** Torna a la primera pàgina sense res assenyalat. */
export const principi = (e: Estat): Estat => ({ ...e, pagina: 0, casella: null, codi: null, xifra: null });

/* ── Text ─────────────────────────────────────────────────────────────────────────────────── */

const copia = (e: Text): Text => ({ text: e.text, ini: e.ini, fi: e.fi });

function posa(e: Estat, t: Text): Estat {
  if (t.text === e.text) return { ...e, ...t };
  return { ...e, ...t, desfer: [...e.desfer.slice(-MAX_DESFER + 1), copia(e)], refer: [] };
}

export function insereix(e: Estat, s: string): Estat {
  const cursor = e.ini + s.length;
  return posa(e, { text: e.text.slice(0, e.ini) + s + e.text.slice(e.fi), ini: cursor, fi: cursor });
}

export function esborra(e: Estat, paraula = false): Estat {
  if (e.ini !== e.fi) return insereix(e, '');
  const abans = e.text.slice(0, e.ini);
  const n = paraula ? (abans.match(/\S*\s*$/u)?.[0].length ?? 0) : ([...abans].at(-1)?.length ?? 0);
  if (!n) return e;
  return posa(e, { text: abans.slice(0, -n) + e.text.slice(e.fi), ini: e.ini - n, fi: e.ini - n });
}

export function desfes(e: Estat): Estat {
  const t = e.desfer.at(-1);
  return t ? { ...e, ...t, desfer: e.desfer.slice(0, -1), refer: [...e.refer, copia(e)] } : e;
}

export function refes(e: Estat): Estat {
  const t = e.refer.at(-1);
  return t ? { ...e, ...t, refer: e.refer.slice(0, -1), desfer: [...e.desfer, copia(e)] } : e;
}

/** Esborra tot el missatge. Es pot desfer, com qualsevol altre canvi. */
export const buida = (e: Estat): Estat => principi(posa(e, { text: '', ini: 0, fi: 0 }));

const VARIANTS: Record<string, string> = { A: 'ÀÁ', E: 'ÈÉ', I: 'ÍÏ', O: 'ÒÓ', U: 'ÚÜ', C: 'Ç', N: 'Ñ' };
const FRANCES: Record<string, string> = { A: 'ÀÂÆ', E: 'ÉÈÊË', I: 'ÎÏ', O: 'ÔŒ', U: 'ÙÛÜ', C: 'Ç', Y: 'Ÿ' };

/** Lletres accentuades que poden substituir la que hi ha just abans del cursor. */
export function variants(e: Text, frances = false): string[] {
  const c = e.ini === e.fi ? ([...e.text.slice(0, e.ini)].at(-1) ?? '') : '';
  const base = c.normalize('NFD')[0]?.toUpperCase() ?? '';
  return [...((frances ? FRANCES : VARIANTS)[base] ?? '')].filter(v => v !== c.toUpperCase());
}

export const accentua = (e: Estat, lletra: string): Estat =>
  posa(e, { text: e.text.slice(0, e.ini - 1) + lletra + e.text.slice(e.ini), ini: e.ini, fi: e.fi });

/* ── Escriure amb el plafó ───────────────────────────────────────────────────────────────── */

/** El que afegeix cada casella. SÍ i NO són paraules senceres: se separen del que tenen al costat. */
function textDe(e: Estat, t: string): string {
  if (t === 'ESPAI') return ' ';
  return t.length > 1 ? `${/\S$/u.test(e.text.slice(0, e.ini)) ? ' ' : ''}${t} ` : t;
}

export function escriu(e: Estat, c: Casella): Resultat {
  const ara = c.t === 'ERROR' ? esborra(e) : insereix(e, textDe(e, c.t));
  return { estat: principi(ara), escrit: { casella: c, text: c.t === 'ESPAI' ? e.text.slice(0, e.ini) : c.t } };
}

/** Assenyala sense escriure, com qui posa el dit sobre el paper. */
export const assenyala = (e: Estat, i: number): Estat => ({ ...e, casella: i, codi: null });
export const assenyalaCodi = (e: Estat, i: number): Estat => ({ ...e, casella: null, codi: i });

/** Tria una casella: obre el seu bloc, si en té, o l'escriu. */
export function tria(e: Estat, p: Plafo, i: number): Resultat {
  const pag = p.pagines[e.pagina]!, c = pag.caselles[i]!, va = pag.grups[c.g]!.va;
  return va ? { estat: { ...principi(e), pagina: va } } : escriu(e, c);
}

/** La casella que correspon a un codi: el color o el número del bloc obert, o les dues xifres. */
export function casellaDe(e: Estat, p: Plafo, i: number): Casella | undefined {
  const pag = p.pagines[e.pagina]!, k = pag.codis![i]!.k;
  return pag.caselles.find(c => c.k === (e.pagina ? k : `${e.xifra ?? ''}${k}`));
}

/** Tria un color o un número: escriu la lletra que té aquest codi. Amb dos dígits, el primer toc només el recorda. */
export function triaCodi(e: Estat, p: Plafo, i: number): Resultat {
  const c = casellaDe(e, p, i), { k } = p.pagines[e.pagina]!.codis![i]!;
  if (c) return escriu(e, c);
  return { estat: { ...e, codi: null, xifra: e.xifra === k ? null : k } };
}
