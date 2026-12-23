import { h, s } from '../dom';
import { ALT, AMPLE, type Pagina, type Plafo, type Rect } from '../plafons';
import { imatge } from '../plafons/imatges';
import { Premuda } from '../motor/premuda';
import type { Estat } from '../motor/sessio';

/** El que s'ha tocat: una casella o un senyal de fora dels blocs. */
export type Zona = { casella: number } | { codi: number };
export interface Accions {
  temps(): number;
  assenyala(z: Zona): void;
  toc(z: Zona): void;
  mante(z: Zona): void;
}

const FORA = 1000;                       // els codis es numeren a partir d'aquí dins del gest
const zona = (n: number): Zona => (n >= FORA ? { codi: n - FORA } : { casella: n });
const conte = (r: Rect, x: number, y: number, m = 0): boolean => x >= r[0] - m && x <= r[0] + r[2] + m && y >= r[1] - m && y <= r[1] + r[3] + m;
const NOMS: Record<string, string> = { ESPAI: 'Espai', ERROR: 'Error, esborra l’última lletra' };

/** El plafó: el full imprès tal com és, amb les zones que es toquen a sobre, invisibles. */
export class Full {
  readonly el: HTMLElement;
  private fulls = h('div', { class: 'dibuix' });
  private capa = s('svg', { viewBox: `0 0 ${AMPLE} ${ALT}`, class: 'capa', 'aria-hidden': 'true' });
  private marques = s('g');
  private compte = s('g');
  private tecles = h('div', { class: 'tecles', role: 'group' });
  private imatges = new Map<string, HTMLImageElement>();
  private pag!: Pagina;
  private estat!: Estat;
  private gest: Premuda;

  constructor(private plafo: Plafo, private accions: Accions) {
    this.capa.append(this.marques, this.compte);
    this.el = h('div', { class: 'full' }, this.fulls, this.capa, this.tecles);
    for (const p of plafo.pagines) {
      const i = h('img', { src: imatge(p.full), alt: '', draggable: 'false' });
      this.imatges.set(p.full, i); this.fulls.append(i);
    }
    this.gest = new Premuda(() => accions.temps(), {
      assenyala: n => accions.assenyala(zona(n)),
      toc: n => accions.toc(zona(n)),
      completa: n => { this.compte.replaceChildren(); accions.mante(zona(n)); },
      atura: () => this.compte.replaceChildren(),
      comenca: (n, ms) => this.compta(n, ms),
    });
    this.escolta();
  }

  private rect(n: number): Rect { return n >= FORA ? this.pag.codis![n - FORA]!.r : this.pag.caselles[n]!.r; }

  /** Quina tecla hi ha sota el dit. Les separacions entre caselles compten per a la més propera. */
  private busca(ev: PointerEvent): number | null {
    const b = this.el.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * AMPLE, y = (ev.clientY - b.top) / b.height * ALT;
    const { codis = [], caselles, grups } = this.pag;
    if (this.estat.mode === 'mirada') { const k = codis.findIndex(c => conte(c.r, x, y, 4)); if (k >= 0) return FORA + k; }
    let millor = -1, dist = 6;
    caselles.forEach((c, i) => {
      const dx = Math.max(c.r[0] - x, 0, x - c.r[0] - c.r[2]), dy = Math.max(c.r[1] - y, 0, y - c.r[1] - c.r[3]), d = Math.hypot(dx, dy);
      if (d < dist) { dist = d; millor = i; }
    });
    if (millor >= 0) return millor;
    // Dins del marc d'un bloc però fora de les lletres: compta com el bloc sencer, si és un bloc el que es tria.
    const g = grups.findIndex(q => conte(q.r, x, y));
    const triaGrup = g >= 0 && (this.estat.mode === 'encercament' ? this.estat.nivell === 'grup' : this.estat.mode === 'mirada' && this.estat.pagina === 0);
    return triaGrup ? caselles.findIndex(c => c.g === g) : null;
  }

