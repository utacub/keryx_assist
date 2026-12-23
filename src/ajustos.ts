import { BOTONS, MIDES, NOMS_BOTONS, type Mida, type NomBoto } from './botons';
import { posaIdioma, type Idioma } from './idioma';
import { CODIS, type Llengua, type QueLlegeix } from './motor/text-keryx';

export interface Ajustos extends QueLlegeix {
  /** Llengua de l'app. La de la veu, `llengua`, pot ser una altra. */
  idioma: Idioma;
  /** Mil·lisegons que cal mantenir premuda una tecla perquè s'escrigui. 0: un toc ja escriu. */
  premuda: number;
  /** La veu triada per a cada llengua. Buida: automàtica. */
  llengua: Llengua; veus: Record<Llengua, string>;
  /** Si es poden fer servir veus que envien el text a un servei. */
  enLinia: boolean;
  velocitat: number; to: number; volum: number;
  /** Mida dels botons de fora del plafó i quins es veuen. */
  mida: Mida; botons: Record<NomBoto, boolean>;
  darrer: string | null;
}
export const MAX_PREMUDA = 3000;
const PER_DEFECTE = { premuda: 0, velocitat: 1, to: 1, volum: 1, mida: 'petits' as Mida };

// Prefix propi: les claus «utac.keryx.*» són de l'app Keryx.
const CLAU = 'assist.ajustos', SESSIO = 'assist.sessio';

function llegeix(m: () => Storage, clau: string): Record<string, unknown> {
  try { const v: unknown = JSON.parse(m().getItem(clau) ?? '{}'); return v && typeof v === 'object' ? v as Record<string, unknown> : {}; } catch { return {}; }
}
function desa(m: () => Storage, clau: string, v: unknown): void { try { m().setItem(clau, JSON.stringify(v)); } catch { /* sense emmagatzematge, l'app funciona igual */ } }

const num = (v: unknown, a: number, b: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);

function carrega(): Ajustos {
  const objecte = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? v as Record<string, unknown> : {});
  const r = llegeix(() => localStorage, CLAU), d = PER_DEFECTE, b = objecte(r.botons), v = objecte(r.veus);
  return {
    idioma: r.idioma === 'es' ? 'es' : 'ca',
    premuda: num(r.premuda, 0, MAX_PREMUDA, d.premuda), velocitat: num(r.velocitat, 0.5, 2, d.velocitat), to: num(r.to, 0.5, 2, d.to), volum: num(r.volum, 0, 1, d.volum),
    llengua: CODIS.find(l => l === r.llengua) ?? 'ca', enLinia: r.enLinia === true,
    veus: Object.fromEntries(CODIS.map(l => [l, typeof v[l] === 'string' ? v[l] : ''])) as Record<Llengua, string>,
    diuLletres: r.diuLletres === true, diuParaules: r.diuParaules === true, diuFrases: r.diuFrases === true,
    mida: typeof r.mida === 'string' && Object.hasOwn(MIDES, r.mida) ? r.mida as Mida : d.mida,
    botons: Object.fromEntries(NOMS_BOTONS.map(n => [n, typeof b[n] === 'boolean' ? b[n] : BOTONS[n].visible])) as Record<NomBoto, boolean>,
    darrer: typeof r.darrer === 'string' ? r.darrer : null,
  };
}

export const ajustos: Ajustos = carrega();
posaIdioma(ajustos.idioma);
const oients = new Set<() => void>();
export function canvia(c: Partial<Ajustos>): void { Object.assign(ajustos, c); posaIdioma(ajustos.idioma); desa(() => localStorage, CLAU, ajustos); oients.forEach(f => f()); }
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
