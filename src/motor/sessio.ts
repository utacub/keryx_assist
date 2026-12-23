/* Estat d'una sessió d'escriptura: funcions pures, sense pantalla. GPL-3.0-or-later. */
import { caselles, type Casella, type Codi, type Mode, type Pagina, type Plafo } from '../plafons';

export interface Text { text: string; ini: number; fi: number }

export interface Estat extends Text {
  desfer: Text[]; refer: Text[];
  mode: Mode;
  pagina: number;
  /** Encercament: s'està recorrent una fila o un bloc, o les caselles d'un de triat. */
  nivell: 'grup' | 'casella';
  /** Grup i casella assenyalats (índexs de la pàgina actual). */
  grup: number | null;
  casella: number | null;
  /** Mirada guiada: codi de la primera xifra i casella trobada que cal confirmar. */
  xifra: string | null;
  pendent: Casella | null;
  avis: string | null;
}

/** Conseqüències que la pantalla ha d'atendre: dir la lletra o mostrar SÍ i NO en gran. */
export type Efecte = { tipus: 'escrit'; casella: Casella; text: string } | { tipus: 'mostra'; text: string };
export interface Resultat { estat: Estat; efecte?: Efecte }

const MAX_DESFER = 200;

export const inicial = (mode: Mode, t: Text = { text: '', ini: 0, fi: 0 }): Estat => principi({
  ...t, desfer: [], refer: [], mode, pagina: 0, nivell: 'grup', grup: null, casella: null, xifra: null, pendent: null, avis: null,
});

/** Torna al primer pas: després d'escriure, en canviar de mode o en cancel·lar. */
export function principi(e: Estat): Estat {
  return { ...e, pagina: 0, nivell: 'grup', grup: e.mode === 'encercament' ? 0 : null, casella: null, xifra: null, pendent: null, avis: null };
}

export const canviaMode = (e: Estat, mode: Mode): Estat => principi({ ...e, mode });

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

/** Text escrit amb un teclat físic o canviat directament a la zona del missatge. */
export const escriuLliure = (e: Estat, t: Text): Estat => posa(e, t);

export function desfes(e: Estat): Estat {
  const t = e.desfer.at(-1);
  return t ? { ...e, ...t, desfer: e.desfer.slice(0, -1), refer: [...e.refer, copia(e)] } : e;
}

export function refes(e: Estat): Estat {
  const t = e.refer.at(-1);
  return t ? { ...e, ...t, refer: e.refer.slice(0, -1), desfer: [...e.desfer, copia(e)] } : e;
}

/** El missatge nou es pot desfer, com qualsevol altre canvi. */
export const nou = (e: Estat): Estat => principi(posa(e, { text: '', ini: 0, fi: 0 }));

const VARIANTS: Record<string, string> = { A: 'ÀÁ', E: 'ÈÉ', I: 'ÍÏ', O: 'ÒÓ', U: 'ÚÜ', C: 'Ç', N: 'Ñ' };

/** Lletres accentuades que poden substituir la que hi ha just abans del cursor. */
export function variants(e: Text): string[] {
  const c = e.ini === e.fi ? ([...e.text.slice(0, e.ini)].at(-1) ?? '') : '';
  const base = c.normalize('NFD')[0]?.toUpperCase() ?? '';
  return [...(VARIANTS[base] ?? '')].filter(v => v !== c.toUpperCase());
}

export const accentua = (e: Estat, lletra: string): Estat =>
  posa(e, { text: e.text.slice(0, e.ini - 1) + lletra + e.text.slice(e.ini), ini: e.ini, fi: e.fi });

/* ── Escriure amb el plafó ───────────────────────────────────────────────────────────────── */

export function escriu(e: Estat, c: Casella): Resultat {
  if (c.t === 'SÍ' || c.t === 'NO') return { estat: principi(e), efecte: { tipus: 'mostra', text: c.t } };
  const abans = e;
  const ara = c.t === 'ERROR' ? esborra(e) : insereix(e, c.t === 'ESPAI' ? ' ' : c.t);
  return { estat: principi(ara), efecte: { tipus: 'escrit', casella: c, text: c.t === 'ESPAI' ? abans.text.slice(0, abans.ini) : c.t } };
}

/** Obre la pàgina d'un bloc al llibret per passos. */
function obre(e: Estat, p: Plafo, va: number): Estat {
  return { ...e, pagina: va, nivell: 'casella', grup: 0, casella: e.mode === 'encercament' ? primera(p.pagines[va]!, 0) : null, avis: null };
}

const primera = (p: Pagina, g: number): number => p.caselles.findIndex(c => c.g === g);

/** Un toc sobre una casella. Només el teclat directe escriu; els altres modes assenyalen. */
export function toca(e: Estat, p: Plafo, i: number): Resultat {
  const pag = p.pagines[e.pagina]!, c = pag.caselles[i]!, va = pag.grups[c.g]!.va;
  if (e.mode === 'teclat') return va ? { estat: obre(e, p, va) } : escriu(e, c);
  if (e.mode === 'encercament') return { estat: assenyala(e, p, i) };
  return { estat: mira(e, p, c) };
}

