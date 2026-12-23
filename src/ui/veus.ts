/* Ajustos de veu: les mateixes opcions i explicacions d'UTAC Keryx 0.7.4 i UTAC LECAA Docs. GPL-3.0-or-later. */
import { boto, h, icona, type NomIcona } from '../dom';
import { ajustos, canvia } from '../ajustos';
import { calla, estatVeu, parla, parlaMissatge, piper, quanCanviiLaVeu, refrescaVeus, suplent, totes, veuTriada } from '../motor/parla';
import { clauVeu, esPiper, nomVeu, propia, type Veu } from '../motor/veu';
import { MODELS, type Model } from '../motor/piper/cataleg';
import { Bloquejada } from '../motor/piper/piper';
import { CODIS, LLENGUES, type Llengua } from '../motor/text-keryx';
import { dialeg, interruptor, seccio } from './base';

const nom = (ll: Llengua = ajustos.llengua): string => LLENGUES[ll].nom;
const nota = (...t: (Node | string)[]): HTMLElement => h('p', { class: 'nota' }, ...t);
const enllac = (href: string, text: string): HTMLElement => h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text);
const posaVeu = (ll: Llengua, clau: string): void => canvia({ veus: { ...ajustos.veus, [ll]: clau } });
const MB = (n: number): string => `${Math.round(n / 1e6)} MB`;

const notaGallec = (): HTMLElement => nota('En gallec es mostren primer les veus gallegues disponibles. Davefx (castellà) i Tugão (portuguès) són alternatives: no pronuncien el gallec com una veu gallega. Només s’utilitzen si les selecciones.');

type Grup = 'piper' | 'dispositiu' | 'linia';
const grupDe = (v: Veu): Grup => (esPiper(v) ? 'piper' : v.localService ? 'dispositiu' : 'linia');
const GRUPS: Record<Grup, string> = { piper: 'Veus Piper (dins l’app)', dispositiu: 'Veus del dispositiu', linia: 'Veus en línia · necessiten Internet' };

export const textError = (): string => (veuTriada()?.localService === false && !suplent() ? 'No s’ha pogut reproduir la veu en línia. Comprova la connexió o tria’n una altra.' : 'No s’ha pogut reproduir la veu. Prova’n una altra.');

/** Quina veu parlarà i en quin estat és. */
function textEstat(): { text: string; malament: boolean } {
  const v = veuTriada(), e = estatVeu(), l = totes(), triada = ajustos.veus[ajustos.llengua];
  const t = (text: string, malament = false) => ({ text, malament });
  if (e === 'prepara') return t('Preparant la veu…');
  if (e === 'parla') return t('Parlant…');
  if (e === 'error' || e === 'temps') return t(textError(), true);
  const s = suplent();
  if (s) return t(`Sense connexió, mentrestant parla ${nomVeu(s)}. La veu en línia tornarà amb la connexió.`);
  if (v && !v.localService && !navigator.onLine) return t('Sense connexió: la veu en línia que has triat necessita Internet.', true);
  if (!v && triada) return l.some(x => clauVeu(x) === triada) ? t('Veu en línia desactivada. Activa-la a «Més veus».', true) : t('La veu que havies triat no està disponible. Tria’n una altra.', true);
  if (v) return t(`${nomVeu(v)}${!v.localService && v.name.startsWith('Microsoft ') ? ' (Microsoft)' : ''} · ${v.lang} · ${esPiper(v) ? 'descarregada, sense connexió' : v.localService ? 'veu del dispositiu' : 'en línia, necessita Internet'}`);
  if (l.length) return t('Hi ha veus en línia disponibles. Tria’n una a la llista.', true);
  return t('No hi ha cap veu disponible en aquesta llengua. A «Més veus» en pots afegir.', true);
}

/* ── Apartats dels ajustos ────────────────────────────────────────────────────────────────── */

