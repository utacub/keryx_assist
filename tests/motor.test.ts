import { describe, expect, it } from 'vitest';
import { ALT, AMPLE, PLAFONS, caselles, plafo, posicio, type Plafo } from '../src/plafons';
import * as S from '../src/motor/sessio';
import { Premuda } from '../src/motor/premuda';
import { darreraParaula, nomLletra, perParlar } from '../src/motor/text-keryx';
import { triaVeu, trossos, veus } from '../src/motor/veu';

const P = (id: string): Plafo => plafo(id)!;
const idx = (p: Plafo, pag: number, t: string): number => p.pagines[pag]!.caselles.findIndex(c => c.t === t);
/** Escriu una casella amb el teclat directe, obrint la pàgina del bloc si cal. */
function tecleja(e: S.Estat, p: Plafo, t: string): S.Estat {
  e = S.toca(e, p, idx(p, 0, t)).estat;
  return e.pagina ? S.toca(e, p, idx(p, e.pagina, t)).estat : e;
}
const esperat = (t: string): string => (t === 'ESPAI' ? ' ' : t === 'ERROR' || t === 'SÍ' || t === 'NO' ? '' : t);

const NOMBRE: Record<string, number> = {
  'plafo-aeiou': 28, 'plafo-aeiou-numeros': 39, 'plafo-qwerty': 40, 'plafo-blocs': 30, 'plafo-blocs-numeros': 40, 'plafo-blocs-codi-color': 30,
  'plafo-blocs-codi-numeric': 30, 'plafo-codificat-dos-digits': 30, 'etran-codi-color': 36, 'etran-codi-numeric': 36, 'etran-per-passos': 35, 'etran-per-passos-color': 38,
};

describe.each(PLAFONS)('$id', p => {
  it('té totes les caselles, dins del full i sense encavalcar-se', () => {
    expect(p.pagines[0]!.caselles).toHaveLength(NOMBRE[p.id]!);
    for (const pag of p.pagines) {
      const textos = pag.caselles.map(c => c.t);
      expect(new Set(textos).size).toBe(textos.length);
      for (const c of pag.caselles) {
        const [x, y, w, h] = c.r;
        expect(x >= 0 && y >= 0 && x + w <= AMPLE && y + h <= ALT).toBe(true);
        for (const d of pag.caselles) if (d !== c) {
          const [X, Y, W, H] = d.r;
          expect(Math.min(x + w, X + W) - Math.max(x, X) > 1 && Math.min(y + h, Y + H) - Math.max(y, Y) > 1).toBe(false);
        }
      }
    }
  });

  it('cada casella escriu el que hi diu', () => {
    for (const c of p.pagines[0]!.caselles) expect(tecleja(S.inicial('teclat'), p, c.t).text, c.t).toBe(esperat(c.t));
  });

  it('ERROR anul·la l’última lletra, on n’hi ha', () => {
    if (idx(p, 0, 'ERROR') < 0) return;
    const e = tecleja(tecleja(tecleja(S.inicial('teclat'), p, 'A'), p, 'B'), p, 'ERROR');
    expect(e.text).toBe('A');
    expect(S.desfes(e).text).toBe('AB');
  });

  it('en encercament, tocar no escriu mai i «sí» arriba a totes les caselles', () => {
    if (!p.modes.includes('encercament')) return;
    p.pagines[0]!.caselles.forEach((c, i) => {
      let e = S.toca(S.inicial('encercament'), p, i).estat;
      expect(e.text).toBe(''); expect(e.grup).toBe(c.g);
      let r = S.si(e, p);
      if (r.efecte) { expect(caselles(p.pagines[0]!, c.g)).toHaveLength(1); expect(r.estat.text).toBe(esperat(c.t)); return; }
      e = S.toca(r.estat, p, idx(p, r.estat.pagina, c.t)).estat;
      expect(e.text).toBe('');
      r = S.si(e, p);
      expect(r.estat.text).toBe(esperat(c.t));
      expect(r.estat).toMatchObject({ pagina: 0, nivell: 'grup', grup: 0, casella: null });
    });
  });

  it('en mirada guiada, les dues mirades troben cada casella i res s’escriu sense confirmar', () => {
    if (!p.modes.includes('mirada')) return;
    for (const c of p.pagines[0]!.caselles) {
      let e = S.inicial('mirada');
      const pag = p.pagines[0]!;
      if (p.codi === 'xifra') for (const x of c.k!) e = S.codi(e, p, pag.codis!.find(k => k.k === x)!);
      else {
        e = S.toca(e, p, pag.caselles.findIndex(x => x.g === c.g)).estat;
        if (p.codi) e = S.codi(e, p, pag.codis!.find(k => k.k === c.k)!);
        else if (e.pagina) e = S.toca(e, p, idx(p, e.pagina, c.t)).estat;
      }
      expect(e.text).toBe(''); expect(e.pendent?.t, c.t).toBe(c.t);
      expect(S.enrere(e)).toMatchObject({ pendent: null, text: '', pagina: 0 });
      const r = S.si(e, p);
      expect(r.estat.text).toBe(esperat(c.t));
      expect(r.estat.pendent).toBeNull();
    }
  });
});

