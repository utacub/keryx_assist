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

/* ── Temps de premuda ─────────────────────────────────────────────────────────────────────── */

const textPremuda = (ms: number): string => (ms ? segons(ms) : 'Sense espera');

function controlPremuda(): HTMLElement {
  const valor = h('output', { class: 'valor' });
  const lliscador = h('input', { type: 'range', min: 0, max: MAX_PREMUDA, step: 100, 'aria-label': 'Temps de premuda' });
  const explica = h('p', { class: 'nota' });
  const pinta = (): void => {
    const ms = ajustos.premuda;
    valor.textContent = textPremuda(ms); lliscador.value = String(ms); lliscador.setAttribute('aria-valuetext', textPremuda(ms));
    lliscador.style.setProperty('--ple', `${ms / MAX_PREMUDA * 100}%`);
    explica.textContent = ms
      ? `Un toc curt només assenyala la tecla. Si la mantens premuda ${segons(ms)}, s’escriu.`
      : 'La tecla s’escriu tan bon punt la toques.';
    prova.dataset.estat = ''; resposta.textContent = ms ? 'Prova-ho: toca la tecla i després mantén-la premuda.' : 'Prova-ho: toca la tecla.';
  };
  const posa = (ms: number): void => { canvia({ premuda: Math.min(MAX_PREMUDA, Math.max(0, Math.round(ms / 100) * 100)) }); pinta(); };
  lliscador.addEventListener('input', () => posa(Number(lliscador.value)));

  const prova = h('button', { type: 'button', class: 'tecla-prova', 'aria-label': 'Tecla de prova A' }, 'A');
  const resposta = h('p', { class: 'resposta', role: 'status' });
  const diu = (estat: string, t: string): void => { prova.dataset.estat = estat; resposta.replaceChildren(t); };
  const gest = new Premuda(() => ajustos.premuda, {
    assenyala: () => diu('assenyalada', 'Assenyalada'),
    comenca: (_, ms) => { prova.style.setProperty('--temps', `${ms}ms`); prova.dataset.estat = 'compta'; },
    atura: () => diu('assenyalada', 'Només assenyalada'),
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
      boto('minus', 'Menys temps', () => posa(ajustos.premuda - 100), { class: 'nomes-icona' }),
      h('div', { class: 'centre' }, valor, lliscador),
      boto('plus', 'Més temps', () => posa(ajustos.premuda + 100), { class: 'nomes-icona' })),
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
    h('div', { class: 'segments', role: 'group', 'aria-label': 'Mida dels botons' }, ...mides),
    h('div', { class: 'tria-botons', role: 'group', 'aria-label': 'Botons que es veuen' }, ...NOMS_BOTONS.map(n => {
      const b = BOTONS[n], i = h('input', { type: 'checkbox', role: 'switch', checked: ajustos.botons[n] });
      i.addEventListener('change', () => canvia({ botons: { ...ajustos.botons, [n]: i.checked } }));
      return h('label', { class: 'interruptor' }, icona(b.icona), h('span', {}, b.nom, b.nota && h('small', {}, b.nota)), i);
    })));
}

/** `on`: l'apartat que s'ha de veure en obrir-los. */
export function dialegAjustos(on?: 'veu'): HTMLDialogElement {
  const veu = seccionsVeu(), app = seccioInstal(), d = dialeg('Ajustos', '',
  seccio('Temps de premuda', h('p', { class: 'nota' }, 'Quant de temps s’ha de mantenir premuda una tecla del plafó perquè s’escrigui. Si fas l’encercament amb el dit sobre la pantalla, evita escriure per accident.'), controlPremuda()),
  seccio('Botons', controlBotons()),
  ...veu.els,
  app.el,
  seccio('Privacitat', h('p', { class: 'nota' }, 'El missatge s’esborra en tancar l’app. En aquest dispositiu només es guarden els ajustos i les veus que descarreguis. El text només en surt si tries una veu en línia: llavors el navegador l’envia al proveïdor de la veu.')));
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
    seccio('Com es fa servir', h('ol', { class: 'passos' }, ...f.passos.map(x => h('li', {}, h('strong', {}, x.titol), h('span', {}, x.text)))), h('p', { class: 'exemple' }, f.exemple)),
    seccio('Altres maneres de fer-lo servir', h('p', {}, f.altres)),
    seccio('A la tauleta',
      h('p', {}, !blocs ? (codis ? 'Toca els dos números que ha indicat la persona i s’escriu la lletra que té aquest codi.' : 'Toca la lletra que ha indicat la persona i s’escriu.')
        : `Toca el bloc que ha indicat la persona i es fa gran. Després toca ${!codis ? 'la lletra i s’escriu' : `${codis[0]!.rodo ? 'el color' : 'el número'} que ha indicat i s’escriu la lletra que hi correspon`}. Si t’has equivocat de bloc, toca el paper en blanc i tornen a sortir tots.`),
      h('p', {}, ajustos.premuda ? `Un toc curt només assenyala. Per escriure, mantén premuda la tecla ${segons(ajustos.premuda)}.` : 'Si vols assenyalar amb el dit sense escriure, posa un temps de premuda als ajustos.'),
      h('ul', { class: 'llegenda' }, ...botons.map(n => h('li', {}, icona(BOTONS[n].icona), BOTONS[n].nom)))));
}