export function seccionsVeu(): { els: HTMLElement[]; deixa: () => void } {
  const camp = (t: string, c: HTMLElement): HTMLElement => h('label', { class: 'camp' }, h('span', {}, t), c);

  const llengua = h('select', { 'aria-label': 'Llengua de la veu' }, ...CODIS.map(l => h('option', { value: l, selected: ajustos.llengua === l }, nom(l))));
  const veu = h('select', { 'aria-label': 'Veu' }), estat = h('p', { class: 'estat-veu', role: 'status' }), gallec = notaGallec();
  const text = h('input', { type: 'text', maxlength: 1000, 'aria-label': 'Text per provar la veu' });
  const prova = boto('volume-2', 'Prova la veu', () => { if (parlaMissatge()) calla(); else if (text.value.trim()) parla(text.value); });
  const resum = h('p', { class: 'nota', role: 'status' });
  const linia = interruptor('Permet veus en línia', 'Seleccionar una veu en línia activa aquesta opció. El text que fas parlar s’envia al proveïdor de la veu.', ajustos.enLinia, v => { calla(); canvia({ enLinia: v }); pinta(); });

  let signatura = '';
  function omple(): void {
    const ll = ajustos.llengua, l = totes(ll), triada = ajustos.veus[ll], ara = JSON.stringify([ll, triada, l.map(v => [clauVeu(v), v.localService])]);
    if (ara === signatura) return;
    signatura = ara;
    const grups = [true, false].flatMap(seva => (Object.keys(GRUPS) as Grup[]).map(g => {
      const v = l.filter(x => propia(x, ll) === seva && grupDe(x) === g);
      return v.length > 0 && h('optgroup', { label: (seva ? '' : 'Alternatives · ') + GRUPS[g] }, ...v.map(x => h('option', { value: clauVeu(x) }, `${nomVeu(x)} · ${x.lang}${x.localService ? '' : ' · en línia'}`)));
    })).filter(x => x !== false);
    veu.replaceChildren(h('option', { value: '' }, 'Automàtica · només veus locals del mateix idioma'), ...grups);
    if (triada && !l.some(v => clauVeu(v) === triada)) veu.append(h('option', { value: triada }, 'Veu desada no disponible'));
    veu.value = triada;
  }
  llengua.addEventListener('change', () => { calla(); canvia({ llengua: llengua.value as Llengua }); text.value = LLENGUES[ajustos.llengua].prova; pinta(); });
  veu.addEventListener('change', () => {
    calla(); posaVeu(ajustos.llengua, veu.value);
    if (totes().some(v => clauVeu(v) === veu.value && !v.localService)) canvia({ enLinia: true });
    pinta();
  });

  const regla = (titol: string, clau: 'velocitat' | 'to' | 'volum', min: number, max: number, pas: number, mostra: (v: number) => string, avis = ''): { el: HTMLElement; actiu(si: boolean): void } => {
    const i = h('input', { type: 'range', min, max, step: pas, value: ajustos[clau], 'aria-label': titol }), valor = h('output', {}), no = h('small', { hidden: true }, avis);
    const posa = (): void => { const v = Number(i.value); valor.textContent = mostra(v); i.setAttribute('aria-valuetext', mostra(v)); i.style.setProperty('--ple', `${(v - min) / (max - min) * 100}%`); };
    i.addEventListener('input', () => { canvia({ [clau]: Number(i.value) }); posa(); }); posa();
    return { el: h('div', { class: 'regla' }, h('div', {}, h('strong', {}, titol), valor), i, avis && no), actiu(si) { i.disabled = !si; no.hidden = si; } };
  };
  const vegades = (v: number): string => `${v.toLocaleString('ca', { minimumFractionDigits: 1 })}×`;
  const to = regla('To', 'to', 0.5, 2, 0.1, v => v.toLocaleString('ca', { minimumFractionDigits: 1 }), 'Les veus Piper no admeten canvis de to.');

  let deia = '';
  function pinta(): void {
    omple();
    const e = textEstat(), l = totes(), parlant = parlaMissatge();
    if (estat.textContent !== e.text) estat.textContent = e.text;
    estat.classList.toggle('malament', e.malament);
    resum.textContent = (Object.keys(GRUPS) as Grup[]).map(g => `${{ piper: 'Veus Piper', dispositiu: 'Del dispositiu', linia: 'En línia' }[g]}: ${l.filter(v => grupDe(v) === g).length}`).join(' · ');
    gallec.hidden = ajustos.llengua !== 'gl';
    linia.querySelector('input')!.checked = ajustos.enLinia;
    to.actiu(!esPiper(veuTriada()));
    const t = parlant ? 'Atura' : 'Prova la veu';
    if (deia !== t) { deia = t; prova.replaceChildren(icona(parlant ? 'square' : 'volume-2'), h('span', { class: 'text' }, t)); }
  }
  text.value = LLENGUES[ajustos.llengua].prova;
  const deixa = quanCanviiLaVeu(pinta);
  refrescaVeus(); pinta();

  const fila = (i: NomIcona, titol: string, t: string, fes: () => void): HTMLElement => h('button', { type: 'button', class: 'fila', onclick: fes }, icona(i), h('span', {}, h('strong', {}, titol), h('small', {}, t)), icona('chevron-right'));
  return {
    deixa,
    els: [
      seccio('Veu', h('div', { class: 'camps' }, camp('Llengua', llengua), camp('Veu', veu)), estat, gallec,
        h('div', { class: 'prova-veu' }, text, prova)),
      seccio('Més veus',
        h('div', { class: 'files' },
          fila('download', 'Veus per descarregar', 'Es descarreguen una vegada i funcionen sense connexió', () => { dialegDescarregues(() => { signatura = ''; pinta(); }); }),
          fila('tablet', 'Veus del sistema', 'Com instal·lar-ne al teu dispositiu', () => { dialegSistema(); }),
          fila('cloud', 'Veus en línia', 'Com fer-les servir i què s’envia', () => { dialegEnLinia(); })),
        linia,
        h('div', { class: 'resum' }, resum, boto('refresh-cw', 'Actualitza les veus', refrescaVeus, { class: 'suau' }))),
      seccio('Com sona', regla('Velocitat', 'velocitat', 0.5, 2, 0.1, vegades).el, to.el, regla('Volum', 'volum', 0, 1, 0.05, v => `${Math.round(v * 100)} %`).el,
        nota('Algunes veus en línia no admeten canvis de to. Les veus del dispositiu s’han de provar sense connexió.')),
      seccio('Llegir mentre escrius', nota('Pots activar les tres opcions, combinar-ne algunes o deixar-les totes desactivades.'),
        interruptor('Cada lletra', 'Llegeix el nom de la lletra quan l’escrius.', ajustos.diuLletres, v => { calla(); canvia({ diuLletres: v }); }),
        interruptor('Cada paraula', 'Llegeix la paraula en escriure un espai.', ajustos.diuParaules, v => { calla(); canvia({ diuParaules: v }); }),
        interruptor('Cada frase', 'Llegeix la frase en escriure un punt, un interrogant o una exclamació. Són a «Més lletres i signes».', ajustos.diuFrases, v => { calla(); canvia({ diuFrases: v }); }),
        nota('Les lectures se succeeixen sense superposar-se, i «Parla» té prioritat. Esborrar i desfer no activen aquesta lectura.')),
    ],
  };
}

