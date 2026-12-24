import { boto, h, icona } from '../dom';
import { ajustos, canvia, desaSessio, quanCanvii } from '../ajustos';
import { esApple } from '../aparell';
import { BOTONS, NOMS_BOTONS, type NomBoto } from '../botons';
import { teTecla, type Plafo } from '../plafons';
import * as S from '../motor/sessio';
import { calla, escalfaVeu, estatVeu, llegeix, parla, parlaMissatge, quanCanviiLaVeu, suplent } from '../motor/parla';
import { lectures, LLENGUES, nomLletra } from '../motor/text-keryx';
import { avisa, treuAvis } from './base';
import { dialegAjuda, dialegAjustos, dialegLletres, mostraGran } from './dialegs';
import { nomVeu } from '../motor/veu';
import { textError } from './veus';
import { Full, type Zona } from './full';
import { apareix, vola } from '../moviment';
import { Missatge } from './missatge';
import { tr } from '../idioma';

export interface Pantalla { el: HTMLElement; llest(): Promise<void>; tanca(): void }

export function treball(p: Plafo, text: string, surt: (text: string) => void): Pantalla {
  let e = S.inicial({ text, ini: text.length, fi: text.length });
  const ambBlocs = p.pagines.length > 1;

  /* ── Accions ── */
  const posa = (n: S.Estat, lletra?: string): void => { e = n; pinta(lletra); };
  /** Llegeix el que s'afegeix, si als ajustos es demana. `tecla`: la del plafó. */
  const llegeixNou = (abans: string, nou: string, tecla?: string): void => llegeix(lectures(abans, nou, ajustos, ajustos.llengua, tecla));
  const insereix = (t: string): void => { const abans = e.text.slice(0, e.ini); posa(S.insereix(e, t)); llegeixNou(abans, t); };

  function tria(z: Zona): void {
    const abans = e.text.slice(0, e.ini), { estat, escrit } = 'codi' in z ? S.triaCodi(e, p, z.codi) : S.tria(e, p, z.casella);
    posa(estat, escrit?.casella.t);
    if (!escrit) return;
    treuAvis();
    anunci.textContent = nomLletra(escrit.casella.t, ajustos.llengua);
    llegeixNou(abans, escrit.casella.t === 'ESPAI' ? ' ' : escrit.casella.t, escrit.casella.t);
  }

  const full = new Full(p, {
    temps: () => ajustos.premuda,
    assenyala: z => posa('codi' in z ? S.assenyalaCodi(e, z.codi) : S.assenyala(e, z.casella)),
    toc: z => { if (ajustos.premuda === 0) tria(z); },
    mante: tria,
    // Tocar el paper en blanc desfà la tria: torna a tots els blocs o oblida el primer número.
    fora: () => { if (e.pagina || e.xifra !== null || e.casella !== null || e.codi !== null) posa(S.principi(e)); },
  });

  const ambMissatge = (f: () => void) => (): void => { if (e.text.trim()) f(); else avisa(tr('Encara no hi ha cap missatge.', 'Todavía no hay ningún mensaje.')); };
  const diuMissatge = (): void => {
    if (parlaMissatge()) { calla(); return; }
    const r = parla(e.text), ajuda = { text: tr('Ajustos', 'Ajustes'), fes: () => { dialegAjustos('veu'); } };
    if (r === 'cap') avisa(tr(`No hi ha cap veu en ${LLENGUES[ajustos.llengua].nom.toLowerCase()}. En pots descarregar una als ajustos.`, `No hay ninguna voz en ${LLENGUES[ajustos.llengua].nom.toLowerCase()}. Puedes descargar una en los ajustes.`), ajuda);
    else if (r === 'tria') avisa(tr('Tria o activa una veu en línia als ajustos.', 'Elige o activa una voz en línea en los ajustes.'), ajuda);
    else if (r === 'sense-connexio') avisa(tr('Aquesta veu necessita connexió. Tria’n una de descarregada o del dispositiu.', 'Esta voz necesita conexión. Elige una descargada o del dispositivo.'), ajuda);
  };
  const copia = (): void => { navigator.clipboard.writeText(e.text).then(() => avisa(tr('Missatge copiat.', 'Mensaje copiado.')), () => avisa(tr('No s’ha pogut copiar.', 'No se ha podido copiar.'))); };
  const esborraTot = (): void => { calla(); posa(S.buida(e)); avisa(tr('Missatge esborrat.', 'Mensaje borrado.'), { text: tr('Desfés', 'Deshacer'), fes: () => posa(S.desfes(e)) }); };

  /* ── Pantalla completa: només el plafó i una tecla per sortir-ne ── */
  function ple(si: boolean): void {
    if (si === 'ple' in quadre.dataset) return;
    // El navegador també amaga les seves barres, si pot. Si no pot, el plafó ocupa igualment tota la finestra.
    // A l'iPad no se li demana: el Safari hi posa una creu a sobre de la A, i lliscar el dit avall pel plafó, com en un encercament, en fa sortir.
    if (si && !esApple()) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    else if (!si && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    const abans = full.el.getBoundingClientRect();
    if (si) quadre.dataset.ple = ''; else delete quadre.dataset.ple;
    vola(full.el, abans); apareix(quadre.querySelectorAll(si ? '.surt-ple' : '.dalt, .eines'), 120);
  }
  const surtPle = (): void => { if (!document.fullscreenElement) ple(false); };

  /* ── Peces de la pantalla ── */
  const FES: Record<NomBoto, () => void> = {
    parla: ambMissatge(diuMissatge),
    espai: () => { insereix(' '); posa(S.principi(e)); },
    lletra: () => posa(S.esborra(e)),
    paraula: () => posa(S.esborra(e, true)),
    desfes: () => posa(S.desfes(e)),
    refes: () => posa(S.refes(e)),
    mes: () => { dialegLletres(p, { text: () => e.text, variants: () => S.variants(e, ajustos.llengua === 'fr'), accentua: l => { posa(S.accentua(e, l)); llegeixNou('', l); }, escriu: insereix }); },
    mostra: ambMissatge(() => { mostraGran(e.text.trim()); }),
    copia: ambMissatge(copia),
    tot: esborraTot,
    ple: () => ple(true),
    ajuda: () => { dialegAjuda(p); },
  };
  const eina = (n: Parameters<typeof boto>[0], nom: string, curt: string, f: () => void, classe = ''): HTMLButtonElement => boto(n, curt, f, { class: `eina ${classe}`, title: nom, 'aria-label': nom });
  const B = Object.fromEntries(NOMS_BOTONS.map(n => [n, eina(BOTONS[n].icona, BOTONS[n].nom, BOTONS[n].curt, FES[n], n === 'parla' ? 'principal' : '')])) as Record<NomBoto, HTMLButtonElement>;
  const bBlocs = eina('corner-up-left', tr('Torna a tots els blocs', 'Volver a todos los bloques'), tr('Blocs', 'Bloques'), () => posa(S.principi(e)));

  const anunci = h('div', { class: 'ocult', 'aria-live': 'assertive' });
  const missatge = new Missatge(i => posa({ ...e, ini: i, fi: i }));
  const quadre = h('div', { class: 'quadre' },
    h('header', { class: 'dalt' }, eina('chevron-left', tr('Canvia de plafó', 'Cambiar de tablero'), tr('Plafons', 'Tableros'), () => surt(e.text)), h('h1', { class: 'ocult' }, p.fitxa.nom), missatge.el, B.parla),
    h('div', { class: 'eines', role: 'toolbar', 'aria-label': tr('Eines', 'Herramientas') },
      h('div', { class: 'grup' }, ambBlocs && bBlocs, B.espai, B.lletra, B.paraula, B.desfes, B.refes, B.mes, B.mostra, B.copia, B.tot),
      h('div', { class: 'grup' }, B.ple, B.ajuda, eina('settings', tr('Ajustos', 'Ajustes'), tr('Ajustos', 'Ajustes'), () => { dialegAjustos(); }))),
    h('main', { class: 'taula' }, full.el), boto('minimize', '', () => ple(false), { class: 'surt-ple', title: tr('Surt de la pantalla completa', 'Salir de la pantalla completa'), 'aria-label': tr('Surt de la pantalla completa', 'Salir de la pantalla completa') }), anunci);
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
    desaSessio({ text: e.text, plafo: p.id });
  }

  /** El botó de parlar, segons què fa la veu. */
  let deia = '';
  function pintaVeu(): void {
    const parla = parlaMissatge(), estat = estatVeu(), nom = parla ? tr('Atura la veu', 'Detener la voz') : tr('Parla', 'Hablar');
    if (deia !== nom) { B.parla.replaceChildren(icona(parla ? 'square' : 'volume-2'), h('span', { class: 'text' }, parla ? tr('Atura', 'Detener') : tr('Parla', 'Hablar'))); B.parla.title = deia = nom; B.parla.setAttribute('aria-label', nom); }
    B.parla.toggleAttribute('data-prepara', parla && estat === 'prepara');
    if ((estat === 'error' || estat === 'temps') && !avisat && !document.querySelector('dialog[open]')) avisa(textError(), { text: tr('Ajustos', 'Ajustes'), fes: () => { dialegAjustos('veu'); } });
    avisat = estat === 'error' || estat === 'temps';
    // Una sola vegada cada cop que cau la connexió: qui escolta ha de saber per què ha canviat la veu.
    const s = suplent();
    if (!s) dita = false; else if (!dita && (estat === 'prepara' || estat === 'parla')) { dita = true; avisa(tr(`Sense connexió, mentrestant parla ${nomVeu(s)}.`, `Sin conexión, mientras tanto habla ${nomVeu(s)}.`)); }
  }
  let avisat = false, dita = false;

  /* ── Teclat físic: escriu directament al missatge ── */
  const tecla = (ev: KeyboardEvent): void => {
    if (document.querySelector('dialog[open]') || ev.altKey) return;
    const control = ev.ctrlKey || ev.metaKey, k = ev.key;
    if (k === 'Escape') { if ('ple' in quadre.dataset) ple(false); else calla(); return; }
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
    else if ([...k].length === 1) insereix(k.toLocaleUpperCase('ca'));
    else return;
    ev.preventDefault();
  };
  document.addEventListener('keydown', tecla); document.addEventListener('fullscreenchange', surtPle);
  const deixa = quanCanvii(() => pinta()), deixaVeu = quanCanviiLaVeu(pintaVeu);

  // La pantalla no s'ha d'apagar mentre la persona mira el plafó.
  let desperta: WakeLockSentinel | null = null;
  const manteDesperta = (): void => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(w => { desperta = w; }, () => {}); };
  manteDesperta(); document.addEventListener('visibilitychange', manteDesperta);

  canvia({ darrer: p.id });
  const escalfa = setTimeout(escalfaVeu, 900); // quan el plafó ja s'ha obert i no s'hi mou res
  pinta(); pintaVeu();
  return {
    el,
    llest: () => full.llest(),
    tanca() {
      clearTimeout(escalfa); deixaVeu(); calla(); treuAvis(); deixa(); full.atura(); document.removeEventListener('keydown', tecla); document.removeEventListener('fullscreenchange', surtPle);
      document.removeEventListener('visibilitychange', manteDesperta); void desperta?.release().catch(() => {});
    },
  };
}
