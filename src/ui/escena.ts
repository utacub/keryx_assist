import { h, s } from '../dom';
import { molla, quiet, PAS } from '../moviment';
import { imatge } from '../plafons/imatges';
import { ALT, AMPLE, type Pagina, type Plafo, type Rect } from '../plafons';

/* El dibuix del plafó i el pas d'un full a un altre. Els blocs no apareixen ni desapareixen: el que s'ha tocat surt del
 * seu lloc, va al centre i hi torna, mentre la resta s'esvaeix. Són sempre retalls del full imprès, en traços vectorials.
 * El moviment és només aspecte: les tecles ja responen al full nou des del primer moment. */

const ESVAEIX = 200, MOSTRA = 130;         // ms; MOSTRA: estona que es veu la lletra triada abans de tornar

const lloc = ([x, y, w, alt]: Rect): string => `left:${x / AMPLE * 100}%;top:${y / ALT * 100}%;width:${w / AMPLE * 100}%;height:${alt / ALT * 100}%`;
const creix = ([x, y, w, alt]: Rect, v: number): Rect => [x - v, y - v, w + 2 * v, alt + 2 * v];
const mig = ([x, y, w, alt]: Rect): [number, number] => [x + w / 2, y + alt / 2];

/** Un tros del full que es mou. ini: on és al full de tots els blocs; fi: on queda en obrir el bloc; caixa: el que ocupa, amb el contorn. */
interface Peca { el: HTMLElement; ini: Rect; fi: Rect; caixa: Rect }

/** Retall del full `full` que hi ha a `de`, dibuixat a `fi`. `v`: lloc per al contorn de les caselles, en punts del full. */
function retall(full: string, de: Rect, fi: Rect, ini: Rect, v: number): Peca {
  const [x, y, w, alt] = creix(de, v), caixa = creix(fi, v * fi[2] / de[2]);
  const el = h('div', { class: 'peca', style: lloc(caixa) },
    h('img', { src: imatge(full), alt: '', draggable: 'false', style: `left:${-x / w * 100}%;top:${-y / alt * 100}%;width:${AMPLE / w * 100}%;height:${ALT / alt * 100}%` }));
  return { el, ini, fi, caixa };
}

/** Transformació que porta una peça oberta al lloc que té al full de tots els blocs. */
function enrere({ ini, fi, caixa }: Peca): string {
  const [x, y] = mig(ini), [X, Y] = mig(fi);
  return `translate(${(x - X) / caixa[2] * 100}%, ${(y - Y) / caixa[3] * 100}%) scale(${ini[2] / fi[2]})`;
}

const dins = (r: Rect, q: Rect): boolean => r[0] > q[0] - 3 && r[1] > q[1] - 3 && r[0] + r[2] < q[0] + q[2] + 3 && r[1] + r[3] < q[1] + q[3] + 3;
const forat = ([x, y, w, alt]: Rect, rodo?: boolean): string => (rodo
  ? `M${x} ${y + alt / 2}a${w / 2} ${alt / 2} 0 1 0 ${w} 0a${w / 2} ${alt / 2} 0 1 0 ${-w} 0z`
  : `M${x} ${y}h${w}v${alt}h${-w}z`);
/** Paper blanc a les zones `on`, amb un forat a cada color o número: els codis són els impresos i no es mouen gens. */
function paper(on: Rect[], pag: Pagina): SVGElement {
  const svg = s('svg', { viewBox: `0 0 ${AMPLE} ${ALT}`, class: 'paper' }), tapa = on.map(r => forat(r)).join('');
  const forats = (pag.codis ?? []).filter(k => on.some(r => dins(k.r, r))).map(k => forat(creix(k.r, 1.2), k.rodo)).join('');
  svg.append(s('path', { fill: '#fff', 'fill-rule': 'evenodd', d: tapa + forats }));
  return svg;
}

export class Escena {
  readonly el = h('div', { class: 'dibuix' });
  private capes = h('div', { class: 'capes' });
  private imatges = new Map<string, HTMLImageElement>();
  private pag!: Pagina;
  private ara: { fons: Element; peces: Peca[] } | null = null;
  private marxa: Animation[] = [];

  constructor(private plafo: Plafo) {
    for (const full of new Set(plafo.pagines.map(p => p.full))) {
      const i = h('img', { src: imatge(full), alt: '', draggable: 'false' });
      this.imatges.set(full, i); this.el.append(i);
    }
    this.el.append(this.capes);
  }

  /** Quan el primer full ja es pot dibuixar. */
  async llest(): Promise<void> { await this.imatges.get(this.plafo.pagines[0]!.full)!.decode().catch(() => {}); }

