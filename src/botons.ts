import type { NomIcona } from './dom';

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
  parla: { icona: 'volume-2', nom: 'Parla', curt: 'Parla', visible: true },
  espai: { icona: 'space', nom: 'Espai', curt: 'Espai', nota: 'Només als plafons que no tenen la tecla ESPAI', visible: true },
  lletra: { icona: 'delete', nom: 'Esborra l’última lletra', curt: 'Lletra', visible: true },
  paraula: { icona: 'esborra-paraula', nom: 'Esborra l’última paraula', curt: 'Paraula', visible: true },
  desfes: { icona: 'undo-2', nom: 'Desfés', curt: 'Desfés', visible: true },
  refes: { icona: 'redo-2', nom: 'Refés', curt: 'Refés', visible: true },
  mes: { icona: 'case-upper', nom: 'Més lletres i signes', curt: 'Signes', visible: true },
  mostra: { icona: 'eye', nom: 'Mostra el missatge en gran', curt: 'Mostra', visible: false },
  copia: { icona: 'copy', nom: 'Copia el missatge', curt: 'Copia', visible: false },
  tot: { icona: 'trash-2', nom: 'Esborra-ho tot', curt: 'Tot', visible: true },
  ple: { icona: 'maximize', nom: 'Pantalla completa', curt: 'Pantalla', nota: 'Només es veu el plafó', visible: true },
  ajuda: { icona: 'circle-question-mark', nom: 'Ajuda d’aquest plafó', curt: 'Ajuda', visible: true },
};
export const NOMS_BOTONS = Object.keys(BOTONS) as NomBoto[];

export type Mida = 'petits' | 'mitjans' | 'grans';
export const MIDES: Record<Mida, string> = { petits: 'Petits', mitjans: 'Mitjans', grans: 'Grans' };
