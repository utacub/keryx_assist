/* Ajustos de veu: les mateixes opcions i explicacions d'UTAC Keryx 0.7.4 i UTAC LECAA Docs. GPL-3.0-or-later. */
import { boto, h, icona, type NomIcona } from '../dom';
import { ajustos, canvia } from '../ajustos';
import { calla, estatVeu, parla, parlaMissatge, piper, quanCanviiLaVeu, refrescaVeus, suplent, totes, veuTriada } from '../motor/parla';
import { clauVeu, esPiper, nomVeu, propia, type Veu } from '../motor/veu';
import { MODELS, type Model } from '../motor/piper/cataleg';
import { Bloquejada } from '../motor/piper/piper';
import { CODIS, LLENGUES, type Llengua } from '../motor/text-keryx';
import { dialeg, enllac, interruptor, seccio } from './base';
import { idioma, tr } from '../idioma';

const nom = (ll: Llengua = ajustos.llengua): string => LLENGUES[ll].nom;
const nota = (...t: (Node | string)[]): HTMLElement => h('p', { class: 'nota' }, ...t);
const posaVeu = (ll: Llengua, clau: string): void => canvia({ veus: { ...ajustos.veus, [ll]: clau } });
const MB = (n: number): string => `${Math.round(n / 1e6)} MB`;

const notaGallec = (): HTMLElement => nota(tr('En gallec es mostren primer les veus gallegues disponibles. Davefx (castellà) i Tugão (portuguès) són alternatives: no pronuncien el gallec com una veu gallega. Només s’utilitzen si les selecciones.', 'En gallego se muestran primero las voces gallegas disponibles. Davefx (castellano) y Tugão (portugués) son alternativas: no pronuncian el gallego como una voz gallega. Solo se utilizan si las seleccionas.'));

type Grup = 'piper' | 'dispositiu' | 'linia';
const grupDe = (v: Veu): Grup => (esPiper(v) ? 'piper' : v.localService ? 'dispositiu' : 'linia');
const GRUPS: Grup[] = ['piper', 'dispositiu', 'linia'];
const nomGrup = (g: Grup): string => ({ piper: tr('Veus Piper (dins l’app)', 'Voces Piper (dentro de la app)'), dispositiu: tr('Veus del dispositiu', 'Voces del dispositivo'), linia: tr('Veus en línia · necessiten Internet', 'Voces en línea · necesitan Internet') })[g];
const nomCurt = (g: Grup): string => ({ piper: tr('Veus Piper', 'Voces Piper'), dispositiu: tr('Del dispositiu', 'Del dispositivo'), linia: tr('En línia', 'En línea') })[g];

export const textError = (): string => (veuTriada()?.localService === false && !suplent() ? tr('No s’ha pogut reproduir la veu en línia. Comprova la connexió o tria’n una altra.', 'No se ha podido reproducir la voz en línea. Comprueba la conexión o elige otra.') : tr('No s’ha pogut reproduir la veu. Torna-ho a provar o tria’n una altra.', 'No se ha podido reproducir la voz. Vuelve a probarlo o elige otra.'));

