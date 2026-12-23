import { boto, h, icona, segons } from '../dom';
import { ajustos, canvia, MAX_PREMUDA } from '../ajustos';
import { clauVeu, digues, quanCanviinLesVeus, triaVeu, veus } from '../motor/veu';
import { Premuda } from '../motor/premuda';
import { perParlar, type Llengua } from '../motor/text-keryx';
import { BOTONS, MIDES, NOMS_BOTONS, type Mida } from '../botons';
import { PAS, quiet } from '../moviment';
import { teTecla, type Plafo } from '../plafons';

/** Treu un element quan ha acabat de marxar (l'animació és a l'estil). */
const treu = (e: Element): void => { setTimeout(() => e.remove(), quiet() ? 0 : PAS); };

export function dialeg(titol: string, classe: string, ...cos: (Node | string | false | null)[]): HTMLDialogElement {
  const d = h('dialog', { class: `dialeg ${classe}`, 'aria-label': titol },
    h('header', {}, h('h2', { tabindex: -1, autofocus: true }, titol), boto('x', 'Tanca', () => d.close(), { class: 'nomes-icona' })),
    h('div', { class: 'interior' }, ...cos));
  d.addEventListener('click', ev => { if (ev.target === d) d.close(); });
  d.addEventListener('close', () => treu(d));
  document.body.append(d); d.showModal();
  return d;
}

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

function interruptor(text: string, nota: string, valor: boolean, posa: (v: boolean) => void): HTMLElement {
  const i = h('input', { type: 'checkbox', role: 'switch', checked: valor });
  i.addEventListener('change', () => posa(i.checked));
  return h('label', { class: 'interruptor' }, h('span', {}, h('strong', {}, text), h('small', {}, nota)), i);
}

function controlVeu(): HTMLElement {
  const NOM: Record<Llengua, string> = { ca: 'Català', es: 'Castellà' };
  const llengua = h('select', { 'aria-label': 'Llengua de la veu' }, ...(['ca', 'es'] as Llengua[]).map(l => h('option', { value: l, selected: ajustos.llengua === l }, NOM[l])));
  const veu = h('select', { 'aria-label': 'Veu' });
  const velocitat = h('select', { 'aria-label': 'Velocitat' }, ...([[0.7, 'Lenta'], [0.85, 'Una mica lenta'], [1, 'Normal'], [1.2, 'Ràpida']] as const).map(([v, t]) => h('option', { value: v, selected: ajustos.velocitat === v }, t)));
  const nota = h('p', { class: 'nota' });
  const omple = (): void => {
    const l = veus(ajustos.llengua), t = triaVeu(ajustos.llengua, ajustos.veu);
    veu.replaceChildren(...l.map(v => h('option', { value: clauVeu(v), selected: v === t }, v.name + (v.localService ? '' : ' (en línia)'))));
    veu.disabled = !l.length;
    if (!l.length) veu.append(h('option', {}, 'Cap veu disponible'));
    nota.textContent = !l.length ? `Aquest dispositiu no té cap veu en ${NOM[ajustos.llengua].toLowerCase()}. En pots instal·lar una als ajustos del sistema, a l’apartat de síntesi de veu.`
      : t && !t.localService ? 'Una veu en línia envia el text del missatge al servei que la proporciona.' : 'La veu és del dispositiu: el missatge no surt de la tauleta.';
  };
  llengua.addEventListener('change', () => { canvia({ llengua: llengua.value as Llengua, veu: '' }); omple(); });
  veu.addEventListener('change', () => { canvia({ veu: veu.value }); omple(); });
  velocitat.addEventListener('change', () => canvia({ velocitat: Number(velocitat.value) }));
  quanCanviinLesVeus(omple); omple();
  const camp = (t: string, c: HTMLElement): HTMLElement => h('label', { class: 'camp' }, h('span', {}, t), c);
  return h('div', {}, h('div', { class: 'camps' }, camp('Llengua', llengua), camp('Veu', veu), camp('Velocitat', velocitat)), nota,
    boto('volume-2', 'Prova la veu', () => { digues(ajustos.llengua === 'es' ? 'Hola, esta es la voz elegida.' : 'Hola, aquesta és la veu triada.', triaVeu(ajustos.llengua, ajustos.veu), ajustos.velocitat); }));
}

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