  /** Dibuixa el full `pag`. `lletra`: la que s'acaba d'escriure, que es ressalta mentre el bloc torna al seu lloc. */
  mostra(pag: Pagina, lletra?: string): void {
    const abans = this.pag, tots = this.plafo.pagines[0]!; this.pag = pag;
    const mou = !!abans && !quiet();
    if (pag === tots) { if (abans && mou) this.tanca(abans, lletra); else this.net(tots); return; }
    this.atura(); this.munta(pag);
    const { fons, peces } = this.ara!;
    if (!mou) { this.queda(); return; }
    fons.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ESVAEIX, easing: 'ease-out' });
    this.marxa = peces.map(p => p.el.animate([{ transform: enrere(p) }, { transform: 'none' }], { duration: PAS, easing: molla() }));
    this.quanAcabi(() => this.queda());
  }

  /** Capes d'un full obert: el paper que tapa la resta i les peces, al lloc on queden. */
  private munta(pag: Pagina): void {
    const tots = this.plafo.pagines[0]!, n = this.plafo.pagines.indexOf(pag);
    let peces: Peca[], fons: Element, buits: Rect[];
    if (pag.obert) {
      const { de, a } = pag.obert;
      peces = [retall(pag.full, de, a, de, 1.5)];
      fons = paper([[-1, -1, AMPLE + 2, ALT + 2]], pag); buits = [creix(de, 1.5)];
    } else {
      // E-Tran per passos: el bloc té un full propi. Cada lletra va des del bloc fins al seu lloc en aquest full.
      const g = tots.grups.findIndex(q => q.va === n), seves = tots.caselles.filter(c => c.g === g);
      peces = pag.caselles.flatMap(c => { const o = seves.find(q => q.t === c.t); return o ? [retall(pag.full, c.r, c.r, o.r, 8)] : []; });
      fons = h('div', { class: 'fons' }, h('img', { src: imatge(pag.full), alt: '', draggable: 'false' }), paper(peces.map(p => p.caixa), { ...pag, codis: [] }));
      buits = peces.map(p => creix(p.ini, 1.5));
    }
    this.ara = { fons, peces };
    this.capes.replaceChildren(fons, paper(buits, pag), ...peces.map(p => p.el));
    this.veu(tots.full);
  }

  /** El bloc ja és a lloc. Els E-Tran per passos tenen el full imprès: es veu aquest i prou. */
  private queda(): void { if (!this.pag.obert) this.net(this.pag); }
  private net(pag: Pagina): void { this.atura(); this.capes.replaceChildren(); this.ara = null; this.veu(pag.full); }
  private veu(full: string): void { for (const [k, i] of this.imatges) i.hidden = k !== full; }

  private tanca(abans: Pagina, lletra?: string): void {
    if (abans === this.pag) return;
    // Si encara s'estava obrint, torna des d'on és.
    const formes = this.ara?.peces.map(p => getComputedStyle(p.el).transform), opac = this.ara ? getComputedStyle(this.ara.fons).opacity : '1';
    this.atura();
    if (!this.ara) this.munta(abans);
    const { fons, peces } = this.ara!, espera = lletra ? MOSTRA : 0;
    const c = abans.caselles.find(x => x.t === lletra), p = c && peces.find(q => dins(c.r, q.fi));
    if (c && p) {
      const [x, y, w, alt] = p.caixa, marca = h('div', { class: 'triada', style: `left:${(c.r[0] - x) / w * 100}%;top:${(c.r[1] - y) / alt * 100}%;width:${c.r[2] / w * 100}%;height:${c.r[3] / alt * 100}%` });
      p.el.append(marca);
      marca.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: espera + PAS, fill: 'both' });
    }
    this.marxa = [
      ...peces.map((q, i) => q.el.animate([{ transform: formes?.[i] ?? 'none' }, { transform: enrere(q) }], { duration: PAS, delay: espera, easing: molla(), fill: 'both' })),
      fons.animate([{ opacity: opac }, { opacity: 0 }], { duration: ESVAEIX + 60, delay: espera + 40, easing: 'ease-in-out', fill: 'both' }),
    ];
    this.quanAcabi(() => this.net(this.pag));
  }

  private quanAcabi(f: () => void): void {
    const meva = this.marxa;
    Promise.all(meva.map(a => a.finished)).then(() => { if (this.marxa === meva) f(); }, () => {});
  }
  private atura(): void { const m = this.marxa; this.marxa = []; for (const a of m) a.cancel(); }
}