/* ── Veus per descarregar ─────────────────────────────────────────────────────────────────── */

/** El que hi ha per parlar sense connexió en la llengua triada: veus per descarregar o, si no n'hi ha, les del sistema. */
export const obreMesVeus = (): void => { if (piper.disponible() && MODELS.some(m => m.per.includes(ajustos.llengua))) dialegDescarregues(() => {}); else dialegSistema(); };

function dialegDescarregues(canviada: () => void): void {
  const ll = ajustos.llengua, models = MODELS.filter(m => m.per.includes(ll));
  const targetes = models.map(m => targetaModel(m, ll, () => { canviada(); pinta(); }));
  const pinta = (): void => targetes.forEach(t => t.pinta());
  const d = dialeg(`Veus per descarregar · ${nom()}`, 'veus',
    models.length > 0 && h('p', {}, 'Es descarreguen una sola vegada i després funcionen dins l’app, sense connexió. La primera descàrrega també inclou el motor compartit (uns 29 MB).'),
    !models.length && h('p', {}, 'No hi ha veus per descarregar en aquesta llengua. Pots triar una veu del sistema o del navegador.'),
    ll === 'gl' && notaGallec(),
    ...targetes.map(t => t.el),
    models.length > 0 && nota('Les veus es desen en aquest navegador. Si n’esborres les dades o obres l’app des d’un altre lloc, pot caldre tornar-les a descarregar.'));
  d.addEventListener('close', quanCanviiLaVeu(pinta));
  pinta();
}

