import { describe, expect, it, vi } from 'vitest';
import { ALT, AMPLE, PLAFONS, plafo, type Plafo, type Rect } from '../src/plafons';
import * as S from '../src/motor/sessio';
import { Premuda } from '../src/motor/premuda';
import { lectures, nomLletra, perParlar } from '../src/motor/text-keryx';
import { CuaSistema, nomVeu, triaVeu, trossos, veus, type EstatVeu } from '../src/motor/veu';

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
      o.caselles.forEach((c, j) => { expect(c.r[2] / c.r[3]).toBeCloseTo(seves[j]!.r[2] / seves[j]!.r[3]); expect(c.r[2] / seves[j]!.r[2]).toBeCloseTo(1.5); });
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
    expect(nomLletra('Ç', 'ca')).toBe('ce trencada'); expect(nomLletra('H', 'eu')).toBe('hatxe'); expect(nomLletra('B', 'fr')).toBe('B');
  });
});

describe('veus', () => {
  const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, voiceURI: name, default: false }) as SpeechSynthesisVoice;
  it('no fa servir una veu en línia si no s’ha triat', () => {
    const l = [v('Remota', 'ca-ES', false), v('Montse', 'ca-ES'), v('Mónica', 'es-ES'), v('Paulina', 'es-MX')];
    expect(triaVeu('ca', '', true, l)?.name).toBe('Montse'); expect(veus('es', l).map(x => x.name)).toEqual(['Mónica']);
    expect(triaVeu('ca', '', true, [l[0]!])).toBeNull();
    expect(triaVeu('ca', 'Remota|ca-ES', true, l)?.name).toBe('Remota'); expect(triaVeu('ca', 'Remota|ca-ES', false, l)).toBeNull();
  });
  it('no canvia per una altra la veu que s’ha triat', () => expect(triaVeu('ca', 'Esborrada|ca-ES', true, [v('Montse', 'ca-ES')])).toBeNull());
  it('en gallec ofereix castellà i portuguès, però només si es trien', () => {
    const l = [v('Mónica', 'es-ES'), v('Joana', 'pt-PT'), v('Luciana', 'pt-BR'), v('Carmela', 'gl-ES')];
    expect(veus('gl', l).map(x => x.name)).toEqual(['Carmela', 'Joana', 'Mónica']); expect(triaVeu('gl', '', false, l)?.name).toBe('Carmela');
    expect(triaVeu('gl', '', false, l.slice(0, 2))).toBeNull(); expect(triaVeu('gl', 'Joana|pt-PT', false, l)?.name).toBe('Joana');
  });
  it('la cua del sistema llegeix tots els trossos i ignora el que arriba després d’aturar-la', () => {
    const dites: SpeechSynthesisUtterance[] = [], estats: EstatVeu[] = [];
    class Frase { constructor(public text: string) {} }
    const c = new CuaSistema({ speak: u => { dites.push(u); }, cancel: () => {} }, e => estats.push(e), Frase as unknown as typeof SpeechSynthesisUtterance);
    c.parla('PARAULA '.repeat(40), v('Montse', 'ca-ES'), { velocitat: 1.2, to: 0.9, volum: 0.5 });
    expect(dites[0]).toMatchObject({ rate: 1.2, pitch: 0.9, volume: 0.5, lang: 'ca-ES' });
    const passa = (u: SpeechSynthesisUtterance): void => { u.onstart?.({} as never); u.onend?.({} as never); };
    passa(dites[0]!); passa(dites[1]!); expect(dites).toHaveLength(2); expect(estats).toEqual(['prepara', 'parla', 'prepara', 'parla', 'fet']);
    c.parla('hola', v('Montse', 'ca-ES'), { velocitat: 1, to: 1, volum: 1 }); c.calla(); estats.length = 0; passa(dites[2]!); expect(estats).toEqual([]);
  });
  it('escurça els noms llargs de les veus de Microsoft', () => {
    for (const [llarg, curt] of [['Microsoft Joana Online (Natural) - Catalan', 'Joana'], ['Microsoft Andrew Multilingual Online (Natural) - English (United States)', 'Andrew Multilingual'], ['Microsoft Helena - Spanish (Spain)', 'Helena'], ['Montse', 'Montse'], ['Google español', 'Google español']] as const) expect(nomVeu(v(llarg, 'ca-ES'))).toBe(curt);
  });
  it('si la veu no avisa que ha acabat, no es queda encallada', () => {
    vi.useFakeTimers();
    const dites: SpeechSynthesisUtterance[] = [], estats: EstatVeu[] = [], motor = { speaking: true, speak: (u: SpeechSynthesisUtterance) => { dites.push(u); }, cancel: () => {} };
    class Frase { constructor(public text: string) {} }
    const c = new CuaSistema(motor, e => estats.push(e), Frase as unknown as typeof SpeechSynthesisUtterance), o = { velocitat: 1, to: 1, volum: 1 }, m = v('Joana', 'ca-ES', false);
    c.parla('hola', m, o); dites[0]!.onstart?.({} as never); vi.advanceTimersByTime(5000); expect(estats.at(-1)).toBe('parla');
    motor.speaking = false; vi.advanceTimersByTime(1600); expect(estats.at(-1)).toBe('fet'); dites[0]!.onend?.({} as never); expect(estats.filter(e => e === 'fet')).toHaveLength(1);
    motor.speaking = true; c.parla('hola', m, o); dites[1]!.onstart?.({} as never); vi.advanceTimersByTime(12_000); expect(estats.at(-1)).toBe('temps');
    vi.useRealTimers();
  });
  it('parteix els textos llargs per paraules', () => { const t = trossos('PARAULA '.repeat(60)); expect(t.every(x => x.length <= 200)).toBe(true); expect(t.join(' ')).toBe('PARAULA '.repeat(60).trim()); });
});

