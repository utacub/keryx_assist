import { boto, h, icona, segons } from '../dom';
import { ajustos, canvia, MAX_PREMUDA } from '../ajustos';
import { parla } from '../motor/parla';
import type { Llengua } from '../motor/text-keryx';
import { Premuda } from '../motor/premuda';
import { BOTONS, MIDES, NOMS_BOTONS, type Mida } from '../botons';
import { teTecla, type Plafo } from '../plafons';
import { dialeg, seccio, treu } from './base';
import { seccioInstal } from './instal';
import { seccionsVeu } from './veus';
import { tr } from '../idioma';

/* ── Temps de premuda ─────────────────────────────────────────────────────────────────────── */

const textPremuda = (ms: number): string => (ms ? segons(ms) : tr('Sense espera', 'Sin espera'));

function controlPremuda(): HTMLElement {
  const valor = h('output', { class: 'valor' });
  const lliscador = h('input', { type: 'range', min: 0, max: MAX_PREMUDA, step: 100, 'aria-label': tr('Temps de premuda', 'Tiempo de pulsación') });
  const explica = h('p', { class: 'nota' });
  const pinta = (): void => {
    const ms = ajustos.premuda;
    valor.textContent = textPremuda(ms); lliscador.value = String(ms); lliscador.setAttribute('aria-valuetext', textPremuda(ms));
    lliscador.style.setProperty('--ple', `${ms / MAX_PREMUDA * 100}%`);
    explica.textContent = ms
      ? tr(`Un toc curt només assenyala la tecla. Si la mantens premuda ${segons(ms)}, s’escriu.`, `Un toque corto solo señala la tecla. Si la mantienes pulsada ${segons(ms)}, se escribe.`)
      : tr('La tecla s’escriu tan bon punt la toques.', 'La tecla se escribe en cuanto la tocas.');
    prova.dataset.estat = ''; resposta.textContent = ms ? tr('Prova-ho: toca la tecla i després mantén-la premuda.', 'Pruébalo: toca la tecla y después mantenla pulsada.') : tr('Prova-ho: toca la tecla.', 'Pruébalo: toca la tecla.');
  };
  const posa = (ms: number): void => { canvia({ premuda: Math.min(MAX_PREMUDA, Math.max(0, Math.round(ms / 100) * 100)) }); pinta(); };
  lliscador.addEventListener('input', () => posa(Number(lliscador.value)));

  const prova = h('button', { type: 'button', class: 'tecla-prova', 'aria-label': tr('Tecla de prova A', 'Tecla de prueba A') }, 'A');
  const resposta = h('p', { class: 'resposta', role: 'status' });
  const diu = (estat: string, t: string): void => { prova.dataset.estat = estat; resposta.replaceChildren(t); };
  const gest = new Premuda(() => ajustos.premuda, {
    assenyala: () => diu('assenyalada', tr('Assenyalada', 'Señalada')),
    comenca: (_, ms) => { prova.style.setProperty('--temps', `${ms}ms`); prova.dataset.estat = 'compta'; },
    atura: () => diu('assenyalada', tr('Només assenyalada', 'Solo señalada')),
    completa: () => diu('escrita', 'Escrita'),
    toc: () => { if (!ajustos.premuda) diu('escrita', 'Escrita'); },
  });
  prova.addEventListener('pointerdown', ev => { prova.setPointerCapture(ev.pointerId); gest.baixa(ev.pointerId, 0); });
  prova.addEventListener('pointerup', ev => gest.puja(ev.pointerId));
  prova.addEventListener('pointercancel', () => gest.cancella());
  prova.addEventListener('touchstart', ev => ev.preventDefault(), { passive: false });
  prova.addEventListener('contextmenu', ev => ev.preventDefault());

  const el = h('div', { class: 'premuda' },
    h('div', { class: 'ajust-temps' },
      boto('minus', tr('Menys temps', 'Menos tiempo'), () => posa(ajustos.premuda - 100), { class: 'nomes-icona' }),
      h('div', { class: 'centre' }, valor, lliscador),
      boto('plus', tr('Més temps', 'Más tiempo'), () => posa(ajustos.premuda + 100), { class: 'nomes-icona' })),
    explica,
    h('div', { class: 'prova' }, prova, resposta));
  pinta();
  return el;
}

/* ── Ajustos ──────────────────────────────────────────────────────────────────────────────── */

