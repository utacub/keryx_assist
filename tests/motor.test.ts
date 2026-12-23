import { describe, expect, it } from 'vitest';
import { ALT, AMPLE, PLAFONS, plafo, type Plafo, type Rect } from '../src/plafons';
import * as S from '../src/motor/sessio';
import { Premuda } from '../src/motor/premuda';
import { darreraParaula, nomLletra, perParlar } from '../src/motor/text-keryx';
import { triaVeu, trossos, veus } from '../src/motor/veu';

const P = (id: string): Plafo => plafo(id)!;
const idx = (p: Plafo, pag: number, t: string): number => p.pagines[pag]!.caselles.findIndex(c => c.t === t);
const cod = (p: Plafo, pag: number, k: string): number => p.pagines[pag]!.codis!.findIndex(c => c.k === k);
/** Escriu una casella tocant el que tocaria l'interlocutor en cada plafó. */
function tecleja(e: S.Estat, p: Plafo, t: string): S.Estat {
  const c = p.pagines[0]!.caselles.find(x => x.t === t)!;
  if (p.pagines[0]!.codis) return [...c.k!].reduce((x, k) => S.triaCodi(x, p, cod(p, 0, k)).estat, e);
  const abans = e.text; e = S.tria(e, p, idx(p, 0, t)).estat;
  if (!e.pagina) return e;
  expect(e.text, 'obrir un bloc no escriu').toBe(abans);
  return (p.pagines[e.pagina]!.codis ? S.triaCodi(e, p, cod(p, e.pagina, c.k!)) : S.tria(e, p, idx(p, e.pagina, t))).estat;
}
const esperat = (t: string): string => (t === 'ESPAI' ? ' ' : t === 'ERROR' ? '' : t.length > 1 ? `${t} ` : t);
const xoquen = ([x, y, w, h]: Rect, [X, Y, W, H]: Rect): boolean => Math.min(x + w, X + W) - Math.max(x, X) > 1 && Math.min(y + h, Y + H) - Math.max(y, Y) > 1;

const NOMBRE: Record<string, number> = {
  'plafo-aeiou': 28, 'plafo-aeiou-numeros': 39, 'plafo-blocs': 30, 'plafo-blocs-numeros': 40, 'plafo-blocs-codi-color': 30,
  'plafo-blocs-codi-numeric': 30, 'plafo-codificat-dos-digits': 30, 'etran-codi-color': 36, 'etran-codi-numeric': 36, 'etran-per-passos': 35, 'etran-per-passos-color': 38,
};

describe.each(PLAFONS)('$id', p => {
  it('té totes les caselles, dins del full i sense encavalcar-se', () => {
    expect(p.pagines[0]!.caselles).toHaveLength(NOMBRE[p.id]!);
    for (const pag of p.pagines) {
      const textos = pag.caselles.map(c => c.t);
      expect(new Set(textos).size).toBe(textos.length);
      pag.caselles.forEach((c, i) => {
        const [x, y, w, h] = c.r;
        expect(x >= 0 && y >= 0 && x + w <= AMPLE && y + h <= ALT).toBe(true);
        for (const d of pag.caselles.slice(i + 1)) expect(xoquen(c.r, d.r)).toBe(false);
      });
    }
  });

  it('cada casella escriu el que hi diu i torna al primer full', () => {
    for (const c of p.pagines[0]!.caselles) expect(tecleja(S.inicial(), p, c.t), c.t).toMatchObject({ text: esperat(c.t), pagina: 0, casella: null, codi: null, xifra: null });
  });

  it('ERROR anul·la l’última lletra, on n’hi ha', () => {
    if (idx(p, 0, 'ERROR') < 0) return;
    const e = tecleja(tecleja(tecleja(S.inicial(), p, 'A'), p, 'B'), p, 'ERROR');
    expect(e.text).toBe('A');
    expect(S.desfes(e).text).toBe('AB');
  });

  it('un bloc obert conserva les caselles i les proporcions, i no tapa cap codi', () => {
    const [primer, ...oberts] = p.pagines;
    oberts.filter(o => o.obert).forEach((o, i) => {
      const seves = primer!.caselles.filter(c => c.g === i);
      expect(primer!.grups[i]!.va).toBe(i + 1);
      expect(o.caselles.map(c => c.t)).toEqual(seves.map(c => c.t));
      o.caselles.forEach((c, j) => { expect(c.r[2] / c.r[3]).toBeCloseTo(seves[j]!.r[2] / seves[j]!.r[3]); expect(c.r[2]).toBeGreaterThan(seves[j]!.r[2] * 1.6); });
      const a = o.obert!.a;
      expect(a[0] + a[2] / 2).toBeCloseTo(AMPLE / 2); expect(a[1] + a[3] / 2).toBeCloseTo(ALT / 2);
      for (const k of o.codis ?? []) expect(xoquen(a, k.r)).toBe(false);
      if (o.codis) { expect(o.codis).toHaveLength(6); expect(new Set(o.caselles.map(c => c.k)).size).toBe(o.caselles.length); }
    });
  });
});

