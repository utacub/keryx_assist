import { boto, h, icona, type NomIcona } from '../dom';
import { ajustos, canvia, desaSessio, quanCanvii } from '../ajustos';
import { caselles, posicio, type Plafo } from '../plafons';
import * as S from '../motor/sessio';
import { calla, digues, triaVeu } from '../motor/veu';
import { darreraParaula, nomLletra, perParlar } from '../motor/text-keryx';
import { avisa, dialegAjuda, dialegAjustos, dialegLletres, dialegPremuda, mostraGran, NOM_MODE, textPremuda } from './dialegs';
import { Full, type Zona } from './full';
import { Missatge } from './missatge';

const majuscula = (t: string): string => t[0]!.toUpperCase() + t.slice(1);

export interface Pantalla { el: HTMLElement; tanca(): void }

export function treball(p: Plafo, text: string, surt: (text: string) => void): Pantalla {
  const desat = ajustos.modes[p.id];
  let e = S.inicial(desat && p.modes.includes(desat) ? desat : 'teclat', { text, ini: text.length, fi: text.length });
  let parla = false;
  const fila = p.unitat === 'fila';

  /* ── Accions ── */
  const posa = (n: S.Estat): void => { e = n; pinta(); };
  const veu = (): SpeechSynthesisVoice | null => triaVeu(ajustos.llengua, ajustos.veu);

  function aplica(r: S.Resultat): void {
    const abans = p.pagines[e.pagina]!, ef = r.efecte;
    posa(r.estat);
    if (!ef) return;
    if (ef.tipus === 'mostra') { mostraGran(ef.text); return; }
    full.llampega(abans, ef.casella.r);
    anunci.textContent = nomLletra(ef.casella.t, ajustos.llengua);
    if (ef.casella.t === 'ESPAI' && ajustos.diuParaules) { const w = darreraParaula(ef.text); if (w) digues(perParlar(w), veu(), ajustos.velocitat); }
    else if (ajustos.diuLletres) digues(nomLletra(ef.casella.t, ajustos.llengua), veu(), ajustos.velocitat);
  }

  const codiDe = (n: number) => p.pagines[e.pagina]!.codis![n]!;
  const full = new Full(p, {
    temps: () => (e.mode === 'mirada' ? 0 : ajustos.premuda),
    assenyala: (z: Zona) => { if (e.mode !== 'mirada' && 'casella' in z) posa(S.assenyala(e, p, z.casella)); },
    toc: (z: Zona) => {
      if ('codi' in z) posa(S.codi(e, p, codiDe(z.codi)));
      else if (e.mode !== 'teclat' || ajustos.premuda === 0) aplica(S.toca(e, p, z.casella));
    },
    mante: (z: Zona) => { if ('codi' in z) posa(S.codi(e, p, codiDe(z.codi))); else aplica(S.mante(e, p, z.casella)); },
  });

  const parlaMissatge = (): void => {
    if (parla) { calla(); parla = false; pinta(); return; }
    if (!e.text.trim()) { avisa('Encara no hi ha cap missatge.'); return; }
    if (!digues(perParlar(e.text), veu(), ajustos.velocitat, x => { parla = x; pinta(); })) {
      avisa(`Aquest dispositiu no té cap veu en ${ajustos.llengua === 'es' ? 'castellà' : 'català'}.`, { text: 'Ajustos', fes: () => { dialegAjustos(); } });
    }
  };
  const copia = async (): Promise<void> => {
    if (!e.text.trim()) { avisa('Encara no hi ha cap missatge.'); return; }
    try { await navigator.clipboard.writeText(e.text); avisa('Missatge copiat.'); } catch { avisa('No s’ha pogut copiar. Prova-ho amb «Mostra».'); }
  };
  const nou = (): void => { if (!e.text) return; calla(); posa(S.nou(e)); avisa('Missatge esborrat.', { text: 'Desfés', fes: () => posa(S.desfes(e)) }); };

  /* ── Peces de la pantalla ── */
  const anunci = h('div', { class: 'ocult', 'aria-live': 'assertive' });
  const missatge = new Missatge(i => posa({ ...e, ini: i, fi: i }));
  const bParla = boto('volume-2', 'Parla', parlaMissatge, { class: 'principal' });
  const bMostra = boto('eye', 'Mostra', () => { if (e.text.trim()) mostraGran(e.text.trim()); else avisa('Encara no hi ha cap missatge.'); });
  const bCopia = boto('copy', 'Copia', () => { void copia(); });

  const eina = (n: NomIcona, t: string, nom: string, f: () => void, classe = ''): HTMLButtonElement => boto(n, t, f, { class: `eina ${classe}`, title: nom, 'aria-label': nom });
  const bEspai = eina('space', 'Espai', 'Espai', () => posa(S.principi(S.insereix(e, ' '))), 'ample');
  const bLletra = eina('delete', 'Lletra', 'Esborra l’última lletra', () => posa(S.esborra(e)));
  const bParaula = eina('delete', 'Paraula', 'Esborra l’última paraula', () => posa(S.esborra(e, true)), 'paraula');
  const bDesfes = eina('undo-2', 'Desfés', 'Desfés', () => posa(S.desfes(e)));
  const bRefes = eina('redo-2', 'Refés', 'Refés', () => posa(S.refes(e)), 'refes');
  const bMes = eina('case-upper', 'Més lletres', 'Més lletres i signes', () => { dialegLletres(p, { text: () => e.text, variants: () => S.variants(e), accentua: l => posa(S.accentua(e, l)), escriu: s => posa(S.insereix(e, s)) }); });
  const bNou = eina('square-pen', 'Nou', 'Missatge nou', nou);
  const eines = h('div', { class: 'eines', role: 'toolbar', 'aria-label': 'Eines del missatge' }, bEspai, bLletra, bParaula, bDesfes, bRefes, bMes, bNou);

  const pas = h('p', { class: 'pas' }), que = h('div', { class: 'que' }), nota = h('p', { class: 'nota' });
  const bAbans = boto('chevron-left', 'Anterior', () => posa(S.seguent(e, p, -1)), { class: 'nomes-icona' });
  const bSeguent = boto('chevron-right', 'Següent', () => posa(S.seguent(e, p)), { class: 'seguent' });
  const bSi = boto('check', 'Ha dit «sí»', () => aplica(S.si(e, p)), { class: 'principal si' });
  const bEnrere = boto('corner-up-left', '', () => posa(S.enrere(e)), { class: 'enrere' });
  const passos = h('div', { class: 'passa' }, bAbans, bSeguent);
  const guia = h('section', { class: 'guia', 'aria-label': 'Pas a pas' }, pas, que, nota, passos, bSi, bEnrere);

  const bModes = p.modes.map(m => h('button', { type: 'button', 'data-mode': m, onclick: () => { canvia({ modes: { ...ajustos.modes, [p.id]: m } }); full.atura(); posa(S.canviaMode(e, m)); } }, NOM_MODE[m]));
  const bPremuda = boto('timer', '', () => { dialegPremuda(); }, { class: 'xip', title: 'Temps de premuda' });
  const bGran = boto('maximize-2', 'Plafó més gran', () => gran(true), { class: 'nomes-icona mes-gran' });
  const bPetit = boto('minimize-2', 'Mostra totes les eines', () => gran(false), { class: 'nomes-icona torna' });
  const barra = h('header', { class: 'barra' },
    boto('chevron-left', 'Plafons', () => surt(e.text), { class: 'plafons' }),
    h('h1', {}, p.fitxa.nom),
    h('div', { class: 'segments', role: 'group', 'aria-label': 'Mode' }, ...bModes),
    h('div', { class: 'accions' }, bPremuda, boto('circle-question-mark', 'Ajuda d’aquest plafó', () => { dialegAjuda(p); }, { class: 'nomes-icona' }), bGran, boto('settings', 'Ajustos', () => { dialegAjustos(); }, { class: 'nomes-icona' })));
  const banda = h('div', { class: 'banda' }, bPetit, missatge.el, h('div', { class: 'accions-missatge' }, bParla, bMostra, bCopia));
  const quadre = h('div', { class: 'quadre' }, barra, banda, h('main', { class: 'taula' }, full.el), h('aside', { class: 'costat' }, guia, eines), anunci);
  const el = h('div', { class: 'treball' }, quadre);
  const gran = (g: boolean): void => { quadre.classList.toggle('gran', g); (g ? bPetit : bGran).focus({ preventScroll: true }); };

  /* ── Pintar ── */
  const lletra = (t: string): HTMLElement => h('strong', { class: t.length > 1 ? 'paraula' : 'lletra' }, t);
  const nomGrup = (g: number): string => {
    const pag = p.pagines[0]!, cs = caselles(pag, g).map(c => c.t);
    return cs.length === 1 ? cs[0]! : fila ? `Fila ${cs[0]}` : `Bloc de ${posicio(pag.grups[g]!.r)}`.replace('de al', 'del').replace('de a la', 'de la');
  };

  function pintaGuia(): void {
    const pag = p.pagines[e.pagina]!, ms = ajustos.premuda, llibret = p.pagines.length > 1;
    guia.hidden = e.mode === 'teclat' && ms === 0 && !llibret;
    if (guia.hidden) return;
    const c = e.pendent ?? (e.casella === null ? null : pag.caselles[e.casella]!);
    const bloc = e.pagina > 0 ? e.pagina - 1 : e.grup;
    let titol = '', avis = '', cos: Node[] = [];
    const mante = ms ? ` També la pots mantenir premuda ${textPremuda(ms)}.` : '';

    if (e.mode === 'teclat') {
      titol = llibret ? (e.pagina ? '2 · Tria la lletra' : '1 · Tria el bloc') : 'Assenyala o escriu';
      if (c) cos = [lletra(c.t)];
      else if (llibret && e.pagina) cos = [h('span', {}, nomGrup(e.pagina - 1))];
      else cos = [h('span', { class: 'cap-lletra' }, llibret ? 'Cap bloc assenyalat' : 'Cap lletra assenyalada')];
      avis = ms ? `Tocar assenyala. Mantenir premut ${textPremuda(ms)} ${llibret && !e.pagina ? 'obre el bloc' : 'escriu'}.` : llibret && !e.pagina ? 'Toca el bloc que ha indicat la persona.' : 'Toca la lletra i s’escriu.';
    } else if (e.mode === 'encercament') {
      const grup = e.nivell === 'grup';
      titol = grup ? (fila ? '1 · Recorre les files' : '1 · Recorre els blocs') : '2 · Recorre les lletres';
      if (grup && bloc !== null) cos = [h('span', { class: 'mostra' }, ...caselles(pag, bloc).map(x => h('b', { class: x.t.length > 1 ? 'mot' : '' }, x.t)))];
      else if (c) cos = [lletra(c.t)];
      avis = (grup ? `Assenyala ${fila ? 'cada fila' : 'cada bloc'} i espera el «sí».` : 'Digues cada lletra i espera el «sí».') + (ms ? mante.replace('la pots', grup && !fila ? 'el pots' : 'la pots').replace('premuda', grup && !fila ? 'premut' : 'premuda') : '');
    } else {
      const xifres = p.unitat === 'xifra', triat = xifres ? e.xifra !== null : bloc !== null;
      titol = e.pendent ? 'Confirma la lletra' : triat ? (p.codi ? '2a mirada' : '2 · Tria la lletra') : '1a mirada';
      const mirades: Node[] = [];
      if (xifres) {
        const k = e.pendent?.k ?? e.xifra ?? '';
        mirades.push(h('span', { class: 'xifres' }, h('b', { class: k[0] ? '' : 'buida' }, k[0] ?? ''), h('b', { class: k[1] ? '' : 'buida' }, k[1] ?? '')));
      } else {
        if (bloc !== null) mirades.push(h('span', {}, nomGrup(bloc)));
        if (e.pendent?.k) mirades.push(h('span', { class: 'segona' }, p.codi === 'color' ? h('i', { class: `color ${e.pendent.k}` }) : null, p.codi === 'color' ? majuscula(e.pendent.k) : `Número ${e.pendent.k}`));
      }
      cos = [...(e.pendent ? [lletra(e.pendent.t)] : []), h('div', { class: 'mirades' }, ...(mirades.length ? mirades : [h('span', { class: 'cap-lletra' }, 'Cap mirada indicada')]))];
      const etran = pag.codis?.some(k => k.g !== undefined);
      avis = e.avis ?? (e.pendent ? 'Digues-la en veu alta i espera el «sí».'
        : xifres ? (triat ? 'Toca el segon número que ha mirat.' : 'Toca el primer número que ha mirat.')
        : !triat ? 'Toca el bloc que ha mirat la persona.'
        : !p.codi ? 'Toca la lletra que ha mirat.' : etran ? 'Toca el segon bloc que ha mirat.' : `Toca ${p.codi === 'color' ? 'el cercle de color' : 'el número'} que ha mirat.`);
    }
    pas.textContent = titol; que.replaceChildren(...cos); nota.textContent = avis; nota.classList.toggle('alerta', e.avis !== null);
    passos.hidden = e.mode !== 'encercament';
    bSi.hidden = e.mode === 'teclat'; bSi.disabled = e.mode === 'mirada' ? !e.pendent : false;
    bEnrere.hidden = e.mode === 'teclat' && !llibret; bEnrere.disabled = !S.potEnrere(e);
    bEnrere.querySelector('.text')!.textContent = e.mode === 'mirada' ? 'Torna a començar' : fila ? 'Torna a les files' : 'Torna als blocs';
  }

  function pinta(): void {
    full.pinta(e); missatge.pinta(e); pintaGuia();
    quadre.classList.toggle('amb-guia', !guia.hidden);
    for (const b of bModes) b.setAttribute('aria-pressed', String(b.dataset.mode === e.mode));
    bPremuda.querySelector('.text')!.textContent = ajustos.premuda ? `Premuda ${textPremuda(ajustos.premuda)}` : 'Toc simple';
    bPremuda.setAttribute('aria-label', `Temps de premuda: ${textPremuda(ajustos.premuda).toLowerCase()}`);
    bPremuda.classList.toggle('actiu', ajustos.premuda > 0);
    bPremuda.hidden = e.mode === 'mirada';
    bDesfes.disabled = !e.desfer.length; bRefes.disabled = !e.refer.length;
    bLletra.disabled = bParaula.disabled = !e.text.slice(0, e.fi); bNou.disabled = !e.text;
    bParla.replaceChildren(icona(parla ? 'square' : 'volume-2'), h('span', { class: 'text' }, parla ? 'Atura' : 'Parla'));
    desaSessio({ text: e.text, plafo: p.id });
  }

  /* ── Teclat físic: escriu directament al missatge ── */
  const tecla = (ev: KeyboardEvent): void => {
    if (document.querySelector('dialog[open]') || ev.altKey) return;
    const control = ev.ctrlKey || ev.metaKey, k = ev.key;
    if (control) {
      if (k.toLowerCase() === 'z') { ev.preventDefault(); posa(ev.shiftKey ? S.refes(e) : S.desfes(e)); }
      return;
    }
    const aControl = (ev.target as Element).closest?.('button') !== null && (ev.target as Element).closest?.('button') !== undefined;
    if (aControl && (k === ' ' || k === 'Enter' || k.startsWith('Arrow'))) return;
    const mou = (i: number): void => posa({ ...e, ini: i, fi: i });
    if (k === 'Backspace') posa(S.esborra(e));
    else if (k === 'ArrowLeft') mou(Math.max(0, e.ini - 1));
    else if (k === 'ArrowRight') mou(Math.min(e.text.length, e.fi + 1));
    else if (k === 'Home') mou(0); else if (k === 'End') mou(e.text.length);
    else if ([...k].length === 1) posa(S.insereix(e, k.toLocaleUpperCase('ca')));
    else return;
    ev.preventDefault();
  };
  document.addEventListener('keydown', tecla);
  const deixa = quanCanvii(() => pinta());

  // La pantalla no s'ha d'apagar mentre la persona mira el plafó.
  let desperta: WakeLockSentinel | null = null;
  const manteDesperta = (): void => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(w => { desperta = w; }, () => {}); };
  manteDesperta(); document.addEventListener('visibilitychange', manteDesperta);

  canvia({ darrer: p.id });
  pinta();
  return {
    el,
    tanca() {
      calla(); deixa(); full.atura(); document.removeEventListener('keydown', tecla);
      document.removeEventListener('visibilitychange', manteDesperta); void desperta?.release().catch(() => {});
    },
  };
}