export const dialegInfo = (): HTMLDialogElement => dialeg('Sobre Keryx Assist', 'estret',
  h('p', {}, 'Els plafons alfabètics de la UTAC com a teclat per a l’interlocutor: la persona mira el plafó i tu escrius les lletres que indica.'),
  h('p', {}, 'Cada plafó és el mateix full que es pot imprimir des del web de la UTAC, sense les marques que només serveixen per retallar el paper.'),
  h('p', { class: 'nota' }, `Versió ${__VERSIO__} (prototip). Codi amb llicència GPL-3.0-or-later, a partir d’UTAC Keryx i d’UTAC LECAA Docs. Plafons amb llicència CC BY-NC-SA 4.0, © Unitat de Tècniques Augmentatives de Comunicació (UTAC). Icones de Lucide (ISC). Lletra Atkinson Hyperlegible (OFL).`),
  h('p', { class: 'nota' }, 'Veus per descarregar: Piper, de Rhasspy (Open Home Foundation), amb ONNX Runtime Web 1.18.0 (Microsoft, MIT), piper-wasm 1.0.0 (Diffusion Studio, MIT) i eSpeak NG (GPL-3.0). La llicència de cada veu és a la seva fitxa.'),
  h('p', {}, h('a', { href: 'https://www.utac.cat/descarregues/plafons-alfabetics/', target: '_blank', rel: 'noopener' }, 'Plafons per imprimir a utac.cat')),
  h('p', {}, h('a', { href: 'https://github.com/utacub/keryx_assist', target: '_blank', rel: 'noopener' }, 'Codi font a GitHub')));

/* ── Més lletres ──────────────────────────────────────────────────────────────────────────── */

const ACCENTS: Record<Llengua, string> = { ca: 'ÀÈÉÍÏÒÓÚÜ', es: 'ÁÉÍÓÚÜ', eu: '', gl: 'ÁÉÍÓÚÜ', en: '', fr: 'ÀÂÆÉÈÊËÎÏÔŒÙÛÜŸ' };

export function dialegLletres(p: Plafo, o: { text(): string; variants(): string[]; accentua(l: string): void; escriu(s: string): void }): HTMLDialogElement {
  const hiHa = new Set(p.pagines.flatMap(x => x.caselles.map(c => c.t)));
  const falten = [...'WÇÑ'].filter(l => !hiHa.has(l)), xifres = [...'1234567890'].filter(l => !hiHa.has(l));
  const vista = h('p', { class: 'vista', 'aria-live': 'polite' }), canvis = h('div', { class: 'graella' }), filaCanvis = h('section', {}, h('h3', {}, 'Canvia l’última lletra'), canvis);
  const tecla = (t: string, fes: () => void, nom = t): HTMLElement => h('button', { type: 'button', class: 'lletra', 'aria-label': nom, onclick: () => { fes(); pinta(); } }, t);
  const pinta = (): void => {
    vista.textContent = o.text().slice(-40) || ' ';
    const v = o.variants();
    canvis.replaceChildren(...v.map(l => tecla(l, () => o.accentua(l)))); filaCanvis.hidden = !v.length;
  };
  const grup = (titol: string, l: string[]): HTMLElement | null => (l.length ? h('section', {}, h('h3', {}, titol), h('div', { class: 'graella' }, ...l.map(x => tecla(x, () => o.escriu(x))))) : null);
  const d = dialeg('Més lletres', 'lletres', vista, filaCanvis,
    grup('No són al plafó', [...falten, ...xifres]),
    grup('Amb accent', [...ACCENTS[ajustos.llengua]]),
    grup('Signes', [...(ajustos.llengua === 'ca' ? '’·-.,?!:' : ajustos.llengua === 'es' ? '-.,¿?¡!:' : '’-.,?!:')]));
  pinta();
  return d;
}

/* ── Mostrar en gran ──────────────────────────────────────────────────────────────────────── */

export function mostraGran(text: string): HTMLDialogElement {
  const t = h('p', {}, text), full = h('div', { class: 'gran-text' }, t);
  const d = h('dialog', { class: 'gran-dialeg', 'aria-label': 'Missatge en gran' }, full,
    h('footer', {},
      boto('rotate-cw', 'Gira', () => { d.classList.toggle('girat'); }),
      boto('volume-2', 'Parla', () => { parla(text); }),
      boto('x', 'Tanca', () => d.close())));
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