function controlBotons(): HTMLElement {
  const mides = (Object.keys(MIDES) as Mida[]).map(m => h('button', { type: 'button', 'aria-pressed': String(ajustos.mida === m), onclick: () => {
    canvia({ mida: m });
    mides.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mida === m)));
  }, 'data-mida': m }, MIDES[m]));
  return h('div', {},
    h('div', { class: 'segments', role: 'group', 'aria-label': tr('Mida dels botons', 'Tamaño de los botones') }, ...mides),
    h('div', { class: 'tria-botons', role: 'group', 'aria-label': tr('Botons que es veuen', 'Botones que se ven') }, ...NOMS_BOTONS.map(n => {
      const b = BOTONS[n], i = h('input', { type: 'checkbox', role: 'switch', checked: ajustos.botons[n] });
      i.addEventListener('change', () => canvia({ botons: { ...ajustos.botons, [n]: i.checked } }));
      return h('label', { class: 'interruptor' }, icona(b.icona), h('span', {}, b.nom, b.nota && h('small', {}, b.nota)), i);
    })));
}

/** `on`: l'apartat que s'ha de veure en obrir-los. */
export function dialegAjustos(on?: 'veu'): HTMLDialogElement {
  const veu = seccionsVeu(), app = seccioInstal(), d = dialeg(tr('Ajustos', 'Ajustes'), '',
  seccio(tr('Temps de premuda', 'Tiempo de pulsación'), h('p', { class: 'nota' }, tr('Quant de temps s’ha de mantenir premuda una tecla del plafó perquè s’escrigui. Si fas l’encercament amb el dit sobre la pantalla, evita escriure per accident.', 'Cuánto tiempo hay que mantener pulsada una tecla del tablero para que se escriba. Si haces el barrido con el dedo sobre la pantalla, evita escribir por accidente.')), controlPremuda()),
  seccio(tr('Botons', 'Botones'), controlBotons()),
  ...veu.els,
  app.el,
  seccio(tr('Privacitat', 'Privacidad'), h('p', { class: 'nota' }, tr('El missatge s’esborra en tancar l’app. En aquest dispositiu només es guarden els ajustos i les veus que descarreguis. El text només en surt si tries una veu en línia: llavors el navegador l’envia al proveïdor de la veu.', 'El mensaje se borra al cerrar la app. En este dispositivo solo se guardan los ajustes y las voces que descargues. El texto solo sale de él si eliges una voz en línea: entonces el navegador lo envía al proveedor de la voz.'))));
  d.addEventListener('close', () => { veu.deixa(); app.deixa(); });
  if (on) veu.els[0]!.scrollIntoView({ block: 'start' });
  return d;
}

/* ── Ajuda del plafó ──────────────────────────────────────────────────────────────────────── */

export function dialegAjuda(p: Plafo): HTMLDialogElement {
  const f = p.fitxa, blocs = p.pagines.length > 1, codis = p.pagines.at(-1)!.codis;
  const botons = NOMS_BOTONS.filter(n => ajustos.botons[n] && n !== 'ajuda' && !(n === 'espai' && teTecla(p, 'ESPAI')));
  return dialeg(f.nom, 'ajuda',
    h('p', { class: 'entrada' }, f.resum),
    seccio(tr('Com es fa servir', 'Cómo se usa'), h('ol', { class: 'passos' }, ...f.passos.map(x => h('li', {}, h('strong', {}, x.titol), h('span', {}, x.text)))), h('p', { class: 'exemple' }, f.exemple)),
    seccio(tr('Altres maneres de fer-lo servir', 'Otras maneras de usarlo'), h('p', {}, f.altres)),
    seccio(tr('A la tauleta', 'En la tableta'),
      h('p', {}, !blocs ? (codis ? tr('Toca els dos números que ha indicat la persona i s’escriu la lletra que té aquest codi.', 'Toca los dos números que ha indicado la persona y se escribe la letra que tiene ese código.') : tr('Toca la lletra que ha indicat la persona i s’escriu.', 'Toca la letra que ha indicado la persona y se escribe.'))
        : tr('Toca el bloc que ha indicat la persona i es fa gran. ', 'Toca el bloque que ha indicado la persona y se hace grande. ')
          + (!codis ? tr('Després toca la lletra i s’escriu. ', 'Después toca la letra y se escribe. ')
            : codis[0]!.rodo ? tr('Després toca el color que ha indicat i s’escriu la lletra que hi correspon. ', 'Después toca el color que ha indicado y se escribe la letra que le corresponde. ')
            : tr('Després toca el número que ha indicat i s’escriu la lletra que hi correspon. ', 'Después toca el número que ha indicado y se escribe la letra que le corresponde. '))
          + tr('Si t’has equivocat de bloc, toca el paper en blanc i tornen a sortir tots.', 'Si te has equivocado de bloque, toca el papel en blanco y vuelven a salir todos.')),
      h('p', {}, ajustos.premuda ? tr(`Un toc curt només assenyala. Per escriure, mantén premuda la tecla ${segons(ajustos.premuda)}.`, `Un toque corto solo señala. Para escribir, mantén pulsada la tecla ${segons(ajustos.premuda)}.`) : tr('Si vols assenyalar amb el dit sense escriure, posa un temps de premuda als ajustos.', 'Si quieres señalar con el dedo sin escribir, pon un tiempo de pulsación en los ajustes.')),
      h('ul', { class: 'llegenda' }, ...botons.map(n => h('li', {}, icona(BOTONS[n].icona), BOTONS[n].nom)))));
}