function targetaModel(m: Model, ll: Llengua, canviada: () => void): { el: HTMLElement; pinta(): void } {
  const estat = h('p', { class: 'estat-veu', role: 'status' }), progres = h('progress', { max: 1, value: 0, 'aria-label': `Descàrrega de ${m.titol}` });
  let error = '';
  const tria = (clau: string): void => { calla(); posaVeu(ll, clau); canviada(); };
  const descarrega = boto('download', '', () => {
    error = '';
    if (!navigator.onLine) { error = 'Cal connexió per descarregar la veu.'; pinta(); return; }
    piper.installa(m).then(() => { if (!ajustos.veus[ll]) tria(clauVeu(piper.veusDe(m)[0]!)); }, (e: unknown) => {
      error = (e as Error)?.name === 'AbortError' ? 'Descàrrega cancel·lada.'
        : e instanceof Bloquejada ? 'La pàgina on has obert l’app no permet descarregar veus. Obre Keryx Assist des del seu fitxer.'
        : 'No s’ha pogut desar la veu. Comprova la connexió i l’espai disponible i torna-ho a provar.';
      pinta();
    });
  }, { class: 'principal' });
  const cancella = boto('x', 'Cancel·la la descàrrega', () => piper.cancella(m));
  const esborra = boto('trash-2', 'Esborra del dispositiu', () => {
    const d = dialeg('Esborrar la veu', 'estret', h('p', {}, `${m.titol}. Es tornarà a necessitar connexió per descarregar-la.`),
      h('div', { class: 'accions' }, boto(null, 'Conserva-la', () => d.close()), boto('trash-2', 'Esborra-la', () => {
        d.close(); calla();
        piper.esborra(m).then(() => { if (piper.veusDe(m).some(v => clauVeu(v) === ajustos.veus[ll])) tria(''); }, () => { error = 'No s’ha pogut esborrar la veu.'; pinta(); });
      }, { class: 'perill' })));
  });
  const tries = piper.veusDe(m).map((v, i) => {
    const curt = m.veus.length > 1 ? `Tria ${m.veus[i]!.nom}` : 'Tria aquesta veu', b = boto(null, curt, () => tria(clauVeu(v)), { class: 'tria-veu' });
    return { b, pinta() { const si = ajustos.veus[ll] === clauVeu(v); b.setAttribute('aria-pressed', String(si)); b.replaceChildren(...(si ? [icona('check')] : []), h('span', { class: 'text' }, si ? (m.veus.length > 1 ? m.veus[i]!.nom : 'Veu triada') : curt)); } };
  });
  function pinta(): void {
    const baixant = piper.descarrega(m), hiEs = piper.installada(m);
    progres.hidden = !baixant; if (baixant) { progres.max = baixant.total; progres.value = baixant.rebut; }
    estat.textContent = baixant ? `${MB(baixant.rebut)} de ${MB(baixant.total)}` : error || (hiEs ? 'Descarregada · funciona sense connexió' : piper.disponible() ? 'Encara no descarregada' : 'Aquest navegador no pot fer servir aquestes veus.');
    estat.classList.toggle('malament', !baixant && !!error); estat.classList.toggle('cap', !baixant && !hiEs && !error);
    descarrega.querySelector('.text')!.textContent = `Descarrega (${MB(piper.falten(m))})`;
    descarrega.hidden = hiEs || !!baixant; descarrega.disabled = !piper.disponible();
    cancella.hidden = !baixant; esborra.hidden = !hiEs;
    for (const t of tries) { t.b.hidden = !hiEs; t.pinta(); }
  }
  return { pinta, el: h('section', {}, h('h3', {}, m.titol), h('p', {}, m.descripcio), nota(enllac(m.urlLlicencia, 'Llicència'), `: ${m.llicencia}`), progres, estat, h('div', { class: 'accions' }, descarrega, cancella, ...tries.map(t => t.b), esborra)) };
}

