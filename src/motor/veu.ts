/* Veus del sistema, amb la tria i la cua d'UTAC Keryx 0.7.4 (KeryxCore). GPL-3.0-or-later. */
import type { Llengua } from './text-keryx';

export const clauVeu = (v: SpeechSynthesisVoice): string => (v.voiceURI || v.name) + '|' + v.lang;
const etiqueta = (v: SpeechSynthesisVoice): string => String(v.lang || '').replaceAll('_', '-').toLowerCase();

const motor = (): SpeechSynthesis | null => (typeof speechSynthesis === 'undefined' ? null : speechSynthesis);

export function veus(ll: Llengua, llista: readonly SpeechSynthesisVoice[] = motor()?.getVoices() ?? []): SpeechSynthesisVoice[] {
  const vistes = new Set<string>();
  return llista.filter(v => {
    const t = etiqueta(v), k = clauVeu(v);
    const bona = ll === 'es' ? t === 'es' || /^es-es($|-)/.test(t) : t.split('-')[0] === 'ca';
    if (!bona || !v.name?.trim() || vistes.has(k)) return false;
    vistes.add(k); return true;
  });
}

/** Prefereix una veu instal·lada al dispositiu: el missatge no surt de la tauleta. */
export function triaVeu(ll: Llengua, id: string, llista?: readonly SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const c = veus(ll, llista);
  return c.find(v => clauVeu(v) === id) ?? c.find(v => v.localService) ?? null;
}

export function trossos(text: string, max = 200): string[] {
  const out: string[] = []; let r = text.trim();
  while (r.length > max) { let t = r.slice(0, max + 1).lastIndexOf(' '); if (t < max / 3) t = max; out.push(r.slice(0, t)); r = r.slice(t).trimStart(); }
  if (r) out.push(r);
  return out;
}

let generacio = 0;
export function calla(): void { generacio++; motor()?.cancel(); }

export function digues(text: string, veu: SpeechSynthesisVoice | null, velocitat: number, estat: (parla: boolean) => void = () => {}): boolean {
  calla();
  const m = motor(), g = generacio, parts = trossos(text);
  if (!m || !veu || !parts.length) return false;
  const seguent = (): void => {
    if (g !== generacio) return;
    const p = parts.shift();
    if (p === undefined) { estat(false); return; }
    const u = new SpeechSynthesisUtterance(p);
    u.voice = veu; u.lang = veu.lang; u.rate = velocitat;
    u.onend = seguent;
    u.onerror = () => { if (g === generacio) { generacio++; estat(false); } };
    m.speak(u);
  };
  estat(true); seguent();
  return true;
}

export function quanCanviinLesVeus(f: () => void): void { motor()?.addEventListener?.('voiceschanged', f); }
