/* Veus Piper que es poden descarregar: les mateixes d'UTAC Keryx i d'UTAC LECAA Docs. GPL-3.0-or-later. */
import type { Llengua } from '../text-keryx';
import { tr } from '../../idioma';

export interface Model {
  clau: string;
  /** Etiqueta BCP 47 de la veu, i a quines llengües s'ofereix. */
  lang: string; per: Llengua[];
  titol: string; descripcio: string;
  /** Mida publicada, per dir quant ocupa i quant en falta. Les dues còpies d'un model poden variar uns quants kB. */
  bytes: number;
  /** Adreces del model, per ordre. La configuració és a la mateixa adreça amb «.json» al final. */
  urls: string[];
  llicencia: string; urlLlicencia: string;
  veus: { id: string; nom: string; dialecte: string; locutor?: number }[];
}

const RHASSPY = 'https://huggingface.co/rhasspy/piper-voices/', COPIA = 'https://huggingface.co/diffusionstudio/piper-voices/';
const fitxa = (cami: string): string => `${RHASSPY}tree/main/${cami.slice(0, cami.lastIndexOf('/'))}`;
const font = (cami: string, copia = true): Pick<Model, 'urls' | 'urlLlicencia'> => ({
  urls: [RHASSPY, ...(copia ? [COPIA] : [])].map(b => `${b}resolve/main/${cami}.onnx`), urlLlicencia: fitxa(cami),
});

export const MODELS: Model[] = [
  {
    clau: 'ona-medium', lang: 'ca-ES', per: ['ca'], titol: 'Ona', get descripcio() { return tr('Veu femenina, català central.', 'Voz femenina, catalán central.'); }, bytes: 63_221_984,
    ...font('ca/ca_ES/upc_ona/medium/ca_ES-upc_ona-medium'), get llicencia() { return tr('dades de veu de la UPC (Festcat), CC BY-SA 3.0 ES.', 'datos de voz de la UPC (Festcat), CC BY-SA 3.0 ES.'); },
    veus: [{ id: 'ona-medium', nom: 'Ona', dialecte: 'central' }],
  },
  {
    clau: 'davefx-medium', lang: 'es-ES', per: ['es', 'gl'], titol: 'Davefx', get descripcio() { return tr('Veu masculina, castellà d’Espanya.', 'Voz masculina, castellano de España.'); }, bytes: 63_221_984,
    ...font('es/es_ES/davefx/medium/es_ES-davefx-medium'), get llicencia() { return tr('dades de veu d’OHF-Voice (voice-datasets), CC0.', 'datos de voz de OHF-Voice (voice-datasets), CC0.'); },
    veus: [{ id: 'davefx-medium', nom: 'Davefx', get dialecte() { return tr('Espanya', 'España'); } }],
  },
  {
    clau: 'sharvard-medium', lang: 'es-ES', per: ['es'], titol: 'Sharvard', get descripcio() { return tr('Dues veus, femenina i masculina, castellà d’Espanya.', 'Dos voces, femenina y masculina, castellano de España.'); }, bytes: 76_753_841,
    ...font('es/es_ES/sharvard/medium/es_ES-sharvard-medium'), get llicencia() { return tr('corpus Sharvard (Universitat d’Edimburg), CC BY 3.0.', 'corpus Sharvard (Universidad de Edimburgo), CC BY 3.0.'); },
    veus: [{ id: 'sharvard-f', nom: 'Sharvard femenina', get dialecte() { return tr('Espanya', 'España'); }, locutor: 1 }, { id: 'sharvard-m', nom: 'Sharvard masculina', get dialecte() { return tr('Espanya', 'España'); }, locutor: 0 }],
  },
  // Les basques no tenen segona còpia.
  {
    clau: 'maider-medium', lang: 'eu-ES', per: ['eu'], titol: 'Maider', get descripcio() { return tr('Veu femenina, basc unificat.', 'Voz femenina, euskera unificado.'); }, bytes: 63_221_984,
    ...font('eu/eu_ES/maider/medium/eu_ES-maider-medium', false), llicencia: 'itzune/maider-dataset, CC BY 4.0.',
    veus: [{ id: 'maider-medium', nom: 'Maider', dialecte: 'Euskadi' }],
  },
  {
    clau: 'antton-medium', lang: 'eu-ES', per: ['eu'], titol: 'Antton', get descripcio() { return tr('Veu masculina, basc unificat.', 'Voz masculina, euskera unificado.'); }, bytes: 63_221_984,
    ...font('eu/eu_ES/antton/medium/eu_ES-antton-medium', false), llicencia: 'itzune/antton-dataset, CC BY 4.0.',
    veus: [{ id: 'antton-medium', nom: 'Antton', dialecte: 'Euskadi' }],
  },
  {
    clau: 'tugao-medium', lang: 'pt-PT', per: ['gl'], titol: 'Tugão', get descripcio() { return tr('Veu de portuguès europeu. Alternativa per al gallec.', 'Voz de portugués europeo. Alternativa para el gallego.'); }, bytes: 63_221_984,
    ...font('pt/pt_PT/tug%C3%A3o/medium/pt_PT-tug%C3%A3o-medium'), get llicencia() { return tr('dades de veu de domini públic (CC0).', 'datos de voz de dominio público (CC0).'); },
    veus: [{ id: 'tugao-medium', nom: 'Tugão', dialecte: 'Portugal' }],
  },
];
