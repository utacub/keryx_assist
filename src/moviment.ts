/* Pas d'una pantalla a l'altra. El plafó va de la miniatura al seu lloc, i al revés, sense tallar-se. Es fa amb animacions
 * pròpies i no amb View Transitions perquè aquestes no deixen tocar res mentre duren: aquí el plafó ja respon des del
 * primer moment. */

/** Si el dispositiu demana menys moviment, els canvis són immediats. */
export const quiet = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Durada del moviment, en ms. */
export const PAS = 420;
/** La corba, definida a l'estil: una molla sense rebot. */
export const molla = (): string => getComputedStyle(document.documentElement).getPropertyValue('--molla').trim() || 'ease-out';

const des = (d: DOMRect, a: DOMRect): string => `translate(${d.left - a.left}px, ${d.top - a.top}px) scale(${d.width / a.width})`;

/** Mou un element des d'on era fins on és ara. */
export function vola(el: HTMLElement, d: DOMRect | undefined): void {
  const a = el.getBoundingClientRect();
  if (quiet() || !d?.width || !a.width) return;
  el.animate([{ transform: des(d, a), transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: PAS, easing: molla() });
}
export function apareix(els: Iterable<Element>, espera = 0): void {
  if (!quiet()) for (const e of els) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: espera, easing: 'ease-out', fill: 'backwards' });
}

/** Posa una pantalla nova. L'anterior s'esvaeix, sense rebre cap toc; si `peca` té on anar, hi vola per davant. */
export function canviaPantalla(arrel: HTMLElement, nova: HTMLElement, alt: number, peca?: HTMLElement | null, on?: () => DOMRect | undefined): void {
  const vella = arrel.firstElementChild as HTMLElement | null;
  document.querySelectorAll('.marxa').forEach(e => e.remove());
  if (!vella || quiet()) { arrel.replaceChildren(nova); scrollTo(0, alt); return; }
  const r = vella.getBoundingClientRect(), p = peca?.getBoundingClientRect();
  vella.inert = true; vella.classList.add('marxa'); if (peca) vella.classList.add('davant');
  vella.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  arrel.replaceChildren(nova); document.body.append(vella); scrollTo(0, alt);
  const final = on?.();
  if (peca && p && final?.width) {
    for (const e of vella.querySelectorAll('.dalt, .eines')) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    peca.animate([{ transform: 'none', transformOrigin: '0 0' }, { transform: des(final, p), transformOrigin: '0 0' }], { duration: PAS, easing: molla(), fill: 'forwards' });
    vella.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: PAS, fill: 'forwards' }).finished.then(() => vella.remove(), () => {});
  } else vella.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }).finished.then(() => vella.remove(), () => {});
}