describe('blocs i codis', () => {
  it('blocs amb color: el bloc de dalt a l’esquerra i taronja fan G', () => {
    const p = P('plafo-blocs-codi-color'), e = S.tria(S.inicial(), p, idx(p, 0, 'C')).estat;
    expect(e).toMatchObject({ pagina: 1, text: '' });
    expect(p.pagines[1]!.codis!.map(k => k.k)).toEqual(['vermell', 'blau', 'groc', 'verd', 'taronja', 'negre']);
    expect(S.casellaDe(e, p, cod(p, 1, 'taronja'))?.t).toBe('G');
    expect(S.triaCodi(e, p, cod(p, 1, 'taronja'))).toMatchObject({ estat: { text: 'G', pagina: 0 }, escrit: { casella: { t: 'G' } } });
  });
  it('dos dígits: 2 i 4 escriuen H; el mateix número dues vegades el desfà', () => {
    const p = P('plafo-codificat-dos-digits'), toca = (e: S.Estat, k: string) => S.triaCodi(e, p, cod(p, 0, k)).estat;
    expect(toca(S.inicial(), '2')).toMatchObject({ text: '', xifra: '2' });
    expect(toca(toca(S.inicial(), '2'), '4')).toMatchObject({ text: 'H', xifra: null });
    expect(toca(toca(S.inicial(), '3'), '3')).toMatchObject({ text: '', xifra: null });
    expect(toca(toca(toca(toca(S.insereix(S.inicial(), 'OH'), '5'), '6'), '1'), '2').text).toBe('OH SÍ A');
  });
  it('E-Tran numèric: L, i els números amb el mateix bloc dues vegades', () => {
    const p = P('etran-codi-numeric'), fa = (t: string, k: string) => { const e = S.tria(S.inicial(), p, idx(p, 0, t)).estat; return S.triaCodi(e, p, cod(p, e.pagina, k)).estat.text; };
    expect(fa('J', '4')).toBe('L'); expect(fa('A', '1')).toBe('1'); expect(fa('9', '6')).toBe('6');
  });
  it('per passos: obre el full imprès del bloc, i se’n pot tornar', () => {
    const p = P('etran-per-passos'), e = S.tria(S.inicial(), p, idx(p, 0, 'G')).estat;
    expect(e.pagina).toBe(2); expect(p.pagines[2]!.full).toBe('etran-per-passos-4'); expect(p.pagines[2]!.caselles.map(c => c.t).join('')).toBe('GHIJKL');
    expect(S.principi(e).pagina).toBe(0);
  });
  it('AEIOU no té blocs: escriu amb un sol toc', () => expect(P('plafo-aeiou').pagines).toHaveLength(1));
});

