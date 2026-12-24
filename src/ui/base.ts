/* Peces comunes dels diàlegs i els avisos. */
import { boto, h, icona } from '../dom';
import { PAS, quiet } from '../moviment';
import { tr } from '../idioma';

/** Treu un element quan ha acabat de marxar (l'animació és a l'estil). */
export const treu = (e: Element): void => { setTimeout(() => e.remove(), quiet() ? 0 : PAS); };

export function dialeg(titol: string, classe: string, ...cos: (Node | string | false | null)[]): HTMLDialogElement {
  const d = h('dialog', { class: `dialeg ${classe}`, 'aria-label': titol },
    h('header', {}, h('h2', { tabindex: -1, autofocus: true }, titol), boto('x', tr('Tanca', 'Cerrar'), () => d.close(), { class: 'nomes-icona' })),
    h('div', { class: 'interior' }, ...cos));
  d.addEventListener('click', ev => { if (ev.target === d) d.close(); });
  d.addEventListener('close', () => treu(d));
  document.body.append(d); d.showModal();
  return d;
}

export const enllac = (href: string, text: string): HTMLElement => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);

export const seccio = (titol: string, ...c: (Node | string | false | null)[]): HTMLElement => h('section', {}, h('h3', {}, titol), ...c);

export function interruptor(text: string, nota: string, valor: boolean, posa: (v: boolean) => void): HTMLElement {
  const i = h('input', { type: 'checkbox', role: 'switch', checked: valor });
  i.addEventListener('change', () => posa(i.checked));
  return h('label', { class: 'interruptor' }, h('span', {}, h('strong', {}, text), h('small', {}, nota)), i);
}

/* ── Avís breu ────────────────────────────────────────────────────────────────────────────── */

let rellotge = 0;
export function treuAvis(): void {
  clearTimeout(rellotge);
  const a = document.querySelector('.avis:not(.surt)');
  if (a) { a.classList.add('surt'); treu(a); }
}
export function avisa(text: string, accio?: { text: string; fes: () => void }): void {
  treuAvis();
  const el = h('div', { class: 'avis', role: 'status' }, icona('info'), h('span', {}, text), accio && h('button', { type: 'button', onclick: () => { treuAvis(); accio.fes(); } }, accio.text));
  // Va a sobre del missatge i no en surt: així no tapa ni el plafó ni els botons del costat.
  const m = document.querySelector('.missatge')?.getBoundingClientRect();
  if (m?.width) { el.style.left = `${m.left + m.width / 2}px`; el.style.maxWidth = `${Math.min(m.width, 640)}px`; el.classList.toggle('estret', m.width < 260); if (m.width < 260 && m.height < 125) { el.classList.add('baix'); el.style.top = `${m.top}px`; } }
  document.body.append(el);
  rellotge = window.setTimeout(treuAvis, 6000);
}
