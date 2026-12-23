import { h } from '../dom';
import type { Text } from '../motor/sessio';

/** Zona on s'escriu. No és un camp de text: així la tauleta no obre mai el seu teclat a sobre del plafó. */
export class Missatge {
  readonly el: HTMLElement;
  private cos = h('div', { class: 'cos' });
  private abans = document.createTextNode('');
  private despres = document.createTextNode('');
  private cursor = h('span', { class: 'cursor', 'aria-hidden': 'true' });
  private buit = h('span', { class: 'buit', 'aria-hidden': 'true' }, 'Aquí s’anirà escrivint el missatge');

  constructor(private posaCursor: (i: number) => void) {
    this.cos.append(this.abans, this.cursor, this.despres);
    this.el = h('div', { class: 'missatge', role: 'textbox', 'aria-readonly': 'true', 'aria-multiline': 'true', 'aria-label': 'Missatge', tabindex: 0 }, this.cos, this.buit);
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
    else if (node === this.despres) this.posaCursor(this.abans.length + i);
    else this.posaCursor(this.abans.length + this.despres.length);
  }

  pinta(t: Text): void {
    this.abans.data = t.text.slice(0, t.ini); this.despres.data = t.text.slice(t.ini);
    this.buit.hidden = t.text !== '';
    // El cursor torna a començar el parpelleig a cada lletra, perquè es vegi on s'escriu.
    this.cursor.style.animation = 'none'; void this.cursor.offsetWidth; this.cursor.style.animation = '';
    this.ajusta();
  }

  /** La lletra és tan gran com hi càpiga; quan el text no hi cap, es desplaça fins al cursor. */
  private ajusta(): void {
    const alt = this.cos.clientHeight;
    if (!alt) return;
    for (const m of [72, 60, 50, 40, 34, 28, 24, 20]) {
      this.cos.style.fontSize = `${m}px`;
      if (m * 1.15 <= alt && this.cos.scrollHeight <= alt + 1) break;
    }
    this.cos.scrollTop = Math.max(0, this.cursor.offsetTop + this.cursor.offsetHeight - alt);
  }
}
