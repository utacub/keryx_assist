import dades from './dades.json';
import fitxes from './fitxes.json';

/** x, y, amplada i alçada, en punts del full A4 horitzontal (841,89 × 595,28). */
export type Rect = [number, number, number, number];
/** t: text de la casella; g: fila o bloc; k: color, número o codi de dues xifres. */
export interface Casella { t: string; r: Rect; g: number; k?: string }
/** va: pàgina del llibret que obre aquest bloc. */
export interface Grup { r: Rect; va?: number }
/** Senyal de la segona mirada. g: bloc que el porta (E-Tran). */
export interface Codi { k: string; r: Rect; g?: number; rodo?: boolean }
export interface Pagina { full: string; caselles: Casella[]; grups: Grup[]; codis?: Codi[] }
export interface Fitxa {
  etiqueta: string; nom: string; resum: string; usos: string[];
  passos: { titol: string; text: string }[]; exemple: string; altres: string; abans: string[];
}

export type Mode = 'teclat' | 'encercament' | 'mirada';
export type Unitat = 'fila' | 'bloc' | 'xifra';

export interface Plafo {
  id: string; fitxa: Fitxa; pagines: Pagina[]; modes: Mode[];
  /** Com s'anomena el primer pas. */
  unitat: Unitat;
  /** Com s'anomena la segona mirada, si el plafó té codi. */
  codi?: 'color' | 'número' | 'xifra';
}

export const AMPLE = 841.89;
export const ALT = 595.28;

type Dades = Record<string, { pagines: Pagina[] }>;
const D = dades as unknown as Dades;
const F = fitxes as Record<string, Fitxa>;

const def = (id: string, unitat: Unitat, modes: Mode[], codi?: Plafo['codi']): Plafo =>
  ({ id, fitxa: F[id]!, pagines: D[id]!.pagines, modes, unitat, ...(codi ? { codi } : {}) });

const T: Mode = 'teclat', E: Mode = 'encercament', M: Mode = 'mirada';

/** Els modes de cada plafó són els usos que indica la seva fitxa, més el teclat directe. */
export const PLAFONS: Plafo[] = [
  def('plafo-aeiou', 'fila', [T, E]),
  def('plafo-aeiou-numeros', 'fila', [T, E]),
  def('plafo-qwerty', 'fila', [T, E]),
  def('plafo-blocs', 'bloc', [T, E]),
  def('plafo-blocs-numeros', 'bloc', [T, E]),
  def('etran-per-passos', 'bloc', [T, E, M]),
  def('etran-per-passos-color', 'bloc', [T, E, M]),
  def('plafo-blocs-codi-color', 'bloc', [T, E, M], 'color'),
  def('plafo-blocs-codi-numeric', 'bloc', [T, E, M], 'número'),
  def('plafo-codificat-dos-digits', 'xifra', [T, M], 'xifra'),
  def('etran-codi-color', 'bloc', [T, E, M], 'color'),
  def('etran-codi-numeric', 'bloc', [T, M], 'número'),
];

export const SECCIONS: { titol: string; ids: string[] }[] = [
  { titol: 'Encercament i indicació directa', ids: ['plafo-aeiou', 'plafo-aeiou-numeros', 'plafo-qwerty'] },
  { titol: 'Mirada i encercament', ids: ['plafo-blocs', 'plafo-blocs-numeros', 'etran-per-passos', 'etran-per-passos-color'] },
  { titol: 'Mirada amb codi', ids: ['plafo-blocs-codi-color', 'plafo-blocs-codi-numeric', 'plafo-codificat-dos-digits', 'etran-codi-color', 'etran-codi-numeric'] },
];

/** Plafons de frases: encara no es poden fer servir a l'app. */
export const PROPERS: { id: string; full: string; fitxa: Fitxa }[] =
  ['frases-codi-ulls-catala', 'frases-codi-ulls-castella', 'frases-predefinides', 'speakbook-catala']
    .map(id => ({ id, full: `${id}-2`, fitxa: F[id]! }));

export const plafo = (id: string): Plafo | undefined => PLAFONS.find(p => p.id === id);

/** «dalt a l'esquerra», «al centre»… tal com es veu el full. */
export function posicio(r: Rect): string {
  const cx = (r[0] + r[2] / 2) / AMPLE, cy = (r[1] + r[3] / 2) / ALT;
  const v = cy < 0.4 ? 'dalt' : cy > 0.6 ? 'baix' : '';
  const h = cx < 0.4 ? 'a l’esquerra' : cx > 0.6 ? 'a la dreta' : 'al centre';
  return v ? `${v} ${h}` : h;
}

export const caselles = (p: Pagina, g: number): Casella[] => p.caselles.filter(c => c.g === g);
