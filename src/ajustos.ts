import { BOTONS, MIDES, NOMS_BOTONS, type Mida, type NomBoto } from './botons';
import type { Llengua } from './motor/text-keryx';

export interface Ajustos {
  /** Mil·lisegons que cal mantenir premuda una tecla perquè s'escrigui. 0: un toc ja escriu. */
  premuda: number;
  llengua: Llengua; veu: string; velocitat: number;
  diuLletres: boolean; diuParaules: boolean;
  /** Mida dels botons de fora del plafó i quins es veuen. */
  mida: Mida; botons: Record<NomBoto, boolean>;
  darrer: string | null;
}
export const MAX_PREMUDA = 3000;
const PER_DEFECTE = { premuda: 0, velocitat: 1, mida: 'petits' as Mida };

// Prefix propi: les claus «utac.keryx.*» són de l'app Keryx.
const CLAU = 'assist.ajustos', SESSIO = 'assist.sessio';

function llegeix(m: () => Storage, clau: string): Record<string, unknown> {
  try { const v: unknown = JSON.parse(m().getItem(clau) ?? '{}'); return v && typeof v === 'object' ? v as Record<string, unknown> : {}; } catch { return {}; }
}
function desa(m: () => Storage, clau: string, v: unknown): void { try { m().setItem(clau, JSON.stringify(v)); } catch { /* sense emmagatzematge, l'app funciona igual */ } }

const num = (v: unknown, a: number, b: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);

function carrega(): Ajustos {
  const r = llegeix(() => localStorage, CLAU), d = PER_DEFECTE, b = (r.botons && typeof r.botons === 'object' ? r.botons : {}) as Record<string, unknown>;
  return {
    premuda: num(r.premuda, 0, MAX_PREMUDA, d.premuda), velocitat: num(r.velocitat, 0.5, 1.5, d.velocitat),
    llengua: r.llengua === 'es' ? 'es' : 'ca', veu: typeof r.veu === 'string' ? r.veu : '',
    diuLletres: r.diuLletres === true, diuParaules: r.diuParaules === true,
    mida: typeof r.mida === 'string' && Object.hasOwn(MIDES, r.mida) ? r.mida as Mida : d.mida,
    botons: Object.fromEntries(NOMS_BOTONS.map(n => [n, typeof b[n] === 'boolean' ? b[n] : BOTONS[n].visible])) as Record<NomBoto, boolean>,
    darrer: typeof r.darrer === 'string' ? r.darrer : null,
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
