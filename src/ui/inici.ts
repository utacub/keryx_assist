import { boto, h, icona } from '../dom';
import { ajustos } from '../ajustos';
import { PLAFONS, SECCIONS, plafo } from '../plafons';
import { imatge } from '../plafons/imatges';
import conjunt from '../marca/utac-keryx-assist.png';
import logo from '../marca/keryx-assist.svg';
import simbol from '../marca/simbol.svg';
import { botoInstal } from './instal';
import { dialegAjustos } from './dialegs';
import { dialegInformacio } from './informacio';

/** Logotip del kit de marca. El conjunt amb la UTAC demana 260 px o més; per sota, el logotip sol; i per sota de 160, el símbol. */
export const logotip = (): HTMLElement => h('div', { class: 'marca', role: 'img', 'aria-label': 'UTAC Keryx Assist' }, h('img', { class: 'conjunt', src: conjunt, alt: '', width: 1600, height: 466 }), h('img', { class: 'sol', src: logo, alt: '', width: 650, height: 286 }), h('img', { class: 'simbol', src: simbol, alt: '', width: 286, height: 286 }));

const miniatura = (full: string): HTMLElement => h('span', { class: 'miniatura' }, h('img', { src: imatge(full), alt: '', decoding: 'async' }));
export function inici(text: string, obre: (id: string, des: DOMRect) => void): HTMLElement {
  const tria = (id: string) => (ev: Event): void => obre(id, (ev.currentTarget as Element).querySelector('.miniatura')!.getBoundingClientRect());
  const targeta = (id: string): HTMLElement => {
    const p = plafo(id)!;
    return h('li', {}, h('button', { type: 'button', class: 'targeta', 'data-plafo': id, onclick: tria(id) }, miniatura(p.pagines[0]!.full), h('span', { class: 'peu' }, h('strong', {}, p.fitxa.nom))));
  };
  const darrer = PLAFONS.find(p => p.id === ajustos.darrer);
  return h('div', { class: 'inici' },
    h('header', { class: 'cap' }, logotip(), h('div', { class: 'eines-inici' }, botoInstal(), boto('info', 'Informació de Keryx Assist', () => { dialegInformacio(); }, { class: 'nomes-icona' }), boto('settings', 'Ajustos', () => { dialegAjustos(); }, { class: 'nomes-icona' }))),
    h('main', {},
      h('div', { class: 'titular' }, h('h1', {}, 'Quin plafó faràs servir?'), h('p', {}, 'La persona indica les lletres i tu les escrius tocant el mateix plafó.')),
      darrer && h('button', { type: 'button', class: 'continua', onclick: tria(darrer.id) },
        miniatura(darrer.pagines[0]!.full),
        h('span', { class: 'que' }, h('small', {}, text.trim() ? 'Continua el missatge' : 'L’últim que has fet servir'), h('strong', {}, text.trim() ? `«${text.trim()}»` : darrer.fitxa.nom), text.trim() ? h('span', {}, darrer.fitxa.nom) : null),
        icona('chevron-right')),
      ...SECCIONS.map(s => h('section', {}, h('h2', {}, s.titol), h('ul', { class: 'graella-plafons' }, ...s.ids.map(targeta))))));
}