const seccio = (titol: string, ...c: (Node | string)[]): HTMLElement => h('section', {}, h('h3', {}, titol), ...c);

export const dialegAjustos = (): HTMLDialogElement => dialeg('Ajustos', '',
  seccio('Temps de premuda', h('p', { class: 'nota' }, 'Quant de temps s’ha de mantenir premuda una tecla del plafó perquè s’escrigui. Si fas l’encercament amb el dit sobre la pantalla, evita escriure per accident.'), controlPremuda()),
  seccio('Botons', controlBotons()),
  seccio('Veu', controlVeu(),
    interruptor('Digues cada lletra', 'En escriure-la, en diu el nom en veu alta.', ajustos.diuLletres, v => canvia({ diuLletres: v })),
    interruptor('Digues cada paraula', 'La llegeix quan escrius un espai.', ajustos.diuParaules, v => canvia({ diuParaules: v }))),
  seccio('Privacitat', h('p', { class: 'nota' }, 'El missatge no s’envia enlloc i s’esborra en tancar l’app. En aquest dispositiu només es guarden els ajustos.')));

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
  h('p', { class: 'nota' }, 'Versió 0.3.0 (prototip). Codi amb llicència GPL-3.0-or-later, a partir d’UTAC Keryx. Plafons amb llicència CC BY-NC-SA 4.0, © Unitat de Tècniques Augmentatives de Comunicació (UTAC). Icones de Lucide (ISC). Lletra Atkinson Hyperlegible (OFL).'),
  h('p', {}, h('a', { href: 'https://www.utac.cat/descarregues/plafons-alfabetics/', target: '_blank', rel: 'noopener' }, 'Plafons per imprimir a utac.cat')));

/* ── Més lletres ──────────────────────────────────────────────────────────────────────────── */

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
    grup('Amb accent', [...'ÀÈÉÍÏÒÓÚÜ', ...(ajustos.llengua === 'es' ? ['Á'] : [])]),
    grup('Signes', ['’', '·', '-', '.', ',', '?', '!', ':', ...(ajustos.llengua === 'es' ? ['¿', '¡'] : [])]));
  pinta();
  return d;
}

/* ── Mostrar en gran ──────────────────────────────────────────────────────────────────────── */

export function mostraGran(text: string): HTMLDialogElement {
  const t = h('p', {}, text), full = h('div', { class: 'gran-text' }, t);
  const d = h('dialog', { class: 'gran-dialeg', 'aria-label': 'Missatge en gran' }, full,
    h('footer', {},
      boto('rotate-cw', 'Gira', () => { d.classList.toggle('girat'); }),
      boto('volume-2', 'Parla', () => { digues(perParlar(text), triaVeu(ajustos.llengua, ajustos.veu), ajustos.velocitat); }),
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

/* ── Avís breu ────────────────────────────────────────────────────────────────────────────── */

let rellotge = 0;
export function treuAvis(): void {
  clearTimeout(rellotge);
  const a = document.querySelector('.avis:not(.surt)');
  if (a) { a.classList.add('surt'); treu(a); }
}
export function avisa(text: string, accio?: { text: string; fes: () => void }): void {
  treuAvis();
  const el = h('div', { class: 'avis', role: 'status' }, icona('info'), h('span', {}, text), accio && h('button', { type: 'button', onclick: () => { treuAvis(); accio.fes(); } }, accio.text));
  document.body.append(el);
  rellotge = window.setTimeout(treuAvis, 6000);
}
