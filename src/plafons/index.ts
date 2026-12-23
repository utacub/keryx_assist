import dades from './dades.json';
import fitxesCa from './fitxes.json';
import fitxesEs from './fitxes-es.json';
import { perBlocs } from './blocs';
import type { Pagina } from './tipus';
import { idioma, tr, type Idioma } from '../idioma';

export * from './tipus';
export interface Fitxa {
  etiqueta: string; nom: string; resum: string; usos: string[];
  passos: { titol: string; text: string }[]; exemple: string; altres: string; abans: string[];
}
export interface Plafo { id: string; fitxa: Fitxa; pagines: Pagina[] }

const D = dades as unknown as Record<string, { pagines: Pagina[] }>;
const F: Record<Idioma, Record<string, Fitxa>> = { ca: fitxesCa, es: fitxesEs };

/** Els plafons, agrupats per com indica la persona segons la fitxa de cadascun. */
export const SECCIONS: { titol: string; ids: string[] }[] = [
  { get titol() { return tr('Encercament', 'Barrido'); }, ids: ['plafo-aeiou', 'plafo-aeiou-numeros'] },
  { get titol() { return tr('Mirada i encercament', 'Mirada y barrido'); }, ids: ['plafo-blocs', 'plafo-blocs-numeros', 'etran-per-passos', 'etran-per-passos-color'] },
  { get titol() { return tr('Mirada amb codi', 'Mirada con código'); }, ids: ['plafo-blocs-codi-color', 'plafo-blocs-codi-numeric', 'plafo-codificat-dos-digits', 'etran-codi-color', 'etran-codi-numeric'] },
];

/** Plafons de blocs impresos en un sol full. Els E-Tran per passos ja porten un full per a cada bloc. */
const BLOCS = new Set(['plafo-blocs', 'plafo-blocs-numeros', 'plafo-blocs-codi-color', 'plafo-blocs-codi-numeric', 'etran-codi-color', 'etran-codi-numeric']);

export const PLAFONS: Plafo[] = SECCIONS.flatMap(s => s.ids).map(id => {
  const { pagines } = D[id]!;
  return { id, get fitxa() { return F[idioma()][id]!; }, pagines: BLOCS.has(id) ? perBlocs(pagines[0]!) : pagines };
});

export const plafo = (id: string): Plafo | undefined => PLAFONS.find(p => p.id === id);

/** Si el plafó ja té aquesta tecla impresa (ESPAI, ERROR…). */
export const teTecla = (p: Plafo, t: string): boolean => p.pagines.some(x => x.caselles.some(c => c.t === t));