/* ── Més lletres ──────────────────────────────────────────────────────────────────────────── */

const ACCENTS: Record<Llengua, string> = { ca: 'ÀÈÉÍÏÒÓÚÜ', es: 'ÁÉÍÓÚÜ', eu: '', gl: 'ÁÉÍÓÚÜ', en: '', fr: 'ÀÂÆÉÈÊËÎÏÔŒÙÛÜŸ' };

export function dialegLletres(p: Plafo, o: { text(): string; variants(): string[]; accentua(l: string): void; escriu(s: string): void }): HTMLDialogElement {
  const hiHa = new Set(p.pagines.flatMap(x => x.caselles.map(c => c.t)));
  const falten = [...'WÇÑ'].filter(l => !hiHa.has(l)), xifres = [...'1234567890'].filter(l => !hiHa.has(l));
  const vista = h('p', { class: 'vista', 'aria-live': 'polite' }), canvis = h('div', { class: 'graella' }), filaCanvis = h('section', {}, h('h3', {}, tr('Canvia l’última lletra', 'Cambiar la última letra')), canvis);
  const tecla = (t: string, fes: () => void, nom = t): HTMLElement => h('button', { type: 'button', class: 'lletra', 'aria-label': nom, onclick: () => { fes(); pinta(); } }, t);
  const pinta = (): void => {
    vista.textContent = o.text().slice(-40) || ' ';
    const v = o.variants();
    canvis.replaceChildren(...v.map(l => tecla(l, () => o.accentua(l)))); filaCanvis.hidden = !v.length;
  };
  const grup = (titol: string, l: string[]): HTMLElement | null => (l.length ? h('section', {}, h('h3', {}, titol), h('div', { class: 'graella' }, ...l.map(x => tecla(x, () => o.escriu(x))))) : null);
  const d = dialeg(tr('Més lletres', 'Más letras'), 'lletres', vista, filaCanvis,
    grup(tr('No són al plafó', 'No están en el tablero'), [...falten, ...xifres]),
    grup(tr('Amb accent', 'Con acento'), [...ACCENTS[ajustos.llengua]]),
    grup(tr('Signes', 'Signos'), [...(ajustos.llengua === 'ca' ? '’·-.,?!:' : ajustos.llengua === 'es' ? '-.,¿?¡!:' : '’-.,?!:')]));
  pinta();
  return d;
}

/* ── Mostrar en gran ──────────────────────────────────────────────────────────────────────── */

export function mostraGran(text: string): HTMLDialogElement {
  const t = h('p', {}, text), full = h('div', { class: 'gran-text' }, t);
  const d = h('dialog', { class: 'gran-dialeg', 'aria-label': tr('Missatge en gran', 'Mensaje en grande') }, full,
    h('footer', {},
      boto('rotate-cw', tr('Gira', 'Girar'), () => { d.classList.toggle('girat'); }),
      boto('volume-2', tr('Parla', 'Hablar'), () => { parla(text); }),
      boto('x', tr('Tanca', 'Cerrar'), () => d.close())));
  const ajusta = (): void => {
    let a = 20, b = 400;
    while (b - a > 2) { const m = (a + b) / 2; t.style.fontSize = `${m}px`; if (t.scrollHeight <= full.clientHeight && t.scrollWidth <= full.clientWidth) a = m; else b = m; }
    t.style.fontSize = `${a}px`;
  };
  const ro = new ResizeObserver(ajusta);
  d.addEventListener('close', () => { ro.disconnect(); treu(d); });
  document.body.append(d); d.showModal(); ro.observe(full); ajusta();
  return d;
}