describe('exemples de les fitxes', () => {
  it('AEIOU: K és a la tercera fila, tercera casella', () => {
    const p = P('plafo-aeiou');
    let e = S.inicial('encercament');
    e = S.seguent(S.seguent(e, p), p); e = S.si(e, p).estat; e = S.seguent(S.seguent(e, p), p);
    expect(S.si(e, p).estat.text).toBe('K');
  });
  it('blocs amb color: bloc de dalt a l’esquerra i taronja fan G', () => {
    const p = P('plafo-blocs-codi-color'), pag = p.pagines[0]!;
    expect(posicio(pag.grups[0]!.r)).toBe('dalt a l’esquerra');
    const e = S.codi(S.toca(S.inicial('mirada'), p, idx(p, 0, 'C')).estat, p, pag.codis!.find(k => k.k === 'taronja')!);
    expect(e.pendent?.t).toBe('G');
  });
  it('dos dígits: 34 és M i una xifra repetida no escriu res', () => {
    const p = P('plafo-codificat-dos-digits'), k = (x: string) => p.pagines[0]!.codis!.find(c => c.k === x)!;
    expect(S.codi(S.codi(S.inicial('mirada'), p, k('3')), p, k('4')).pendent?.t).toBe('M');
    const e = S.codi(S.codi(S.inicial('mirada'), p, k('3')), p, k('3'));
    expect(e.pendent).toBeNull(); expect(e.avis).toContain('33');
  });
  it('E-Tran de color: la segona mirada és el bloc que porta el cercle; J', () => {
    const p = P('etran-codi-color');
    const e = S.toca(S.toca(S.inicial('mirada'), p, idx(p, 0, 'F')).estat, p, idx(p, 0, 'Y')).estat;
    expect(e.pendent?.t).toBe('J');
  });
  it('E-Tran numèric: L, i els números amb el mateix bloc dues vegades', () => {
    const p = P('etran-codi-numeric'), mira = (a: string, b: string) => S.toca(S.toca(S.inicial('mirada'), p, idx(p, 0, a)).estat, p, idx(p, 0, b)).estat.pendent?.t;
    expect(mira('J', 'O')).toBe('L'); expect(mira('A', 'A')).toBe('1'); expect(mira('9', '9')).toBe('6');
  });
  it('per passos: H és al bloc de dalt al centre', () => {
    const p = P('etran-per-passos');
    expect(posicio(p.pagines[0]!.grups[1]!.r)).toBe('dalt al centre');
    const e = S.toca(S.inicial('teclat'), p, idx(p, 0, 'G')).estat;
    expect(e.pagina).toBe(2); expect(p.pagines[2]!.caselles.map(c => c.t).join('')).toBe('GHIJKL');
    expect(S.enrere(e).pagina).toBe(0);
  });
});

describe('text', () => {
  const ple = (text: string): S.Estat => S.insereix(S.inicial('teclat'), text);
  it('esborra lletra i paraula, i desfà i refà', () => {
    let e = ple('BON DIA');
    expect(S.esborra(e).text).toBe('BON DI');
    e = S.esborra(e, true); expect(e.text).toBe('BON ');
    e = S.esborra(e, true); expect(e.text).toBe('');
    e = S.desfes(S.desfes(e)); expect(e.text).toBe('BON DIA');
    expect(S.refes(e).text).toBe('BON ');
    expect(S.desfes(S.nou(ple('HOLA'))).text).toBe('HOLA');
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
