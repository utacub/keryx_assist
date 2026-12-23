import { h, s } from '../dom';
import { ALT, AMPLE, type Pagina, type Plafo, type Rect } from '../plafons';
import { quiet } from '../moviment';
import { Premuda } from '../motor/premuda';
import { casellaDe, type Estat } from '../motor/sessio';
import { Escena } from './escena';
import { tr } from '../idioma';

/** El que s'ha tocat: una casella o un color o número de fora de les lletres (índexs de la pàgina que es veu). */
export type Zona = { casella: number } | { codi: number };
export interface Accions {
  temps(): number;
  assenyala(z: Zona): void;
  toc(z: Zona): void;
  mante(z: Zona): void;
  /** Toc al paper en blanc, fora de les tecles. */
  fora(): void;
}

const FORA = 1000;                       // els codis es numeren a partir d'aquí dins del gest
const zona = (n: number): Zona => (n >= FORA ? { codi: n - FORA } : { casella: n });

const conte = (r: Rect, x: number, y: number, m = 0): boolean => x >= r[0] - m && x <= r[0] + r[2] + m && y >= r[1] - m && y <= r[1] + r[3] + m;
const nomCasella = (t: string): string => (t === 'ESPAI' ? tr('Espai', 'Espacio') : t === 'ERROR' ? tr('Error, esborra l’última lletra', 'Error, borra la última letra') : t);
const COLORS: Record<string, string> = { vermell: 'rojo', blau: 'azul', verd: 'verde', groc: 'amarillo', taronja: 'naranja', negre: 'negro' };

/** El plafó: el full imprès tal com és, amb les zones que es toquen a sobre, invisibles. */
export class Full {
  readonly el: HTMLElement;
  private escena: Escena;
  private capa = s('svg', { viewBox: `0 0 ${AMPLE} ${ALT}`, class: 'capa', 'aria-hidden': 'true' });
  private marques = s('g', { class: 'marques' });
  private compte = s('g');
  private tecles = h('div', { class: 'tecles', role: 'group' });
  private zones = new Map<HTMLElement, Rect>();
  private pag!: Pagina;
  private pintades = '';
  private blanc = false;
  private gest: Premuda;

  constructor(private plafo: Plafo, private accions: Accions) {
    this.capa.append(this.marques, this.compte);
    this.escena = new Escena(plafo);
    this.el = h('div', { class: 'full' }, this.escena.el, this.capa, this.tecles);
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
      const n = this.busca(ev); this.blanc = n === null;
      this.gest.baixa(ev.pointerId, n);
    });
    el.addEventListener('pointermove', ev => this.gest.mou(ev.pointerId, this.busca(ev)));
    el.addEventListener('pointerup', ev => { this.gest.puja(ev.pointerId); if (this.blanc && this.busca(ev) === null) this.accions.fora(); this.blanc = false; });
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

  private munta(pag: Pagina, lletra?: string): void {
    this.pag = pag; this.el.dataset.pagina = String(this.plafo.pagines.indexOf(pag));
    this.escena.mostra(pag, lletra);
    this.zones.clear();
    const tecla = (n: number, r: Rect, nom: string): HTMLElement => {
      const b = h('button', { type: 'button', class: 'tecla', 'data-n': n, 'aria-label': nom, tabindex: n % FORA ? -1 : 0, style: `left:${r[0] / AMPLE * 100}%;top:${r[1] / ALT * 100}%;width:${r[2] / AMPLE * 100}%;height:${r[3] / ALT * 100}%` });
      this.zones.set(b, r); return b;
    };
    this.tecles.replaceChildren(...(pag.codis
      ? pag.codis.map((k, i) => tecla(FORA + i, k.r, /\d/.test(k.k) ? `Número ${k.k}` : `Color ${tr(k.k, COLORS[k.k] ?? k.k)}`))
      : pag.caselles.map((c, i) => tecla(i, c.r, nomCasella(c.t)))));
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
  private llampega(t: string): void {
    const c = this.pag.caselles.find(x => x.t === t);
    if (!c) return;
    const f = this.forma(c.r, 0, 'escrita');
    this.compte.replaceChildren(f);
    f.addEventListener('animationend', () => f.remove());
  }

  /** Els anells van a sobre del full, com qui encercla amb el dit, amb una vora blanca perquè es vegin sobre qualsevol
   *  color. El dibuix del full no es toca. */
  pinta(e: Estat, lletra?: string): void {
    const pag = this.plafo.pagines[e.pagina]!, canvia = pag !== this.pag;
    if (canvia) this.munta(pag, lletra);
    const zones: Rect[] = [];
    const xifra = pag.codis?.find(k => e.xifra !== null && k.k === e.xifra);
    if (xifra) zones.push(xifra.r);
    if (e.casella !== null) zones.push(this.rect(e.casella));
    if (e.codi !== null) { zones.push(pag.codis![e.codi]!.r); const c = casellaDe(e, this.plafo, e.codi); if (c) zones.push(c.r); }
    this.anells(zones, canvia);
    if (lletra && (!canvia || quiet())) this.llampega(lletra);
  }

  /** Els anells entren i surten amb suavitat, i els que ja hi eren no es tornen a dibuixar. Si el bloc se'n va, no n'ha de quedar cap. */
  private anells(zones: Rect[], net: boolean): void {
    const clau = zones.join('|');
    if (clau === this.pintades) return;
    this.pintades = clau;
    if (net) this.marques.replaceChildren();
    for (const g of this.marques.querySelectorAll('g:not(.surt)')) { g.setAttribute('class', 'surt'); g.addEventListener('animationend', () => g.remove()); }
    if (!zones.length) return;
    const g = s('g');
    g.append(...zones.flatMap(r => { const m = this.marge(r); return [this.forma(r, m, 'halo', 6.6), this.forma(r, m, 'anell', 4)]; }));
    this.marques.append(g);
  }

  llest(): Promise<void> { return this.escena.llest(); }
  atura(): void { this.gest.cancella(); }
}