  private escolta(): void {
    const el = this.el;
    el.addEventListener('pointerdown', ev => {
      if (ev.button > 0) return;
      try { el.setPointerCapture(ev.pointerId); } catch { /* el dit ja no hi és */ }
      this.gest.baixa(ev.pointerId, this.busca(ev));
    });
    el.addEventListener('pointermove', ev => this.gest.mou(ev.pointerId, this.busca(ev)));
    el.addEventListener('pointerup', ev => this.gest.puja(ev.pointerId));
    el.addEventListener('pointercancel', () => this.gest.cancella());
    el.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });   // ni lupa ni menú en mantenir premut
    el.addEventListener('mousedown', ev => ev.preventDefault());
    el.addEventListener('contextmenu', ev => ev.preventDefault());
    // Teclat o lector de pantalla: un clic sense dit ni ratolí equival a mantenir premut.
    el.addEventListener('click', ev => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-n]');
      if (ev.detail === 0 && b) { const n = Number(b.dataset.n); this.accions.assenyala(zona(n)); this.accions.mante(zona(n)); }
    });
    el.addEventListener('keydown', ev => this.fletxes(ev));
  }

  private fletxes(ev: KeyboardEvent): void {
    const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[ev.key];
    const b = (ev.target as Element).closest<HTMLElement>('[data-n]');
    if (!d || !b) return;
    ev.preventDefault();
    const c = (r: Rect): [number, number] => [r[0] + r[2] / 2, r[1] + r[3] / 2], [x, y] = c(this.rect(Number(b.dataset.n)));
    let millor: HTMLElement | null = null, cost = Infinity;
    for (const t of this.tecles.children as HTMLCollectionOf<HTMLElement>) {
      const [X, Y] = c(this.rect(Number(t.dataset.n))), a = (X - x) * d[0] + (Y - y) * d[1], l = Math.abs((X - x) * d[1]) + Math.abs((Y - y) * d[0]);
      if (a > 3 && a + 3 * l < cost) { cost = a + 3 * l; millor = t; }
    }
    if (millor) { b.tabIndex = -1; millor.tabIndex = 0; millor.focus(); }
  }

  private munta(pag: Pagina): void {
    this.pag = pag;
    for (const [k, i] of this.imatges) i.hidden = k !== pag.full;
    const tecla = (n: number, r: Rect, nom: string, codi: boolean): HTMLElement => h('button', {
      type: 'button', class: codi ? 'tecla codi' : 'tecla', 'data-n': n, 'aria-label': nom, tabindex: n === 0 ? 0 : -1,
      style: `left:${r[0] / AMPLE * 100}%;top:${r[1] / ALT * 100}%;width:${r[2] / AMPLE * 100}%;height:${r[3] / ALT * 100}%`,
    });
    this.tecles.replaceChildren(
      ...pag.caselles.map((c, i) => tecla(i, c.r, NOMS[c.t] ?? c.t, false)),
      ...(pag.codis ?? []).map((k, i) => tecla(FORA + i, k.r, this.plafo.codi === 'color' ? `Cercle ${k.k}` : `Número ${k.k}`, true)),
    );
    this.tecles.setAttribute('aria-label', this.plafo.fitxa.nom);
  }

  private forma(r: Rect, m: number, classe: string, rodo = false): SVGElement {
    return rodo
      ? s('ellipse', { cx: r[0] + r[2] / 2, cy: r[1] + r[3] / 2, rx: r[2] / 2 + m, ry: r[3] / 2 + m, class: classe })
      : s('rect', { x: r[0] - m, y: r[1] - m, width: r[2] + 2 * m, height: r[3] + 2 * m, rx: 6 + m, class: classe });
  }
  /** Espai lliure entre una zona i les caselles que no en formen part. */
  private marge(r: Rect): number {
    let d = 12;
    for (const { r: q } of this.pag.caselles) if (!conte(r, q[0] + q[2] / 2, q[1] + q[3] / 2)) {
      d = Math.min(d, Math.hypot(Math.max(q[0] - r[0] - r[2], 0, r[0] - q[0] - q[2]), Math.max(q[1] - r[1] - r[3], 0, r[1] - q[1] - q[3])));
    }
    return d;
  }

  /** Un anell al voltant, com qui encercla amb el dit. Passa per la separació que ja hi ha entre caselles; on no hi
   *  cap, porta una vora blanca perquè es vegi sobre qualsevol color. El dibuix del full no es toca. */
  private anell(r: Rect, classe: 'grup' | 'suau' | 'casella' | 'codi', rodo = false): SVGElement[] {
    const lloc = this.marge(r), gruix = classe === 'suau' ? 2.4 : 4, just = lloc < gruix + 1.5;
    const vora = classe === 'casella' || classe === 'codi';
    const g = vora || !just ? gruix : Math.max(2.4, lloc - 0.8), m = just && !vora ? lloc / 2 : just ? 2.4 : Math.min(3, lloc / 2);
    const e = this.forma(r, m, 'anell', rodo); e.setAttribute('stroke-width', String(g));
    if (classe !== 'codi' && (!just || !vora)) return [e];
    const halo = this.forma(r, m, 'halo', rodo); halo.setAttribute('stroke-width', String(g + 2.6));
    return [halo, e];
  }

  private compta(n: number, ms: number): void {
    const r = this.rect(n), m = Math.min(3, Math.max(2.4, this.marge(r) / 2)), via = this.forma(r, m, 'halo'), fons = this.forma(r, m, 'via'), prog = this.forma(r, m, 'progres');
    via.setAttribute('stroke-width', '6');
    prog.setAttribute('pathLength', '1'); prog.style.animationDuration = `${ms}ms`;
    this.compte.replaceChildren(via, fons, prog);
  }

  /** Senyal breu a la casella que s'acaba d'escriure. */
  llampega(pag: Pagina, r: Rect): void {
    if (pag.full !== this.pag.full) return;
    const f = this.forma(r, 2.5, 'escrita');
    this.compte.replaceChildren(f);
    f.addEventListener('animationend', () => f.remove());
  }

  pinta(e: Estat): void {
    this.estat = e;
    const pag = this.plafo.pagines[e.pagina]!;
    if (pag !== this.pag) this.munta(pag);
    const m: SVGElement[] = [], codis = pag.codis ?? [];
    const c = e.pendent ?? (e.casella === null ? null : pag.caselles[e.casella]!);
    const mirada = e.mode === 'mirada';
    if (e.grup !== null && pag.grups.length > 1 && e.mode !== 'teclat' && this.plafo.unitat !== 'xifra') m.push(...this.anell(pag.grups[e.grup]!.r, c ? 'suau' : 'grup'));
    if (mirada && this.plafo.unitat === 'xifra') for (const x of new Set(e.pendent?.k ?? e.xifra ?? '')) { const k = codis.find(q => q.k === x); if (k) m.push(...this.anell(k.r, 'codi')); }
    else if (mirada && e.pendent?.k) { const k = codis.find(q => q.k === e.pendent!.k); if (k && k.g !== e.pendent.g) m.push(...this.anell(k.r, 'codi', k.rodo)); }
    if (c) m.push(...this.anell(c.r, 'casella'));
    this.marques.replaceChildren(...m);
  }

  atura(): void { this.gest.cancella(); }
}
