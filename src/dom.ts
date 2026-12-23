import { idioma } from './idioma';

type Fill = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;

/** Crea un element. Els textos entren sempre com a text, mai com a HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...fills: (Fill | Fill[])[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') e.className = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const f of fills.flat()) if (f !== null && f !== undefined && f !== false) e.append(f instanceof Node ? f : String(f));
  return e;
}

const ICONES = Object.fromEntries(Object.entries({
  ...import.meta.glob<string>('/node_modules/lucide-static/icons/{volume-2,square,settings,circle-question-mark,chevron-left,chevron-right,x,delete,undo-2,redo-2,space,copy,plus,minus,rotate-cw,info,trash-2,case-upper,corner-up-left,eye,maximize,minimize,download,refresh-cw,cloud,tablet,check}.svg', { query: '?raw', import: 'default', eager: true }),
  ...import.meta.glob<string>('/src/icones/*.svg', { query: '?raw', import: 'default', eager: true }),
}).map(([cami, svg]) => [cami.slice(cami.lastIndexOf('/') + 1, -4), svg]));

export type NomIcona = 'volume-2' | 'square' | 'settings' | 'circle-question-mark' | 'chevron-left' | 'chevron-right' | 'x' | 'delete' | 'undo-2' | 'redo-2' | 'space'
  | 'copy' | 'plus' | 'minus' | 'rotate-cw' | 'info' | 'trash-2' | 'case-upper' | 'corner-up-left' | 'eye' | 'maximize' | 'minimize' | 'download' | 'refresh-cw' | 'cloud' | 'tablet' | 'check' | 'esborra-paraula';

/** Icona de Lucide (llicència ISC), o una de pròpia feta amb el mateix traç. */
export function icona(nom: NomIcona): SVGElement {
  const t = document.createElement('template');
  t.innerHTML = ICONES[nom]!;
  const s = t.content.querySelector('svg')!;
  s.setAttribute('class', 'icona'); s.setAttribute('aria-hidden', 'true');
  return s;
}

export const NS = 'http://www.w3.org/2000/svg';
export function s(tag: string, props: Record<string, string | number> = {}): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props)) e.setAttribute(k, String(v));
  return e;
}

/** Botó amb icona i text. */
export function boto(nom: NomIcona | null, text: string, fes: () => void, props: Props = {}): HTMLButtonElement {
  return h('button', { type: 'button', onclick: fes, ...props, class: `boto ${props.class ?? ''}` }, nom && icona(nom), h('span', { class: 'text' }, text));
}

export const segons = (ms: number): string => (ms / 1000).toLocaleString(idioma(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' s';
