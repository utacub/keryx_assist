import { boto, h, icona } from '../dom';
import { ajustos } from '../ajustos';
import { PLAFONS, PROPERS, SECCIONS, plafo, type Fitxa } from '../plafons';
import { imatge } from '../plafons/imatges';
import marca from '../marca.png';
import { dialegAjustos, dialegInfo } from './dialegs';

export const logotip = (): HTMLElement => h('div', { class: 'marca' }, h('img', { src: marca, alt: 'UTAC Keryx', width: 719, height: 177 }), h('span', {}, 'Assistit'));

const miniatura = (full: string): HTMLElement => h('span', { class: 'miniatura' }, h('img', { src: imatge(full), alt: '', loading: 'lazy', decoding: 'async' }));
const usos = (f: Fitxa): string => f.usos.join(' · ').replace('Encercament assistit', 'Encercament');

export function inici(text: string, obre: (id: string) => void): HTMLElement {
  const targeta = (id: string): HTMLElement => {
    const p = plafo(id)!;
    return h('li', {}, h('button', { type: 'button', class: 'targeta', onclick: () => obre(id) }, miniatura(p.pagines[0]!.full), h('span', { class: 'peu' }, h('strong', {}, p.fitxa.nom), h('small', {}, usos(p.fitxa)))));
  };
  const darrer = PLAFONS.find(p => p.id === ajustos.darrer);
  return h('div', { class: 'inici' },
    h('header', { class: 'cap' }, logotip(), h('div', { class: 'accions' }, boto('info', 'Sobre l’app', () => { dialegInfo(); }, { class: 'nomes-icona' }), boto('settings', 'Ajustos', () => { dialegAjustos(); }, { class: 'nomes-icona' }))),
    h('main', {},
      h('div', { class: 'titular' }, h('h1', {}, 'Quin plafó faràs servir?'), h('p', {}, 'La persona indica les lletres i tu les escrius tocant el mateix plafó.')),
      darrer && h('button', { type: 'button', class: 'continua', onclick: () => obre(darrer.id) },
        miniatura(darrer.pagines[0]!.full),
        h('span', { class: 'que' }, h('small', {}, text.trim() ? 'Continua el missatge' : 'L’últim que has fet servir'), h('strong', {}, text.trim() ? `«${text.trim()}»` : darrer.fitxa.nom), text.trim() ? h('span', {}, darrer.fitxa.nom) : null),
        icona('chevron-right')),
      ...SECCIONS.map(s => h('section', {}, h('h2', {}, s.titol), h('ul', { class: 'graella-plafons' }, ...s.ids.map(targeta)))),
      h('section', { class: 'propers' }, h('h2', {}, 'Frases i Speakbook'), h('p', { class: 'nota' }, 'Aquests plafons encara no es poden fer servir a l’app.'),
        h('ul', { class: 'graella-plafons' }, ...PROPERS.map(p => h('li', { class: 'targeta inactiva' }, miniatura(p.full), h('span', { class: 'peu' }, h('strong', {}, p.fitxa.nom), h('small', {}, 'Més endavant'))))))));
}
