import type { Mode } from './plafons';
import type { Llengua } from './motor/text-keryx';

export interface Ajustos {
  /** Mil·lisegons que cal mantenir premuda una tecla perquè s'escrigui. 0: un toc ja escriu. */
  premuda: number;
  llengua: Llengua; veu: string; velocitat: number;
  diuLletres: boolean; diuParaules: boolean;
  modes: Record<string, Mode>;
  darrer: string | null;
}
export const MAX_PREMUDA = 3000;
const PER_DEFECTE: Ajustos = { premuda: 0, llengua: 'ca', veu: '', velocitat: 1, diuLletres: false, diuParaules: false, modes: {}, darrer: null };

// Prefix propi: les claus «utac.keryx.*» són de l'app Keryx.
const CLAU = 'assistit.ajustos', SESSIO = 'assistit.sessio';

function llegeix(m: () => Storage, clau: string): Record<string, unknown> {
  try { const v: unknown = JSON.parse(m().getItem(clau) ?? '{}'); return v && typeof v === 'object' ? v as Record<string, unknown> : {}; } catch { return {}; }
}
function desa(m: () => Storage, clau: string, v: unknown): void { try { m().setItem(clau, JSON.stringify(v)); } catch { /* sense emmagatzematge, l'app funciona igual */ } }

const num = (v: unknown, a: number, b: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);

function carrega(): Ajustos {
  const r = llegeix(() => localStorage, CLAU), d = PER_DEFECTE;
  return {
    premuda: num(r.premuda, 0, MAX_PREMUDA, d.premuda), velocitat: num(r.velocitat, 0.5, 1.5, d.velocitat),
    llengua: r.llengua === 'es' ? 'es' : 'ca', veu: typeof r.veu === 'string' ? r.veu : '',
    diuLletres: r.diuLletres === true, diuParaules: r.diuParaules === true,
    modes: r.modes && typeof r.modes === 'object' ? r.modes as Record<string, Mode> : {}, darrer: typeof r.darrer === 'string' ? r.darrer : null,
  };
}

export const ajustos: Ajustos = carrega();
const oients = new Set<() => void>();
export function canvia(c: Partial<Ajustos>): void { Object.assign(ajustos, c); desa(() => localStorage, CLAU, ajustos); oients.forEach(f => f()); }
export function quanCanvii(f: () => void): () => void { oients.add(f); return () => { oients.delete(f); }; }

/** El missatge només es guarda mentre la pestanya és oberta: recarregar no el perd i tancar l'esborra. */
export interface Sessio { text: string; plafo: string | null }
let actual: Sessio | null = null;
export const sessioActual = (): Sessio => actual ?? { text: '', plafo: null };
export function sessio(): Sessio {
  if (actual) return actual;
  const r = llegeix(() => sessionStorage, SESSIO);
  return { text: typeof r.text === 'string' ? r.text : '', plafo: typeof r.plafo === 'string' ? r.plafo : null };
}
export function desaSessio(v: Sessio): void { actual = v; desa(() => sessionStorage, SESSIO, v); }