/* ── Explicacions ─────────────────────────────────────────────────────────────────────────── */

const dialegSistema = (): HTMLDialogElement => dialeg(`Veus del sistema · ${nom()}`, 'veus',
  h('p', {}, 'Instal·la una veu per a la llengua seleccionada i prem «Actualitza les veus». Només es podran seleccionar les veus que el navegador ofereixi a les aplicacions web.'),
  seccio('iPad, iPhone i Mac', h('p', {}, 'Configuració → Accessibilitat → Contingut llegit / Lectura i veu → Veus.')),
  seccio('Android', h('p', {}, 'Configuració → Accessibilitat → Sortida de text a veu. Tria el motor, l’idioma i les dades de veu disponibles.')),
  seccio('Windows', h('p', {}, 'Configuració → Hora i idioma → Veu → Afegeix veus.')),
  nota('Els noms dels menús i les veus disponibles poden variar segons la versió del sistema i el navegador. No tots els sistemes ofereixen les sis llengües.'),
  ajustos.llengua === 'gl' && notaGallec());

const dialegEnLinia = (): HTMLDialogElement => dialeg('Veus en línia', 'veus',
  h('p', {}, 'Les veus en línia es poden fer servir quan el navegador les ofereix. Necessiten connexió a Internet.'),
  seccio('Què s’envia', h('p', {}, 'En seleccionar una veu en línia, n’actives l’ús. El navegador envia el text que fas parlar al proveïdor de la veu. Pots desactivar les veus en línia o triar-ne una del dispositiu.')),
  seccio('Microsoft Edge en ordinadors',
    h('p', {}, 'Obre Keryx Assist amb Microsoft Edge a Windows o macOS. A Ajustos → Veu, tria Català, actualitza la llista i selecciona una veu de «Veus en línia». Si hi apareixen Joana o Enric, les pots seleccionar. Prem «Prova la veu» abans de tornar al plafó.'),
    h('p', {}, 'Microsoft documenta l’accés a les veus en línia des de les aplicacions web d’Edge. La llista depèn del navegador i de la seva configuració; una política del centre pot desactivar-les (Microsoft, 2026).')),
  seccio('Si no apareixen', h('p', {}, 'Comprova la connexió, prem «Actualitza les veus» i espera uns segons. Només es mostren les veus que realment ofereix el navegador: no es poden traslladar les veus d’Edge a un altre. Si l’equip està gestionat, el suport tècnic pot comprovar la disponibilitat del servei.')),
  seccio('Si falla la connexió', h('p', {}, 'Si tens una veu descarregada o del dispositiu en la mateixa llengua, parla aquesta mentre no hi ha connexió. La veu en línia que has triat no canvia i torna sola quan hi ha Internet. Si no en tens cap, s’atura la lectura i es conserva el missatge.')),
  nota('Microsoft. (2026, 22 de maig). ', h('em', {}, 'ConfigureOnlineTextToSpeech'), '. Microsoft Learn. ', enllac('https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/configureonlinetexttospeech', 'learn.microsoft.com/deployedge')));
