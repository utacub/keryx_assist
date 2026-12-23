import { boto, h, icona } from '../dom';
import { ajustos, canvia, desaSessio, quanCanvii } from '../ajustos';
import { BOTONS, NOMS_BOTONS, type NomBoto } from '../botons';
import { teTecla, type Plafo } from '../plafons';
import * as S from '../motor/sessio';
import { calla, digues, triaVeu } from '../motor/veu';
import { darreraParaula, nomLletra, perParlar } from '../motor/text-keryx';
import { avisa, dialegAjuda, dialegAjustos, dialegLletres, mostraGran, treuAvis } from './dialegs';
import { Full, type Zona } from './full';
import { apareix, vola } from '../moviment';
import { Missatge } from './missatge';

export interface Pantalla { el: HTMLElement; llest(): Promise<void>; tanca(): void }

export function treball(p: Plafo, text: string, surt: (text: string) => void): Pantalla {
  let e = S.inicial({ text, ini: text.length, fi: text.length });
  let parla = false;
  const ambBlocs = p.pagines.length > 1;

  /* ── Accions ── */
  const posa = (n: S.Estat, lletra?: string): void => { e = n; pinta(lletra); };
  const veu = (): SpeechSynthesisVoice | null => triaVeu(ajustos.llengua, ajustos.veu);

  function tria(z: Zona): void {
    const { estat, escrit } = 'codi' in z ? S.triaCodi(e, p, z.codi) : S.tria(e, p, z.casella);
    posa(estat, escrit?.casella.t);
    if (!escrit) return;
    treuAvis();
    anunci.textContent = nomLletra(escrit.casella.t, ajustos.llengua);
    if (escrit.casella.t === 'ESPAI' && ajustos.diuParaules) { const w = darreraParaula(escrit.text); if (w) digues(perParlar(w), veu(), ajustos.velocitat); }
    else if (ajustos.diuLletres) digues(nomLletra(escrit.casella.t, ajustos.llengua), veu(), ajustos.velocitat);
  }

  const full = new Full(p, {
    temps: () => ajustos.premuda,
    assenyala: z => posa('codi' in z ? S.assenyalaCodi(e, z.codi) : S.assenyala(e, z.casella)),
    toc: z => { if (ajustos.premuda === 0) tria(z); },
    mante: tria,
    // Tocar el paper en blanc desfà la tria: torna a tots els blocs o oblida el primer número.
    fora: () => { if (e.pagina || e.xifra !== null || e.casella !== null || e.codi !== null) posa(S.principi(e)); },
  });

  const ambMissatge = (f: () => void) => (): void => { if (e.text.trim()) f(); else avisa('Encara no hi ha cap missatge.'); };
  const diuMissatge = (): void => {
    if (parla) { calla(); parla = false; pinta(); return; }
    if (!digues(perParlar(e.text), veu(), ajustos.velocitat, x => { parla = x; pinta(); })) {
      avisa(`Aquest dispositiu no té cap veu en ${ajustos.llengua === 'es' ? 'castellà' : 'català'}.`, { text: 'Ajustos', fes: () => { dialegAjustos(); } });
    }
  };
  const copia = (): void => { navigator.clipboard.writeText(e.text).then(() => avisa('Missatge copiat.'), () => avisa('No s’ha pogut copiar.')); };
  const esborraTot = (): void => { calla(); posa(S.buida(e)); avisa('Missatge esborrat.', { text: 'Desfés', fes: () => posa(S.desfes(e)) }); };

  /* ── Pantalla completa: només el plafó i una tecla per sortir-ne ── */
  function ple(si: boolean): void {
    if (si === 'ple' in quadre.dataset) return;
    // El navegador també amaga les seves barres, si pot. Si no pot, el plafó ocupa igualment tota la finestra.
    if (si) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    const abans = full.el.getBoundingClientRect();
    if (si) quadre.dataset.ple = ''; else delete quadre.dataset.ple;
    vola(full.el, abans); apareix(quadre.querySelectorAll(si ? '.surt-ple' : '.dalt, .eines'), 120);
  }
  const surtPle = (): void => { if (!document.fullscreenElement) ple(false); };

  /* ── Peces de la pantalla ── */
  const FES: Record<NomBoto, () => void> = {
    parla: ambMissatge(diuMissatge),
    espai: () => posa(S.principi(S.insereix(e, ' '))),
    lletra: () => posa(S.esborra(e)),
    paraula: () => posa(S.esborra(e, true)),
    desfes: () => posa(S.desfes(e)),
    refes: () => posa(S.refes(e)),
    mes: () => { dialegLletres(p, { text: () => e.text, variants: () => S.variants(e), accentua: l => posa(S.accentua(e, l)), escriu: s => posa(S.insereix(e, s)) }); },
    mostra: ambMissatge(() => { mostraGran(e.text.trim()); }),
    copia: ambMissatge(copia),
    tot: esborraTot,
    ple: () => ple(true),
    ajuda: () => { dialegAjuda(p); },
  };
  const eina = (n: Parameters<typeof boto>[0], nom: string, curt: string, f: () => void, classe = ''): HTMLButtonElement => boto(n, curt, f, { class: `eina ${classe}`, title: nom, 'aria-label': nom });
  const B = Object.fromEntries(NOMS_BOTONS.map(n => [n, eina(BOTONS[n].icona, BOTONS[n].nom, BOTONS[n].curt, FES[n], n === 'parla' ? 'principal' : '')])) as Record<NomBoto, HTMLButtonElement>;
  const bBlocs = eina('corner-up-left', 'Torna a tots els blocs', 'Blocs', () => posa(S.principi(e)));

  const anunci = h('div', { class: 'ocult', 'aria-live': 'assertive' });
  const missatge = new Missatge(i => posa({ ...e, ini: i, fi: i }));
  const quadre = h('div', { class: 'quadre' },
    h('header', { class: 'dalt' }, eina('chevron-left', 'Canvia de plafó', 'Plafons', () => surt(e.text)), h('h1', { class: 'ocult' }, p.fitxa.nom), missatge.el, B.parla),
    h('div', { class: 'eines', role: 'toolbar', 'aria-label': 'Eines' },
      h('div', { class: 'grup' }, ambBlocs && bBlocs, B.espai, B.lletra, B.paraula, B.desfes, B.refes, B.mes, B.mostra, B.copia, B.tot),
      h('div', { class: 'grup' }, B.ple, B.ajuda, eina('settings', 'Ajustos', 'Ajustos', () => { dialegAjustos(); }))),
    h('main', { class: 'taula' }, full.el), boto('minimize', '', () => ple(false), { class: 'surt-ple', title: 'Surt de la pantalla completa', 'aria-label': 'Surt de la pantalla completa' }), anunci);
  // Un clic no deixa el focus al botó: si després s'escriu amb un teclat físic, l'espai és un espai i no el torna a prémer.
  quadre.addEventListener('mousedown', ev => { if ((ev.target as Element).closest('.eina')) ev.preventDefault(); });
  const el = h('div', { class: 'treball' }, quadre);

  /* ── Pintar ── */
  function pinta(lletra?: string): void {
    full.pinta(e, lletra); missatge.pinta(e);
    quadre.dataset.mida = ajustos.mida;
    for (const n of NOMS_BOTONS) B[n].hidden = !ajustos.botons[n];
    if (teTecla(p, 'ESPAI')) B.espai.hidden = true;
    bBlocs.disabled = e.pagina === 0;
    B.desfes.disabled = !e.desfer.length; B.refes.disabled = !e.refer.length;
    B.lletra.disabled = B.paraula.disabled = !e.text.slice(0, e.fi); B.tot.disabled = !e.text;
    B.parla.replaceChildren(icona(parla ? 'square' : 'volume-2'), h('span', { class: 'text' }, parla ? 'Atura' : 'Parla'));
    B.parla.setAttribute('aria-label', parla ? 'Atura la veu' : 'Parla'); B.parla.title = parla ? 'Atura la veu' : 'Parla';
    desaSessio({ text: e.text, plafo: p.id });
  }

  /* ── Teclat físic: escriu directament al missatge ── */
  const tecla = (ev: KeyboardEvent): void => {
    if (document.querySelector('dialog[open]') || ev.altKey) return;
    const control = ev.ctrlKey || ev.metaKey, k = ev.key;
    if (k === 'Escape' && 'ple' in quadre.dataset) { ple(false); return; }
    if (control) {
      if (k.toLowerCase() === 'z') { ev.preventDefault(); posa(ev.shiftKey ? S.refes(e) : S.desfes(e)); }
      return;
    }
    if ((ev.target as Element).closest?.('button') && (k === ' ' || k === 'Enter' || k.startsWith('Arrow'))) return;
    const mou = (i: number): void => posa({ ...e, ini: i, fi: i });
    if (k === 'Backspace') posa(S.esborra(e));
    else if (k === 'ArrowLeft') mou(Math.max(0, e.ini - 1));
    else if (k === 'ArrowRight') mou(Math.min(e.text.length, e.fi + 1));
    else if (k === 'Home') mou(0); else if (k === 'End') mou(e.text.length);
    else if ([...k].length === 1) posa(S.insereix(e, k.toLocaleUpperCase('ca')));
    else return;
    ev.preventDefault();
  };
  document.addEventListener('keydown', tecla); document.addEventListener('fullscreenchange', surtPle);
  const deixa = quanCanvii(() => pinta());

  // La pantalla no s'ha d'apagar mentre la persona mira el plafó.
  let desperta: WakeLockSentinel | null = null;
  const manteDesperta = (): void => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(w => { desperta = w; }, () => {}); };
  manteDesperta(); document.addEventListener('visibilitychange', manteDesperta);

  canvia({ darrer: p.id });
  pinta();
  return {
    el,
    llest: () => full.llest(),
    tanca() {
      calla(); treuAvis(); deixa(); full.atura(); document.removeEventListener('keydown', tecla); document.removeEventListener('fullscreenchange', surtPle);
      document.removeEventListener('visibilitychange', manteDesperta); void desperta?.release().catch(() => {});
    },
  };
}
