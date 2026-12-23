/* Regles per triar veu i cua de les veus del sistema, d'UTAC Keryx 0.7.4 (KeryxCore). GPL-3.0-or-later. */
import type { Llengua } from './text-keryx';

export interface VeuPiper { motor: 'piper'; name: string; lang: string; voiceURI: string; localService: true; model: string; locutor?: number }
export type Veu = SpeechSynthesisVoice | VeuPiper;
export const esPiper = (v: Veu | null | undefined): v is VeuPiper => !!v && 'motor' in v;

/** `temps`: la veu no ha respost a temps. `cap`: no n'hi ha cap per a aquesta llengua. */
export type EstatVeu = 'quiet' | 'prepara' | 'parla' | 'fet' | 'error' | 'temps' | 'cap';
/** `espera`: mil·lisegons que es dona a la veu per començar. */
export interface Opcions { velocitat: number; to: number; volum: number; espera?: number }

export const clauVeu = (v: Veu): string => (v.voiceURI || v.name) + '|' + v.lang;
/** El nom curt: «Joana», en lloc de «Microsoft Joana Online (Natural) - Catalan». */
export const nomVeu = (v: Veu): string => /^Microsoft (.+?)(?: Online \(Natural\))?(?: - .*)?$/.exec(v.name)?.[1] ?? v.name;
const etiqueta = (v: Veu): string => String(v.lang || '').replaceAll('_', '-').toLowerCase();
const espanya = (t: string): boolean => t === 'es' || /^es-es($|-)/.test(t);

/** Si la veu és de la mateixa llengua. En castellà, només el d'Espanya. */
export const propia = (v: Veu, ll: Llengua): boolean => (ll === 'es' ? espanya(etiqueta(v)) : etiqueta(v).split('-')[0] === ll);
/** En gallec també s'ofereixen veus castellanes i portugueses, però només si es trien expressament. */
const compatible = (v: Veu, ll: Llengua): boolean => propia(v, ll) || (ll === 'gl' && (espanya(etiqueta(v)) || /^pt($|-pt($|-))/.test(etiqueta(v))));

export function veus(ll: Llengua, llista: readonly Veu[]): Veu[] {
  const vistes = new Set<string>();
  return llista.filter(v => {
    if (!v?.name?.trim() || /\bundefined\b/i.test(v.name) || !/^([a-z]{2,3})([-_][a-z0-9]{2,8})*$/i.test(v.lang ?? '')) return false;
    const k = clauVeu(v);
    if (!compatible(v, ll) || vistes.has(k)) return false;
    vistes.add(k); return true;
  }).sort((a, b) => Number(propia(b, ll)) - Number(propia(a, ll)) || a.name.localeCompare(b.name, 'ca'));
}

/** La veu triada, si es pot fer servir. Sense tria, una del dispositiu i de la mateixa llengua: el missatge no en surt. */
export function triaVeu(ll: Llengua, id: string, enLinia: boolean, llista: readonly Veu[]): Veu | null {
  const c = llista.filter(v => compatible(v, ll));
  if (id) return c.find(v => clauVeu(v) === id && (v.localService || enLinia)) ?? null;
  return c.find(v => v.localService && propia(v, ll)) ?? null;
}

export function trossos(text: string, max = 200): string[] {
  const out: string[] = []; let r = text.trim();
  while (r.length > max) { let t = r.slice(0, max + 1).lastIndexOf(' '); if (t < max / 3) t = max; out.push(r.slice(0, t)); r = r.slice(t).trimStart(); }
  if (r) out.push(r);
  return out;
}

/** Una sola lectura mana cada vegada: el que arriba tard d'una lectura aturada no fa res. */
export class CuaSistema {
  private torn = 0; private rellotge: ReturnType<typeof setTimeout> | undefined; private guarda: ReturnType<typeof setInterval> | undefined;
  constructor(private motor: (Pick<SpeechSynthesis, 'speak' | 'cancel'> & { readonly speaking?: boolean }) | null, private estat: (e: EstatVeu) => void, private Frase: typeof SpeechSynthesisUtterance | null = globalThis.SpeechSynthesisUtterance ?? null) {}
  calla(): void { this.torn++; this.deixa(); this.motor?.cancel(); }
  private deixa(): void { clearTimeout(this.rellotge); clearInterval(this.guarda); }
  /** De tant en tant, una veu en línia no avisa que ha acabat. Si ja no parla, es continua; si s'ha encallat, s'atura. */
  private vigila(text: string, velocitat: number, continua: () => void, atura: () => void): void {
    let callada = 0;
    this.rellotge = setTimeout(atura, 10_000 + text.length * 400 / velocitat);
    this.guarda = setInterval(() => { callada = this.motor?.speaking === false ? callada + 1 : 0; if (callada === 3) continua(); }, 500);
  }
  parla(text: string, v: SpeechSynthesisVoice, o: Opcions): boolean {
    this.calla();
    const torn = this.torn, parts = trossos(text), acaba = (e: EstatVeu): void => { this.calla(); this.estat(e); };
    if (!this.motor || !this.Frase || !parts.length) { this.estat('error'); return false; }
    const seguent = (): void => {
      if (torn !== this.torn) return;
      this.deixa();
      const p = parts.shift();
      if (p === undefined) { this.estat('fet'); return; }
      const u = new this.Frase!(p);
      Object.assign(u, { voice: v, lang: v.lang, rate: o.velocitat, pitch: o.to, volume: o.volum });
      this.estat('prepara');
      this.rellotge = setTimeout(() => { if (torn === this.torn) acaba('temps'); }, o.espera ?? (v.localService ? 8000 : 25_000));
      // Cada tros només pot acabar una vegada: per l'avís del navegador o per la guarda.
      let fet = false; const passa = (): void => { if (!fet) { fet = true; seguent(); } };
      u.onstart = () => { if (torn === this.torn && !fet) { this.deixa(); this.estat('parla'); this.vigila(p, o.velocitat, passa, () => { if (torn === this.torn) acaba('temps'); }); } };
      u.onend = passa;
      u.onerror = () => { if (torn === this.torn && !fet) acaba('error'); };
      this.motor!.speak(u);
    };
    seguent();
    return true;
  }
}
