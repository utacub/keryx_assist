import type { NomIcona } from './dom';
import { esApple } from './aparell';
import { tr } from './idioma';

/** A l'iPad i a l'iPhone, l'app no pot amagar les barres del navegador; instal·lada, no n'hi ha. */
const ambBarres = (): boolean => esApple() && matchMedia('(display-mode: browser)').matches;

/** Botons de fora del plafó que es poden mostrar o amagar. «Plafons» i «Ajustos» hi són sempre. */
export type NomBoto = 'parla' | 'espai' | 'lletra' | 'paraula' | 'desfes' | 'refes' | 'mes' | 'mostra' | 'copia' | 'tot' | 'ple' | 'ajuda';
export interface Boto {
  icona: NomIcona; nom: string;
  /** Text que surt sota la icona amb els botons grans. */
  curt: string;
  nota?: string;
  /** Si es veu d'entrada. */
  visible: boolean;
}

export const BOTONS: Record<NomBoto, Boto> = {
  parla: { icona: 'volume-2', get nom() { return tr('Parla', 'Hablar'); }, get curt() { return tr('Parla', 'Hablar'); }, visible: true },
  espai: { icona: 'space', get nom() { return tr('Espai', 'Espacio'); }, get curt() { return tr('Espai', 'Espacio'); }, get nota() { return tr('Només als plafons que no tenen la tecla ESPAI', 'Solo en los tableros que no tienen la tecla ESPAI'); }, visible: true },
  lletra: { icona: 'delete', get nom() { return tr('Esborra l’última lletra', 'Borrar la última letra'); }, get curt() { return tr('Lletra', 'Letra'); }, visible: true },
  paraula: { icona: 'esborra-paraula', get nom() { return tr('Esborra l’última paraula', 'Borrar la última palabra'); }, get curt() { return tr('Paraula', 'Palabra'); }, visible: true },
  desfes: { icona: 'undo-2', get nom() { return tr('Desfés', 'Deshacer'); }, get curt() { return tr('Desfés', 'Deshacer'); }, visible: true },
  refes: { icona: 'redo-2', get nom() { return tr('Refés', 'Rehacer'); }, get curt() { return tr('Refés', 'Rehacer'); }, visible: true },
  mes: { icona: 'case-upper', get nom() { return tr('Més lletres i signes', 'Más letras y signos'); }, get curt() { return tr('Signes', 'Signos'); }, visible: true },
  mostra: { icona: 'eye', get nom() { return tr('Mostra el missatge en gran', 'Mostrar el mensaje en grande'); }, get curt() { return tr('Mostra', 'Mostrar'); }, visible: false },
  copia: { icona: 'copy', get nom() { return tr('Copia el missatge', 'Copiar el mensaje'); }, get curt() { return tr('Copia', 'Copiar'); }, visible: false },
  tot: { icona: 'trash-2', get nom() { return tr('Esborra-ho tot', 'Borrarlo todo'); }, get curt() { return tr('Tot', 'Todo'); }, visible: true },
  ple: { icona: 'maximize', nom: 'Pantalla completa', curt: 'Pantalla', get nota() { return ambBarres() ? tr('Només es veu el plafó. Si instal·les l’app, tampoc no es veuen les barres del Safari', 'Solo se ve el tablero. Si instalas la app, tampoco se ven las barras de Safari') : tr('Només es veu el plafó', 'Solo se ve el tablero'); }, visible: true },
  ajuda: { icona: 'circle-question-mark', get nom() { return tr('Ajuda d’aquest plafó', 'Ayuda de este tablero'); }, get curt() { return tr('Ajuda', 'Ayuda'); }, visible: true },
};
export const NOMS_BOTONS = Object.keys(BOTONS) as NomBoto[];

export type Mida = 'petits' | 'mitjans' | 'grans';
export const MIDES: Record<Mida, string> = { get petits() { return tr('Petits', 'Pequeños'); }, get mitjans() { return tr('Mitjans', 'Medianos'); }, get grans() { return tr('Grans', 'Grandes'); } };
