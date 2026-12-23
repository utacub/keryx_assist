import { h } from '../dom';
import type { Text } from '../motor/sessio';
import { tr } from '../idioma';

/** Zona on s'escriu. No és un camp de text: així la tauleta no obre mai el seu teclat a sobre del plafó. */
export class Missatge {
  readonly el: HTMLElement;
  private cos = h('div', { class: 'cos' });
  private abans = document.createTextNode('');
  private nou = document.createTextNode('');
  private novetat = h('span', { class: 'nou' }, this.nou);
  private darrer: Text = { text: '', ini: 0, fi: 0 };
  private despres = document.createTextNode('');
  private cursor = h('span', { class: 'cursor', 'aria-hidden': 'true' });
  private buit = h('span', { class: 'buit', 'aria-hidden': 'true' }, tr('Aquí s’anirà escrivint el missatge', 'Aquí se irá escribiendo el mensaje'));

  constructor(private posaCursor: (i: number) => void) {
    this.cos.append(this.abans, this.novetat, this.cursor, this.despres);
    this.el = h('div', { class: 'missatge', role: 'textbox', 'aria-readonly': 'true', 'aria-multiline': 'true', 'aria-label': tr('Missatge', 'Mensaje'), tabindex: 0 }, this.cos, this.buit);
    this.cos.addEventListener('click', ev => this.toca(ev));
    new ResizeObserver(() => this.ajusta()).observe(this.el);
  }

  private toca(ev: MouseEvent): void {
    type Lloc = { offsetNode: Node; offset: number } | null;
    const d = document as Document & { caretPositionFromPoint?: (x: number, y: number) => Lloc };
    const p = d.caretPositionFromPoint?.(ev.clientX, ev.clientY);
    const r = p ? null : document.caretRangeFromPoint?.(ev.clientX, ev.clientY);
    const node = p?.offsetNode ?? r?.startContainer, i = p?.offset ?? r?.startOffset ?? 0;
    if (node === this.abans) this.posaCursor(i);
    else if (node === this.nou) this.posaCursor(this.abans.length + i);
    else if (node === this.despres) this.posaCursor(this.abans.length + this.nou.length + i);
    else this.posaCursor(this.darrer.text.length);
  }

  pinta(t: Text): void {
    // El que s'acaba d'escriure entra amb suavitat; la resta del text no es mou.
    const d = this.darrer, afegit = t.ini > d.ini && t.text === d.text.slice(0, d.ini) + t.text.slice(d.ini, t.ini) + d.text.slice(d.fi), tall = afegit ? d.ini : t.ini;
    if (t.text === d.text && t.ini === d.ini) { this.ajusta(); return; }
    this.darrer = { text: t.text, ini: t.ini, fi: t.fi };
    this.abans.data = t.text.slice(0, tall); this.nou.data = t.text.slice(tall, t.ini); this.despres.data = t.text.slice(t.ini);
    this.novetat.style.animation = 'none';
    this.buit.hidden = t.text !== '';
    // El cursor torna a començar el parpelleig a cada lletra, perquè es vegi on s'escriu.
    this.cursor.style.animation = 'none'; void this.cursor.offsetWidth; this.cursor.style.animation = this.novetat.style.animation = '';
    this.ajusta();
  }

  /** La lletra és tan gran com hi càpiga; quan el text no hi cap, es desplaça fins al cursor. */
  private ajusta(): void {
    const alt = this.cos.clientHeight;
    if (!alt) return;
    this.cos.style.paddingTop = '';
    for (const m of [72, 60, 50, 40, 34, 28, 24, 20]) {
      this.cos.style.fontSize = `${m}px`;
      if (m * 1.15 <= alt && this.cos.scrollHeight <= alt + 1) break;
    }
    // `align-content` no centra el contingut d'un bloc abans de Safari 17.4, Chrome 123 i Firefox 125: allà es baixa a mà.
    const tot = document.createRange(); tot.selectNodeContents(this.cos);
    const r = tot.getBoundingClientRect(), sobra = alt - r.height;
    if (sobra > 4 && r.top - this.cos.getBoundingClientRect().top < sobra / 4) this.cos.style.paddingTop = `${sobra / 2}px`;
    this.cos.scrollTop = Math.max(0, this.cursor.offsetTop + this.cursor.offsetHeight - alt);
  }
}