/** Quina veu parlarà i en quin estat és. */
function textEstat(): { text: string; malament: boolean } {
  const v = veuTriada(), e = estatVeu(), l = totes(), triada = ajustos.veus[ajustos.llengua];
  const t = (text: string, malament = false) => ({ text, malament });
  if (e === 'prepara') return t(tr('Preparant la veu…', 'Preparando la voz…'));
  if (e === 'parla') return t(tr('Parlant…', 'Hablando…'));
  if (e === 'error' || e === 'temps') return t(textError(), true);
  const s = suplent();
  if (s) return t(tr(`Sense connexió, mentrestant parla ${nomVeu(s)}. La veu en línia tornarà amb la connexió.`, `Sin conexión, mientras tanto habla ${nomVeu(s)}. La voz en línea volverá con la conexión.`));
  if (v && !v.localService && !navigator.onLine) return t(tr('Sense connexió: la veu en línia que has triat necessita Internet.', 'Sin conexión: la voz en línea que has elegido necesita Internet.'), true);
  if (!v && triada) return l.some(x => clauVeu(x) === triada) ? t(tr('Veu en línia desactivada. Activa-la a «Més veus».', 'Voz en línea desactivada. Actívala en «Más voces».'), true) : t(tr('La veu que havies triat no està disponible. Tria’n una altra.', 'La voz que habías elegido no está disponible. Elige otra.'), true);
  if (v) return t(`${nomVeu(v)}${!v.localService && v.name.startsWith('Microsoft ') ? ' (Microsoft)' : ''} · ${v.lang} · ${esPiper(v) ? tr('descarregada, sense connexió', 'descargada, sin conexión') : v.localService ? tr('veu del dispositiu', 'voz del dispositivo') : tr('en línia, necessita Internet', 'en línea, necesita Internet')}`);
  if (l.length) return t(tr('Hi ha veus en línia disponibles. Tria’n una a la llista.', 'Hay voces en línea disponibles. Elige una de la lista.'), true);
  return t(tr('No hi ha cap veu disponible en aquesta llengua. A «Més veus» en pots afegir.', 'No hay ninguna voz disponible en este idioma. En «Más voces» puedes añadir alguna.'), true);
}

/* ── Apartats dels ajustos ────────────────────────────────────────────────────────────────── */

