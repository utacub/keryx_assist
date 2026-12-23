/* Veus Piper que es poden descarregar: les mateixes d'UTAC Keryx i d'UTAC LECAA Docs. GPL-3.0-or-later. */
import type { Llengua } from '../text-keryx';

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
    clau: 'ona-medium', lang: 'ca-ES', per: ['ca'], titol: 'Ona', descripcio: 'Veu femenina, català central.', bytes: 63_221_984,
    ...font('ca/ca_ES/upc_ona/medium/ca_ES-upc_ona-medium'), llicencia: 'dades de veu de la UPC (Festcat), CC BY-SA 3.0 ES.',
    veus: [{ id: 'ona-medium', nom: 'Ona', dialecte: 'central' }],
  },
  {
    clau: 'davefx-medium', lang: 'es-ES', per: ['es', 'gl'], titol: 'Davefx', descripcio: 'Veu masculina, castellà d’Espanya.', bytes: 63_221_984,
    ...font('es/es_ES/davefx/medium/es_ES-davefx-medium'), llicencia: 'dades de veu d’OHF-Voice (voice-datasets), CC0.',
    veus: [{ id: 'davefx-medium', nom: 'Davefx', dialecte: 'Espanya' }],
  },
  {
    clau: 'sharvard-medium', lang: 'es-ES', per: ['es'], titol: 'Sharvard', descripcio: 'Dues veus, femenina i masculina, castellà d’Espanya.', bytes: 76_753_841,
    ...font('es/es_ES/sharvard/medium/es_ES-sharvard-medium'), llicencia: 'corpus Sharvard (Universitat d’Edimburg), CC BY 3.0.',
    veus: [{ id: 'sharvard-f', nom: 'Sharvard femenina', dialecte: 'Espanya', locutor: 1 }, { id: 'sharvard-m', nom: 'Sharvard masculina', dialecte: 'Espanya', locutor: 0 }],
  },
  // Les basques no tenen segona còpia.
  {
    clau: 'maider-medium', lang: 'eu-ES', per: ['eu'], titol: 'Maider', descripcio: 'Veu femenina, basc unificat.', bytes: 63_221_984,
    ...font('eu/eu_ES/maider/medium/eu_ES-maider-medium', false), llicencia: 'itzune/maider-dataset, CC BY 4.0.',
    veus: [{ id: 'maider-medium', nom: 'Maider', dialecte: 'Euskadi' }],
  },
  {
    clau: 'antton-medium', lang: 'eu-ES', per: ['eu'], titol: 'Antton', descripcio: 'Veu masculina, basc unificat.', bytes: 63_221_984,
    ...font('eu/eu_ES/antton/medium/eu_ES-antton-medium', false), llicencia: 'itzune/antton-dataset, CC BY 4.0.',
    veus: [{ id: 'antton-medium', nom: 'Antton', dialecte: 'Euskadi' }],
  },
  {
    clau: 'tugao-medium', lang: 'pt-PT', per: ['gl'], titol: 'Tugão', descripcio: 'Veu de portuguès europeu. Alternativa per al gallec.', bytes: 63_221_984,
    ...font('pt/pt_PT/tug%C3%A3o/medium/pt_PT-tug%C3%A3o-medium'), llicencia: 'dades de veu de domini públic (CC0).',
    veus: [{ id: 'tugao-medium', nom: 'Tugão', dialecte: 'Portugal' }],
  },
];
