import dades from './dades.json';
import fitxes from './fitxes.json';
import { perBlocs } from './blocs';
import type { Pagina } from './tipus';

export * from './tipus';
export interface Fitxa {
  etiqueta: string; nom: string; resum: string; usos: string[];
  passos: { titol: string; text: string }[]; exemple: string; altres: string; abans: string[];
}
export interface Plafo { id: string; fitxa: Fitxa; pagines: Pagina[] }

const D = dades as unknown as Record<string, { pagines: Pagina[] }>;
const F = fitxes as Record<string, Fitxa>;

/** Els plafons, agrupats per com indica la persona segons la fitxa de cadascun. */
export const SECCIONS: { titol: string; ids: string[] }[] = [
  { titol: 'Encercament', ids: ['plafo-aeiou', 'plafo-aeiou-numeros'] },
  { titol: 'Mirada i encercament', ids: ['plafo-blocs', 'plafo-blocs-numeros', 'etran-per-passos', 'etran-per-passos-color'] },
  { titol: 'Mirada amb codi', ids: ['plafo-blocs-codi-color', 'plafo-blocs-codi-numeric', 'plafo-codificat-dos-digits', 'etran-codi-color', 'etran-codi-numeric'] },
];

/** Plafons de blocs impresos en un sol full. Els E-Tran per passos ja porten un full per a cada bloc. */
const BLOCS = new Set(['plafo-blocs', 'plafo-blocs-numeros', 'plafo-blocs-codi-color', 'plafo-blocs-codi-numeric', 'etran-codi-color', 'etran-codi-numeric']);

export const PLAFONS: Plafo[] = SECCIONS.flatMap(s => s.ids).map(id => {
  const { pagines } = D[id]!;
  return { id, fitxa: F[id]!, pagines: BLOCS.has(id) ? perBlocs(pagines[0]!) : pagines };
});

/** Plafons de frases: encara no es poden fer servir a l'app. */
export const PROPERS: { id: string; full: string; fitxa: Fitxa }[] =
  ['frases-codi-ulls-catala', 'frases-codi-ulls-castella', 'frases-predefinides', 'speakbook-catala']
    .map(id => ({ id, full: `${id}-2`, fitxa: F[id]! }));

export const plafo = (id: string): Plafo | undefined => PLAFONS.find(p => p.id === id);

/** Si el plafó ja té aquesta tecla impresa (ESPAI, ERROR…). */
export const teTecla = (p: Plafo, t: string): boolean => p.pagines.some(x => x.caselles.some(c => c.t === t));
