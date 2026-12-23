import { h, s } from '../dom';
import { ALT, AMPLE, type Codi, type Pagina, type Plafo, type Rect } from '../plafons';
import { imatge } from '../plafons/imatges';
import { Premuda } from '../motor/premuda';
import { casellaDe, type Estat } from '../motor/sessio';

/** El que s'ha tocat: una casella o un color o número de fora de les lletres (índexs de la pàgina que es veu). */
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
  private trossos = h('div', { class: 'trossos' });
  private imatges = new Map<string, HTMLImageElement>();
  private zones = new Map<HTMLElement, Rect>();
  private pag!: Pagina;
  private gest: Premuda;

  constructor(private plafo: Plafo, private accions: Accions) {
    this.capa.append(this.marques, this.compte);
    this.el = h('div', { class: 'full' }, this.fulls, this.capa, this.tecles);
    for (const full of new Set(plafo.pagines.map(p => p.full))) {
      const i = h('img', { src: imatge(full), alt: '', draggable: 'false' });
      this.imatges.set(full, i); this.fulls.append(i);
    }
    this.fulls.append(this.trossos);
    this.gest = new Premuda(() => accions.temps(), {
      assenyala: n => accions.assenyala(zona(n)),
      toc: n => accions.toc(zona(n)),
      completa: n => { this.compte.replaceChildren(); accions.mante(zona(n)); },
      atura: () => this.compte.replaceChildren(),
      comenca: (n, ms) => this.compta(n, ms),
    });
    this.escolta();
  }

  /** El que s'assenyala en tocar una zona: ella mateixa o, si obre un bloc, tot el bloc. */
  private rect(n: number): Rect {
    if (n >= FORA) return this.pag.codis![n - FORA]!.r;
    const c = this.pag.caselles[n]!, g = this.pag.grups[c.g]!;
    return g.va ? g.r : c.r;
  }

  /** Quina tecla hi ha sota el dit. Les separacions entre caselles compten per a la més propera. */
  private busca(ev: PointerEvent): number | null {
    const b = this.el.getBoundingClientRect(), x = (ev.clientX - b.left) / b.width * AMPLE, y = (ev.clientY - b.top) / b.height * ALT;
    const { codis, caselles, grups } = this.pag;
    if (codis) { const k = codis.findIndex(c => conte(c.r, x, y, 8)); return k < 0 ? null : FORA + k; }    // com en paper: s'indica el codi, no la lletra
    let millor = -1, dist = 6;
    caselles.forEach((c, i) => {
      const dx = Math.max(c.r[0] - x, 0, x - c.r[0] - c.r[2]), dy = Math.max(c.r[1] - y, 0, y - c.r[1] - c.r[3]), d = Math.hypot(dx, dy);
      if (d < dist) { dist = d; millor = i; }
    });
    if (millor >= 0) return millor;
    // Dins del marc d'un bloc que es pot obrir, però fora de les lletres: compta com el bloc.
    const g = grups.findIndex(q => q.va && conte(q.r, x, y));
    return g < 0 ? null : caselles.findIndex(c => c.g === g);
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
    const c = (r: Rect): [number, number] => [r[0] + r[2] / 2, r[1] + r[3] / 2], [x, y] = c(this.zones.get(b)!);
    let millor: HTMLElement | null = null, cost = Infinity;
    for (const t of this.tecles.children as HTMLCollectionOf<HTMLElement>) {
      const [X, Y] = c(this.zones.get(t)!), a = (X - x) * d[0] + (Y - y) * d[1], l = Math.abs((X - x) * d[1]) + Math.abs((Y - y) * d[0]);
      if (a > 3 && a + 3 * l < cost) { cost = a + 3 * l; millor = t; }
    }
    if (millor) { b.tabIndex = -1; millor.tabIndex = 0; millor.focus(); }
  }

  /** El bloc obert: el mateix dibuix del full, retallat i ampliat. Són traços vectorials, nítids a qualsevol mida. */
  private bloc(de: Rect, a: Rect): HTMLElement {
    const k = a[2] / de[2], v = 1.5, w = de[2] + 2 * v, alt = de[3] + 2 * v;                    // v: lloc per al contorn de les caselles
    return h('div', { class: 'bloc', style: `left:${(a[0] - v * k) / AMPLE * 100}%;top:${(a[1] - v * k) / ALT * 100}%;width:${w * k / AMPLE * 100}%;height:${alt * k / ALT * 100}%` },
      h('img', { src: imatge(this.pag.full), alt: '', draggable: 'false', style: `left:${-(de[0] - v) / w * 100}%;top:${-(de[1] - v) / alt * 100}%;width:${AMPLE / w * 100}%;height:${ALT / alt * 100}%` }));
  }
  /** Un paper blanc sobre el full amb un forat a cada color o número: són els impresos i no es mouen gens. */
  private paper(codis: Codi[]): SVGElement {
    const v = 1.2, forat = ({ r: [x, y, w, alt], rodo }: Codi): string => (rodo
      ? `M${x - v} ${y + alt / 2}a${w / 2 + v} ${alt / 2 + v} 0 1 0 ${w + 2 * v} 0a${w / 2 + v} ${alt / 2 + v} 0 1 0 ${-w - 2 * v} 0z`
      : `M${x - v} ${y - v}h${w + 2 * v}v${alt + 2 * v}h${-w - 2 * v}z`);
    const svg = s('svg', { viewBox: `0 0 ${AMPLE} ${ALT}`, class: 'paper' });
    svg.append(s('path', { fill: '#fff', 'fill-rule': 'evenodd', d: `M-1-1H${AMPLE + 1}V${ALT + 1}H-1z${codis.map(forat).join('')}` }));
    return svg;
  }

  private munta(pag: Pagina): void {
    const abans = this.pag, obert = pag.obert; this.pag = pag;
    for (const [k, i] of this.imatges) i.hidden = k !== pag.full;
    this.trossos.replaceChildren(...(obert ? [this.paper(pag.codis ?? []), this.bloc(obert.de, obert.a)] : []));
    // El bloc creix des del seu lloc fins al centre, perquè se'n pugui seguir el moviment.
    if (abans && obert && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const { de, a } = obert, k = de[2] / a[2], x = (de[0] + de[2] / 2 - AMPLE / 2) / a[2] * 100, y = (de[1] + de[3] / 2 - ALT / 2) / a[3] * 100;
      this.trossos.lastElementChild!.animate([{ transform: `translate(${x}%, ${y}%) scale(${k})` }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
    this.zones.clear();
    const tecla = (n: number, r: Rect, nom: string): HTMLElement => {
      const b = h('button', { type: 'button', class: 'tecla', 'data-n': n, 'aria-label': nom, tabindex: n % FORA ? -1 : 0, style: `left:${r[0] / AMPLE * 100}%;top:${r[1] / ALT * 100}%;width:${r[2] / AMPLE * 100}%;height:${r[3] / ALT * 100}%` });
      this.zones.set(b, r); return b;
    };
    this.tecles.replaceChildren(...(pag.codis
      ? pag.codis.map((k, i) => tecla(FORA + i, k.r, /\d/.test(k.k) ? `Número ${k.k}` : `Color ${k.k}`))
      : pag.caselles.map((c, i) => tecla(i, c.r, NOMS[c.t] ?? c.t))));
    this.tecles.setAttribute('aria-label', this.plafo.fitxa.nom);
  }

  private forma(r: Rect, m: number, classe: string, gruix?: number): SVGElement {
    const rodo = this.pag.codis?.some(k => k.rodo && k.r === r);
    const e = s('rect', { x: r[0] - m, y: r[1] - m, width: r[2] + 2 * m, height: r[3] + 2 * m, rx: rodo ? r[2] / 2 + m : 6 + m, class: classe });
    if (gruix) e.setAttribute('stroke-width', String(gruix));
    return e;
  }
  /** Quant se separa l'anell de la zona perquè passi per l'espai que ja hi ha entre caselles. */
  private marge(r: Rect): number {
    let d = 6;
    for (const { r: q } of this.pag.caselles) if (!conte(r, q[0] + q[2] / 2, q[1] + q[3] / 2)) {
      d = Math.min(d, Math.hypot(Math.max(q[0] - r[0] - r[2], 0, r[0] - q[0] - q[2]), Math.max(q[1] - r[1] - r[3], 0, r[1] - q[1] - q[3])));
    }
    return Math.max(2.4, d / 2);
  }

  private compta(i: number, ms: number): void {
    const r = this.rect(i), m = this.marge(r), prog = this.forma(r, m, 'progres');
    prog.setAttribute('pathLength', '1'); prog.style.animationDuration = `${ms}ms`;
    this.compte.replaceChildren(this.forma(r, m, 'halo', 6), this.forma(r, m, 'via'), prog);
  }

  /** Senyal breu a la casella que s'acaba d'escriure. */
  llampega(t: string): void {
    const c = this.pag.caselles.find(x => x.t === t);
    if (!c) return;
    const f = this.forma(c.r, 2.5, 'escrita');
    this.compte.replaceChildren(f);
    f.addEventListener('animationend', () => f.remove());
  }

  /** Els anells van a sobre del full, com qui encercla amb el dit, amb una vora blanca perquè es vegin sobre qualsevol
   *  color. El dibuix del full no es toca. */
  pinta(e: Estat): void {
    const pag = this.plafo.pagines[e.pagina]!;
    if (pag !== this.pag) this.munta(pag);
    const zones: Rect[] = [];
    const xifra = pag.codis?.find(k => e.xifra !== null && k.k === e.xifra);
    if (xifra) zones.push(xifra.r);
    if (e.casella !== null) zones.push(this.rect(e.casella));
    if (e.codi !== null) { zones.push(pag.codis![e.codi]!.r); const c = casellaDe(e, this.plafo, e.codi); if (c) zones.push(c.r); }
    this.marques.replaceChildren(...zones.flatMap(r => { const m = this.marge(r); return [this.forma(r, m, 'halo', 6.6), this.forma(r, m, 'anell', 4)]; }));
  }

  atura(): void { this.gest.cancella(); }
}