describe('llegir mentre s’escriu', () => {
  const tot = { diuLletres: true, diuParaules: true, diuFrases: true }, res = { diuLletres: false, diuParaules: false, diuFrases: false };
  const t = (...a: Parameters<typeof lectures>): string[] => lectures(...a).map(x => x.text);
  it('lletra, paraula i frase', () => {
    expect(t('BON ', 'D', tot, 'ca')).toEqual(['de']); expect(t('BON DIA', ' ', tot, 'ca')).toEqual(['DIA']);
    expect(t('HOLA. BON DIA', '.', { ...tot, diuLletres: false }, 'ca')).toEqual(['BON DIA.']);
    expect(t('BON DIA', ' ', { ...res, diuLletres: true }, 'ca')).toEqual(['espai']); expect(t('BON DIA', '!', res, 'ca')).toEqual([]);
  });
  it('les tecles de paraula sencera i ERROR', () => {
    expect(t('', 'SÍ', tot, 'ca', 'SÍ')).toEqual(['SÍ']); expect(t('A', 'ERROR', { ...res, diuParaules: true }, 'ca', 'ERROR')).toEqual([]);
    expect(t('A', 'ERROR', tot, 'ca', 'ERROR')).toEqual(['error']);
  });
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

describe('context d’àudio', () => {
  it('si no engega mai, el llença i el toc següent en fa un de nou', async () => {
    vi.useFakeTimers();
    const fets: { state: string; tancat: boolean }[] = [], oients: Record<string, () => void> = {};
    vi.stubGlobal('AudioContext', class {
      state = 'suspended'; tancat = false; n = fets.push(this);
      resume(): Promise<void> { return this.n === 1 ? new Promise(() => {}) : Promise.resolve().then(() => { this.state = 'running'; }); }
      close(): Promise<void> { this.tancat = true; return Promise.resolve(); }
    });
    vi.stubGlobal('addEventListener', (t: string, f: () => void) => { oients[t] = f; }); vi.stubGlobal('document', { addEventListener() {} });
    const { audioLlest, desbloquejaAudio } = await import('../src/motor/audio'); desbloquejaAudio();
    const primer = audioLlest(); await vi.advanceTimersByTimeAsync(5000);
    expect((await primer)?.state).toBe('suspended'); expect(fets).toHaveLength(1); expect(fets[0]!.tancat).toBe(true);
    oients['pointerup']!(); expect(fets).toHaveLength(2);
    expect((await audioLlest())?.state).toBe('running'); expect(fets).toHaveLength(2);
    vi.unstubAllGlobals(); vi.useRealTimers();
  });
});