/** Assenyala sense escriure: el dit fa el mateix que faria sobre el paper. */
export function assenyala(e: Estat, p: Plafo, i: number): Estat {
  const c = p.pagines[e.pagina]!.caselles[i]!;
  if (e.mode === 'encercament' && e.nivell === 'grup') return { ...e, grup: c.g, casella: null };
  return { ...e, grup: c.g, casella: i };
}

/** Toc mantingut el temps de premuda: equival al «sí» sobre el que s'assenyala. */
export function mante(e: Estat, p: Plafo, i: number): Resultat {
  if (e.mode === 'mirada') return toca(e, p, i);
  if (e.mode === 'teclat') return toca(e, p, i);
  return si(assenyala(e, p, i), p);
}

/** Primera i segona mirada, tocant un bloc o una casella. */
function mira(e: Estat, p: Plafo, c: Casella): Estat {
  const pag = p.pagines[e.pagina]!, g = pag.grups[c.g]!;
  if (g.va) return obre(e, p, g.va);
  if (!p.codi) return { ...e, pendent: c, avis: null };                        // pàgina d'un bloc
  if (p.unitat === 'xifra') return { ...e, xifra: null, pendent: c, avis: null };
  if (e.grup === null || e.pendent) return { ...e, grup: c.g, pendent: null, avis: null };
  // Als E-Tran, la segona mirada és el bloc que porta el senyal; als plafons compactes, tocar un altre bloc
  // corregeix la primera mirada, i tocar una lletra del bloc triat la indica directament.
  const senyal = pag.codis!.find(k => k.g === c.g);
  if (senyal) return codi(e, p, senyal);
  return c.g === e.grup ? { ...e, pendent: c, avis: null } : { ...e, grup: c.g, avis: null };
}

/** Toc sobre un cercle de color o un número de fora dels blocs. */
export function codi(e: Estat, p: Plafo, k: Codi): Estat {
  const pag = p.pagines[e.pagina]!;
  if (e.mode !== 'mirada') return e;
  if (p.unitat === 'xifra') {
    if (e.xifra === null || e.pendent) return { ...e, xifra: k.k, grup: Number(k.k) - 1, pendent: null, avis: null };
    const c = pag.caselles.find(x => x.k === e.xifra! + k.k);
    return c ? { ...e, pendent: c, avis: null } : { ...e, xifra: null, grup: null, avis: `Cap lletra no té el codi ${e.xifra}${k.k}. Torneu a començar.` };
  }
  if (e.grup === null || e.pendent) return k.g === undefined ? { ...e, avis: 'Primer toca el bloc que ha mirat.' } : { ...e, grup: k.g, pendent: null, avis: null };
  const c = pag.caselles.find(x => x.g === e.grup && x.k === k.k);
  return c ? { ...e, pendent: c, avis: null } : e;
}

/** La persona ha dit «sí» al que hi ha assenyalat. */
export function si(e: Estat, p: Plafo): Resultat {
  if (e.mode === 'mirada') return e.pendent ? escriu(e, e.pendent) : { estat: e };
  const pag = p.pagines[e.pagina]!;
  if (e.nivell === 'casella') return e.casella === null ? { estat: e } : escriu(e, pag.caselles[e.casella]!);
  if (e.grup === null) return { estat: e };
  const g = pag.grups[e.grup]!, seves = caselles(pag, e.grup);
  if (g.va) return { estat: obre(e, p, g.va) };
  if (seves.length === 1) return escriu(e, seves[0]!);
  return { estat: { ...e, nivell: 'casella', casella: primera(pag, e.grup), avis: null } };
}

/** Passa a la fila, el bloc o la casella següent; després de l'última torna a la primera. */
export function seguent(e: Estat, p: Plafo, pas = 1): Estat {
  const pag = p.pagines[e.pagina]!;
  if (e.nivell === 'grup') {
    const n = pag.grups.length;
    return { ...e, grup: e.grup === null ? 0 : (e.grup + pas + n) % n };
  }
  const ids = pag.caselles.flatMap((c, i) => (c.g === e.grup ? [i] : []));
  const ara = ids.indexOf(e.casella ?? -1);
  return { ...e, casella: ids[ara < 0 ? 0 : (ara + pas + ids.length) % ids.length]! };
}

/** Torna un pas enrere sense escriure: de les lletres a les files, o de la confirmació a la primera mirada. */
export function enrere(e: Estat): Estat {
  if (e.mode === 'mirada' || e.pagina > 0) {
    const grup = e.pagina > 0 && e.mode === 'encercament' ? e.pagina - 1 : null;
    const p = principi(e);
    return grup === null ? p : { ...p, grup };
  }
  return { ...e, nivell: 'grup', casella: null, avis: null };
}

export const potEnrere = (e: Estat): boolean =>
  e.pagina > 0 || (e.mode === 'encercament' && e.nivell === 'casella') || (e.mode === 'mirada' && (e.grup !== null || e.pendent !== null));