describe('text', () => {
  const ple = (text: string): S.Estat => S.insereix(S.inicial(), text);
  it('esborra lletra i paraula, i desfà i refà', () => {
    let e = ple('BON DIA');
    expect(S.esborra(e).text).toBe('BON DI');
    e = S.esborra(e, true); expect(e.text).toBe('BON ');
    e = S.esborra(e, true); expect(e.text).toBe('');
    e = S.desfes(S.desfes(e)); expect(e.text).toBe('BON DIA');
    expect(S.refes(e).text).toBe('BON ');
    expect(S.desfes(S.buida(ple('HOLA'))).text).toBe('HOLA');
  });
  it('escriu on hi ha el cursor', () => expect(S.insereix({ ...ple('CSA'), ini: 1, fi: 1 }, 'A')).toMatchObject({ text: 'CASA', ini: 2 }));
  it('accentua l’última lletra', () => {
    expect(S.variants(ple('CAFE'))).toEqual(['È', 'É']);
    expect(S.accentua(ple('CAFE'), 'È').text).toBe('CAFÈ');
    expect(S.variants(ple('B'))).toEqual([]);
  });
  it('per parlar passa les majúscules a minúscules', () => {
    expect(perParlar('BON DIA')).toBe('bon dia'); expect(perParlar('PERE I MARIA')).toBe('pere i maria');
    expect(nomLletra('Ç', 'ca')).toBe('ce trencada'); expect(darreraParaula('HOLA NOI ')).toBe('NOI');
  });
});

describe('veus', () => {
  const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, voiceURI: name, default: false }) as SpeechSynthesisVoice;
  it('no fa servir una veu en línia si no s’ha triat', () => {
    const l = [v('Remota', 'ca-ES', false), v('Montse', 'ca-ES'), v('Mónica', 'es-ES'), v('Paulina', 'es-MX')];
    expect(triaVeu('ca', '', l)?.name).toBe('Montse'); expect(veus('es', l).map(x => x.name)).toEqual(['Mónica']);
    expect(triaVeu('ca', '', [l[0]!])).toBeNull(); expect(triaVeu('ca', 'Remota|ca-ES', l)?.name).toBe('Remota');
  });
  it('parteix els textos llargs per paraules', () => { const t = trossos('PARAULA '.repeat(60)); expect(t.every(x => x.length <= 200)).toBe(true); expect(t.join(' ')).toBe('PARAULA '.repeat(60).trim()); });
});

describe('temps de premuda', () => {
  function banc(ms: number) {
    const fets: string[] = []; let pendent: (() => void) | null = null;
    const pr = new Premuda(() => ms, {
      assenyala: i => fets.push(`assenyala ${i}`), comenca: i => fets.push(`compta ${i}`), atura: () => fets.push('atura'),
      completa: i => fets.push(`escriu ${i}`), toc: i => fets.push(`toc ${i}`),
    }, { posa: f => { pendent = f; return 1; }, treu: () => { pendent = null; } });
    return { pr, fets, passaElTemps: () => { const f = pendent; pendent = null; f?.(); } };
  }
  it('sense temps, un toc és un toc', () => { const b = banc(0); b.pr.baixa(1, 5); b.pr.puja(1); expect(b.fets).toEqual(['assenyala 5', 'toc 5']); });
  it('mantenir escriu una sola vegada, i aixecar el dit després no hi afegeix res', () => {
    const b = banc(800); b.pr.baixa(1, 5); b.passaElTemps(); b.passaElTemps(); b.pr.puja(1);
    expect(b.fets).toEqual(['assenyala 5', 'compta 5', 'escriu 5']);
  });
  it('un toc curt atura el compte', () => { const b = banc(800); b.pr.baixa(1, 5); b.pr.puja(1); b.passaElTemps(); expect(b.fets).toEqual(['assenyala 5', 'compta 5', 'atura', 'toc 5']); });
  it('lliscar assenyala cada tecla i no escriu, encara que el dit s’aturi', () => {
    const b = banc(800); b.pr.baixa(1, 5); b.pr.mou(1, 6); b.passaElTemps(); b.pr.mou(1, 7); b.passaElTemps(); b.pr.puja(1);
    expect(b.fets).toEqual(['assenyala 5', 'compta 5', 'atura', 'assenyala 6', 'assenyala 7']);
  });
  it('un segon dit anul·la el toc', () => { const b = banc(800); b.pr.baixa(1, 5); b.pr.baixa(2, 9); b.passaElTemps(); b.pr.puja(1); b.pr.puja(2); expect(b.fets).toEqual(['assenyala 5', 'compta 5', 'atura']); });
});