export function seccionsVeu(): { els: HTMLElement[]; deixa: () => void } {
  const camp = (t: string, c: HTMLElement): HTMLElement => h('label', { class: 'camp' }, h('span', {}, t), c);

  const llengua = h('select', { 'aria-label': tr('Llengua de la veu', 'Idioma de la voz') }, ...CODIS.map(l => h('option', { value: l, selected: ajustos.llengua === l }, nom(l))));
  const veu = h('select', { 'aria-label': tr('Veu', 'Voz') }), estat = h('p', { class: 'estat-veu', role: 'status' }), gallec = notaGallec();
  const text = h('input', { type: 'text', maxlength: 1000, 'aria-label': tr('Text per provar la veu', 'Texto para probar la voz') });
  const prova = boto('volume-2', tr('Prova la veu', 'Probar la voz'), () => { if (parlaMissatge()) calla(); else if (text.value.trim()) parla(text.value); });
  const resum = h('p', { class: 'nota', role: 'status' });
  const linia = interruptor(tr('Permet veus en línia', 'Permitir voces en línea'), tr('Seleccionar una veu en línia activa aquesta opció. El text que fas parlar s’envia al proveïdor de la veu.', 'Seleccionar una voz en línea activa esta opción. El texto que haces hablar se envía al proveedor de la voz.'), ajustos.enLinia, v => { calla(); canvia({ enLinia: v }); pinta(); });

  let signatura = '';
  function omple(): void {
    const ll = ajustos.llengua, l = totes(ll), triada = ajustos.veus[ll], ara = JSON.stringify([ll, triada, l.map(v => [clauVeu(v), v.localService])]);
    if (ara === signatura) return;
    signatura = ara;
    const grups = [true, false].flatMap(seva => GRUPS.map(g => {
      const v = l.filter(x => propia(x, ll) === seva && grupDe(x) === g);
      return v.length > 0 && h('optgroup', { label: (seva ? '' : tr('Alternatives · ', 'Alternativas · ')) + nomGrup(g) }, ...v.map(x => h('option', { value: clauVeu(x) }, `${nomVeu(x)} · ${x.lang}${x.localService ? '' : tr(' · en línia', ' · en línea')}`)));
    })).filter(x => x !== false);
    veu.replaceChildren(h('option', { value: '' }, tr('Automàtica · només veus locals del mateix idioma', 'Automática · solo voces locales del mismo idioma')), ...grups);
    if (triada && !l.some(v => clauVeu(v) === triada)) veu.append(h('option', { value: triada }, tr('Veu desada no disponible', 'Voz guardada no disponible')));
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
  const vegades = (v: number): string => `${v.toLocaleString(idioma(), { minimumFractionDigits: 1 })}×`;
  const to = regla(tr('To', 'Tono'), 'to', 0.5, 2, 0.1, v => v.toLocaleString(idioma(), { minimumFractionDigits: 1 }), tr('Les veus Piper no admeten canvis de to.', 'Las voces Piper no admiten cambios de tono.'));

  let deia = '';
  function pinta(): void {
    omple();
    const e = textEstat(), l = totes(), parlant = parlaMissatge();
    if (estat.textContent !== e.text) estat.textContent = e.text;
    estat.classList.toggle('malament', e.malament);
    resum.textContent = GRUPS.map(g => `${nomCurt(g)}: ${l.filter(v => grupDe(v) === g).length}`).join(' · ');
    gallec.hidden = ajustos.llengua !== 'gl';
    linia.querySelector('input')!.checked = ajustos.enLinia;
    to.actiu(!esPiper(veuTriada()));
    const t = parlant ? tr('Atura', 'Detener') : tr('Prova la veu', 'Probar la voz');
    if (deia !== t) { deia = t; prova.replaceChildren(icona(parlant ? 'square' : 'volume-2'), h('span', { class: 'text' }, t)); }
  }
  text.value = LLENGUES[ajustos.llengua].prova;
  const deixa = quanCanviiLaVeu(pinta);
  refrescaVeus(); pinta();

  const fila = (i: NomIcona, titol: string, t: string, fes: () => void): HTMLElement => h('button', { type: 'button', class: 'fila', onclick: fes }, icona(i), h('span', {}, h('strong', {}, titol), h('small', {}, t)), icona('chevron-right'));
  return {
    deixa,
    els: [
      seccio(tr('Veu', 'Voz'), h('div', { class: 'camps' }, camp(tr('Llengua', 'Idioma'), llengua), camp(tr('Veu', 'Voz'), veu)), estat, gallec,
        h('div', { class: 'prova-veu' }, text, prova)),
      seccio(tr('Més veus', 'Más voces'),
        h('div', { class: 'files' },
          fila('download', tr('Veus per descarregar', 'Voces para descargar'), tr('Es descarreguen una vegada i funcionen sense connexió', 'Se descargan una vez y funcionan sin conexión'), () => { dialegDescarregues(() => { signatura = ''; pinta(); }); }),
          fila('tablet', tr('Veus del sistema', 'Voces del sistema'), tr('Com instal·lar-ne al teu dispositiu', 'Cómo instalarlas en tu dispositivo'), () => { dialegSistema(); }),
          fila('cloud', tr('Veus en línia', 'Voces en línea'), tr('Com fer-les servir i què s’envia', 'Cómo usarlas y qué se envía'), () => { dialegEnLinia(); })),
        linia,
        h('div', { class: 'resum' }, resum, boto('refresh-cw', tr('Actualitza les veus', 'Actualizar las voces'), refrescaVeus, { class: 'suau' }))),
      seccio(tr('Com sona', 'Cómo suena'), regla(tr('Velocitat', 'Velocidad'), 'velocitat', 0.5, 2, 0.1, vegades).el, to.el, regla(tr('Volum', 'Volumen'), 'volum', 0, 1, 0.05, v => `${Math.round(v * 100)} %`).el,
        nota(tr('Algunes veus en línia no admeten canvis de to. Les veus del dispositiu s’han de provar sense connexió.', 'Algunas voces en línea no admiten cambios de tono. Las voces del dispositivo deben probarse sin conexión.'))),
      seccio(tr('Llegir mentre escrius', 'Leer mientras escribes'), nota(tr('Pots activar les tres opcions, combinar-ne algunes o deixar-les totes desactivades.', 'Puedes activar las tres opciones, combinar algunas o dejarlas todas desactivadas.')),
        interruptor(tr('Cada lletra', 'Cada letra'), tr('Llegeix el nom de la lletra quan l’escrius.', 'Lee el nombre de la letra cuando la escribes.'), ajustos.diuLletres, v => { calla(); canvia({ diuLletres: v }); }),
        interruptor(tr('Cada paraula', 'Cada palabra'), tr('Llegeix la paraula en escriure un espai.', 'Lee la palabra al escribir un espacio.'), ajustos.diuParaules, v => { calla(); canvia({ diuParaules: v }); }),
        interruptor('Cada frase', tr('Llegeix la frase en escriure un punt, un interrogant o una exclamació. Són a «Més lletres i signes».', 'Lee la frase al escribir un punto, una interrogación o una exclamación. Están en «Más letras y signos».'), ajustos.diuFrases, v => { calla(); canvia({ diuFrases: v }); }),
        nota(tr('Les lectures se succeeixen sense superposar-se, i «Parla» té prioritat. Esborrar i desfer no activen aquesta lectura.', 'Las lecturas se suceden sin superponerse, y «Hablar» tiene prioridad. Borrar y deshacer no activan esta lectura.'))),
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
  const d = dialeg(tr(`Veus per descarregar · ${nom()}`, `Voces para descargar · ${nom()}`), 'veus',
    models.length > 0 && h('p', {}, tr('Es descarreguen una sola vegada i després funcionen dins l’app, sense connexió. La primera descàrrega també inclou el motor compartit (uns 29 MB).', 'Se descargan una sola vez y después funcionan dentro de la app, sin conexión. La primera descarga también incluye el motor compartido (unos 29 MB).')),
    !models.length && h('p', {}, tr('No hi ha veus per descarregar en aquesta llengua. Pots triar una veu del sistema o del navegador.', 'No hay voces para descargar en este idioma. Puedes elegir una voz del sistema o del navegador.')),
    ll === 'gl' && notaGallec(),
    ...targetes.map(t => t.el),
    models.length > 0 && nota(tr('Les veus es desen en aquest navegador. Si n’esborres les dades o obres l’app des d’un altre lloc, pot caldre tornar-les a descarregar.', 'Las voces se guardan en este navegador. Si borras sus datos o abres la app desde otro sitio, puede ser necesario volver a descargarlas.')));
  d.addEventListener('close', quanCanviiLaVeu(pinta));
  pinta();
}

function targetaModel(m: Model, ll: Llengua, canviada: () => void): { el: HTMLElement; pinta(): void } {
  const estat = h('p', { class: 'estat-veu', role: 'status' }), progres = h('progress', { max: 1, value: 0, 'aria-label': tr(`Descàrrega de ${m.titol}`, `Descarga de ${m.titol}`) });
  let error = '';
  const tria = (clau: string): void => { calla(); posaVeu(ll, clau); canviada(); };
  const descarrega = boto('download', '', () => {
    error = '';
    if (!navigator.onLine) { error = tr('Cal connexió per descarregar la veu.', 'Hace falta conexión para descargar la voz.'); pinta(); return; }
    piper.installa(m).then(() => { if (!ajustos.veus[ll]) tria(clauVeu(piper.veusDe(m)[0]!)); }, (e: unknown) => {
      error = (e as Error)?.name === 'AbortError' ? tr('Descàrrega cancel·lada.', 'Descarga cancelada.')
        : e instanceof Bloquejada ? tr('La pàgina on has obert l’app no permet descarregar veus. Obre Keryx Assist des del seu fitxer.', 'La página donde has abierto la app no permite descargar voces. Abre Keryx Assist desde su archivo.')
        : tr('No s’ha pogut desar la veu. Comprova la connexió i l’espai disponible i torna-ho a provar.', 'No se ha podido guardar la voz. Comprueba la conexión y el espacio disponible y vuelve a intentarlo.');
      pinta();
    });
  }, { class: 'principal' });
  const cancella = boto('x', tr('Cancel·la la descàrrega', 'Cancelar la descarga'), () => piper.cancella(m));
  const esborra = boto('trash-2', tr('Esborra del dispositiu', 'Borrar del dispositivo'), () => {
    const d = dialeg(tr('Esborrar la veu', 'Borrar la voz'), 'estret', h('p', {}, tr(`${m.titol}. Es tornarà a necessitar connexió per descarregar-la.`, `${m.titol}. Se volverá a necesitar conexión para descargarla.`)),
      h('div', { class: 'accions' }, boto(null, tr('Conserva-la', 'Conservarla'), () => d.close()), boto('trash-2', tr('Esborra-la', 'Borrarla'), () => {
        d.close(); calla();
        piper.esborra(m).then(() => { if (piper.veusDe(m).some(v => clauVeu(v) === ajustos.veus[ll])) tria(''); }, () => { error = tr('No s’ha pogut esborrar la veu.', 'No se ha podido borrar la voz.'); pinta(); });
      }, { class: 'perill' })));
  });
  const tries = piper.veusDe(m).map((v, i) => {
    const curt = m.veus.length > 1 ? tr(`Tria ${m.veus[i]!.nom}`, `Elegir ${m.veus[i]!.nom}`) : tr('Tria aquesta veu', 'Elegir esta voz'), b = boto(null, curt, () => tria(clauVeu(v)), { class: 'tria-veu' });
    return { b, pinta() { const si = ajustos.veus[ll] === clauVeu(v); b.setAttribute('aria-pressed', String(si)); b.replaceChildren(...(si ? [icona('check')] : []), h('span', { class: 'text' }, si ? (m.veus.length > 1 ? m.veus[i]!.nom : tr('Veu triada', 'Voz elegida')) : curt)); } };
  });
  function pinta(): void {
    const baixant = piper.descarrega(m), hiEs = piper.installada(m);
    progres.hidden = !baixant; if (baixant) { progres.max = baixant.total; progres.value = baixant.rebut; }
    estat.textContent = baixant ? `${MB(baixant.rebut)} de ${MB(baixant.total)}` : error || (hiEs ? tr('Descarregada · funciona sense connexió', 'Descargada · funciona sin conexión') : piper.disponible() ? tr('Encara no descarregada', 'Todavía no descargada') : tr('Aquest navegador no pot fer servir aquestes veus.', 'Este navegador no puede usar estas voces.'));
    estat.classList.toggle('malament', !baixant && !!error); estat.classList.toggle('cap', !baixant && !hiEs && !error);
    descarrega.querySelector('.text')!.textContent = tr(`Descarrega (${MB(piper.falten(m))})`, `Descargar (${MB(piper.falten(m))})`);
    descarrega.hidden = hiEs || !!baixant; descarrega.disabled = !piper.disponible();
    cancella.hidden = !baixant; esborra.hidden = !hiEs;
    for (const t of tries) { t.b.hidden = !hiEs; t.pinta(); }
  }
  return { pinta, el: h('section', {}, h('h3', {}, m.titol), h('p', {}, m.descripcio), nota(enllac(m.urlLlicencia, tr('Llicència', 'Licencia')), `: ${m.llicencia}`), progres, estat, h('div', { class: 'accions' }, descarrega, cancella, ...tries.map(t => t.b), esborra)) };
}

/* ── Explicacions ─────────────────────────────────────────────────────────────────────────── */

const dialegSistema = (): HTMLDialogElement => dialeg(tr(`Veus del sistema · ${nom()}`, `Voces del sistema · ${nom()}`), 'veus',
  h('p', {}, tr('Instal·la una veu per a la llengua seleccionada i prem «Actualitza les veus». Només es podran seleccionar les veus que el navegador ofereixi a les aplicacions web.', 'Instala una voz para el idioma seleccionado y pulsa «Actualizar las voces». Solo se podrán seleccionar las voces que el navegador ofrezca a las aplicaciones web.')),
  seccio(tr('iPad, iPhone i Mac', 'iPad, iPhone y Mac'), h('p', {}, tr('Configuració → Accessibilitat → Contingut llegit / Lectura i veu → Veus.', 'Ajustes → Accesibilidad → Contenido leído / Lectura y voz → Voces.'))),
  seccio('Android', h('p', {}, tr('Configuració → Accessibilitat → Sortida de text a veu. Tria el motor, l’idioma i les dades de veu disponibles.', 'Ajustes → Accesibilidad → Salida de texto a voz. Elige el motor, el idioma y los datos de voz disponibles.'))),
  seccio('Windows', h('p', {}, tr('Configuració → Hora i idioma → Veu → Afegeix veus.', 'Configuración → Hora e idioma → Voz → Agregar voces.'))),
  seccio('Chromebook', h('p', {}, tr('Configuració → Accessibilitat → Text a parla → Configuració de la veu de text a parla.', 'Configuración → Accesibilidad → Conversión de texto a voz → Ajustes de voz de conversión de texto a voz.'))),
  nota(tr('Els noms dels menús i les veus disponibles poden variar segons la versió del sistema i el navegador. No tots els sistemes ofereixen les sis llengües.', 'Los nombres de los menús y las voces disponibles pueden variar según la versión del sistema y el navegador. No todos los sistemas ofrecen los seis idiomas.')),
  ajustos.llengua === 'gl' && notaGallec());

export const dialegEnLinia = (): HTMLDialogElement => dialeg(tr('Veus en línia', 'Voces en línea'), 'veus',
  h('p', {}, tr('Les veus en línia es poden fer servir quan el navegador les ofereix. Necessiten connexió a Internet.', 'Las voces en línea se pueden utilizar cuando el navegador las ofrece. Necesitan conexión a Internet.')),
  seccio(tr('Què s’envia', 'Qué se envía'), h('p', {}, tr('En seleccionar una veu en línia, n’actives l’ús. El navegador envia el text que fas parlar al proveïdor de la veu. Pots desactivar les veus en línia o triar-ne una del dispositiu.', 'Al seleccionar una voz en línea, activas su uso. El navegador envía el texto que haces hablar al proveedor de la voz. Puedes desactivar las voces en línea o elegir una del dispositivo.'))),
  seccio(tr('Microsoft Edge en ordinadors', 'Microsoft Edge en ordenadores'),
    h('p', {}, tr('Obre Keryx Assist amb Microsoft Edge a Windows o macOS. A Ajustos → Veu, tria Català, actualitza la llista i selecciona una veu de «Veus en línia». Si hi apareixen Joana o Enric, les pots seleccionar. Prem «Prova la veu» abans de tornar al plafó.', 'Abre Keryx Assist con Microsoft Edge en Windows o macOS. En Ajustes → Voz, elige Castellano, actualiza la lista y selecciona una voz de «Voces en línea». Si aparecen Elvira o Álvaro, puedes seleccionarlas. Pulsa «Probar la voz» antes de volver al tablero.')),
    h('p', {}, tr('Microsoft documenta l’accés a les veus en línia des de les aplicacions web d’Edge. La llista depèn del navegador i de la seva configuració; una política del centre pot desactivar-les (Microsoft, 2026).', 'Microsoft documenta el acceso a las voces en línea desde las aplicaciones web de Edge. La lista depende del navegador y de su configuración; una política del centro puede desactivarlas (Microsoft, 2026).'))),
  seccio(tr('Si no apareixen', 'Si no aparecen'), h('p', {}, tr('Comprova la connexió, prem «Actualitza les veus» i espera uns segons. Només es mostren les veus que realment ofereix el navegador: no es poden traslladar les veus d’Edge a un altre. Si l’equip està gestionat, el suport tècnic pot comprovar la disponibilitat del servei.', 'Comprueba la conexión, pulsa «Actualizar las voces» y espera unos segundos. Solo se muestran las voces que realmente ofrece el navegador: no se pueden trasladar las voces de Edge a otro. Si el equipo está gestionado, el soporte técnico puede comprobar la disponibilidad del servicio.'))),
  seccio(tr('Si falla la connexió', 'Si falla la conexión'), h('p', {}, tr('Si tens una veu descarregada o del dispositiu en la mateixa llengua, parla aquesta mentre no hi ha connexió. La veu en línia que has triat no canvia i torna sola quan hi ha Internet. Si no en tens cap, s’atura la lectura i es conserva el missatge.', 'Si tienes una voz descargada o del dispositivo en el mismo idioma, habla esta mientras no hay conexión. La voz en línea que has elegido no cambia y vuelve sola cuando hay Internet. Si no tienes ninguna, se detiene la lectura y se conserva el mensaje.'))),
  nota(tr('Microsoft. (2026, 22 de maig). ', 'Microsoft. (2026, 22 de mayo). '), h('em', {}, 'ConfigureOnlineTextToSpeech'), '. Microsoft Learn. ', enllac('https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/configureonlinetexttospeech', 'learn.microsoft.com/deployedge')));
