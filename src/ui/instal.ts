/* Instal·lar l'app i saber què hi funciona sense connexió. Només surt a la versió web. */
import { boto, h, icona, type NomIcona } from '../dom';
import { ajustos } from '../ajustos';
import { actualitza, esWeb, instal, instala, quanCanviiInstal } from '../pwa';
import { piper, quanCanviiLaVeu, refrescaVeus, veuLocal } from '../motor/parla';
import { esPiper, nomVeu } from '../motor/veu';
import { LLENGUES } from '../motor/text-keryx';
import { dialeg, seccio } from './base';
import { obreMesVeus } from './veus';
import { tr } from '../idioma';

const llengua = (): string => LLENGUES[ajustos.llengua].nom.toLowerCase();

/* ── Com s'instal·la a cada sistema, amb el d'ara a dalt ── */

type Sistema = 'apple' | 'android' | 'windows' | 'mac' | 'chromebook';
function sistema(): Sistema {
  const u = navigator.userAgent;
  if (/iPhone|iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'apple';   // l'iPad es presenta com un Mac
  return /Android/.test(u) ? 'android' : /Macintosh/.test(u) ? 'mac' : /CrOS|Linux/.test(u) ? 'chromebook' : 'windows';
}
const PASSOS: Record<Sistema, () => HTMLElement> = {
  apple: () => seccio(tr('iPad i iPhone', 'iPad y iPhone'), h('ol', { class: 'passos' },
    h('li', {}, tr('Obre aquesta pàgina amb Safari i toca «Comparteix».', 'Abre esta página con Safari y toca «Compartir».')),
    h('li', {}, tr('Tria «Afegir a la pantalla d’inici». Si hi surt l’opció d’obrir-la com a app web, deixa-la activada.', 'Elige «Añadir a pantalla de inicio». Si aparece la opción de abrirla como app web, déjala activada.')),
    h('li', {}, tr('Obre-la des de la icona, la primera vegada amb connexió, i descarrega-hi la veu.', 'Ábrela desde el icono, la primera vez con conexión, y descarga en ella la voz.'))),
    h('p', { class: 'nota' }, tr('L’app instal·lada no comparteix les dades amb Safari: les veus i els ajustos d’aquí no hi passen.', 'La app instalada no comparte los datos con Safari: las voces y los ajustes de aquí no pasan a ella.'))),
  android: () => seccio('Android', h('ol', { class: 'passos' }, h('li', {}, tr('Obre aquesta pàgina amb Chrome i toca el menú ⋮.', 'Abre esta página con Chrome y toca el menú ⋮.')), h('li', {}, tr('Tria «Instal·la l’aplicació» o «Afegeix a la pantalla d’inici».', 'Elige «Instalar aplicación» o «Añadir a pantalla de inicio».')))),
  windows: () => seccio('Windows',
    h('p', {}, tr('Edge: obre el menú ··· i tria Més eines → Aplicacions → Instal·la aquest lloc com a aplicació.', 'Edge: abre el menú ··· y elige Más herramientas → Aplicaciones → Instalar este sitio como una aplicación.')),
    h('p', {}, tr('Chrome: prem la icona d’instal·lar que surt a la barra d’adreces.', 'Chrome: pulsa el icono de instalar que aparece en la barra de direcciones.')),
    h('p', {}, tr('Firefox, des de la versió 143: prem la icona d’aplicacions web que surt a la barra d’adreces.', 'Firefox, desde la versión 143: pulsa el icono de aplicaciones web que aparece en la barra de direcciones.')),
    h('p', { class: 'nota' }, tr('Instal·lada amb Edge, l’app també pot fer servir les veus en línia de Microsoft quan hi ha connexió.', 'Instalada con Edge, la app también puede usar las voces en línea de Microsoft cuando hay conexión.'))),
  mac: () => seccio('Mac',
    h('p', {}, tr('Safari: obre el menú Fitxer i tria «Afegir al Dock».', 'Safari: abre el menú Archivo y elige «Añadir al Dock».')),
    h('p', {}, tr('Chrome o Edge: prem la icona d’instal·lar que surt a la barra d’adreces.', 'Chrome o Edge: pulsa el icono de instalar que aparece en la barra de direcciones.'))),
  chromebook: () => seccio(tr('Chromebook i Linux', 'Chromebook y Linux'),
    h('p', {}, tr('Chrome: prem la icona d’instal·lar que surt a la barra d’adreces, o obre el menú ⋮ i tria Emet, desa i comparteix → Instal·la la pàgina com a aplicació.', 'Chrome: pulsa el icono de instalar que aparece en la barra de direcciones, o abre el menú ⋮ y elige Enviar, guardar y compartir → Instalar página como aplicación.')),
    h('p', { class: 'nota' }, tr('Al Linux, Firefox no instal·la aplicacions web, però Keryx Assist hi funciona igualment des de la pestanya, també sense connexió.', 'En Linux, Firefox no instala aplicaciones web, pero Keryx Assist funciona igualmente desde la pestaña, también sin conexión.'))),
};
function dialegPassos(): void {
  const ara = sistema(), ordre = [ara, ...(Object.keys(PASSOS) as Sistema[]).filter(s => s !== ara)];
  dialeg(tr('Instal·la Keryx Assist', 'Instalar Keryx Assist'), 'veus', h('p', {}, tr('S’instal·la des del navegador, sense cap botiga d’aplicacions.', 'Se instala desde el navegador, sin ninguna tienda de aplicaciones.')), ...ordre.map(s => PASSOS[s]()),
    h('p', { class: 'nota' }, tr('Els noms dels menús poden variar segons la versió del sistema i del navegador.', 'Los nombres de los menús pueden variar según la versión del sistema y del navegador.')));
}
/** Si el navegador ho sap fer sol, ho demana. Si no, explica els passos. */
const demana = (): void => { if (instal().potDemanar) void instala(); else dialegPassos(); };

/* ── Botó de l'inici, a dalt a la dreta ── */

/** Si ja se sap quines veus hi ha. En canviar de llengua l'inici es torna a dibuixar i no cal esperar-ho una altra vegada. */
let veusSabudes = false;

interface Pas { icona: NomIcona; text: string; explica: string; fes: () => void }
/** El que queda per fer, si queda res: instal·lar l'app, posar-hi la versió nova o tenir una veu sense connexió. */
function pasAra(ambVeus: boolean): Pas | null {
  const i = instal();
  if (i.nova) return { icona: 'refresh-cw', text: tr('Actualitza', 'Actualizar'), explica: tr('Hi ha una versió nova, ja baixada. El missatge es conserva.', 'Hay una versión nueva, ya descargada. El mensaje se conserva.'), fes: actualitza };
  if (!i.dins) return i.acabada ? null : { icona: 'download', text: tr('Instal·la', 'Instalar'), explica: tr('S’obre com una app i funciona sense connexió.', 'Se abre como una app y funciona sin conexión.'), fes: demana };
  if (ambVeus && !veuLocal()) return { icona: 'volume-2', text: tr('Afegeix una veu', 'Añadir una voz'), explica: tr(`Encara no hi ha cap veu en ${llengua()} per a quan no hi hagi connexió.`, `Todavía no hay ninguna voz en ${llengua()} para cuando no haya conexión.`), fes: obreMesVeus };
  return null;
}
/** Un sol botó, que només hi és mentre queda res per fer. */
export function botoInstal(): HTMLElement | null {
  if (!esWeb) return null;
  let pas: Pas | null = null, viu = false;
  const el = boto(null, '', () => pas?.fes(), { class: 'principal pas', hidden: true });
  const pinta = (): void => {
    if (viu && !el.isConnected) { deixa(); return; }
    const abans = pas?.text; pas = pasAra(veusSabudes); el.hidden = !pas;
    if (!pas) return;
    el.title = pas.explica;
    if (pas.text !== abans) el.replaceChildren(icona(pas.icona), h('span', { class: 'text' }, pas.text));
  };
  const fi = [quanCanviiInstal(pinta), quanCanviiLaVeu(pinta)], deixa = (): void => fi.forEach(f => f());
  pinta();
  // Els navegadors tarden una mica a dir quines veus tenen: abans no se sap si en falta cap.
  setTimeout(() => { viu = true; refrescaVeus(); void piper.llest.then(() => { veusSabudes = true; pinta(); }); }, 1500);
  return el;
}

/* ── Apartat dels ajustos ── */

export function seccioInstal(): { el: HTMLElement | null; deixa: () => void } {
  if (!esWeb) return { el: null, deixa: () => {} };
  const fila = (): HTMLElement => h('p', { class: 'estat-veu', role: 'status' }), app = fila(), plafons = fila(), veu = fila();
  const posa = (e: HTMLElement, text: string, com = ''): void => { if (e.textContent !== text) e.textContent = text; e.className = `estat-veu ${com}`; };
  const instalaB = boto('download', tr('Instal·la', 'Instalar'), demana, { class: 'suau' }), novaB = boto('refresh-cw', tr('Actualitza a la versió nova', 'Actualizar a la versión nueva'), actualitza, { class: 'principal' }), veusB = boto('volume-2', tr('Tria una veu sense connexió', 'Elegir una voz sin conexión'), obreMesVeus, { class: 'suau' });
  const pinta = (): void => {
    const i = instal(), v = veuLocal();
    posa(app, i.dins ? tr('App instal·lada en aquest dispositiu.', 'App instalada en este dispositivo.') : i.acabada ? tr('App instal·lada. Ja la pots obrir des de la seva icona.', 'App instalada. Ya puedes abrirla desde su icono.') : tr('App encara no instal·lada.', 'App todavía no instalada.'), i.dins || i.acabada ? '' : 'cap');
    posa(plafons, i.aPunt ? tr('Els plafons i tots els ajustos ja funcionen sense connexió.', 'Los tableros y todos los ajustes ya funcionan sin conexión.') : i.falla ? tr('No s’ha pogut desar l’app per fer-la servir sense connexió. Torna-la a obrir amb connexió.', 'No se ha podido guardar la app para usarla sin conexión. Vuelve a abrirla con conexión.') : tr('Desant l’app en aquest dispositiu…', 'Guardando la app en este dispositivo…'), i.aPunt ? '' : i.falla ? 'malament' : 'cap');
    posa(veu, v ? `${tr('Veu sense connexió en', 'Voz sin conexión en')} ${llengua()}: ${nomVeu(v)}, ${esPiper(v) ? tr('descarregada', 'descargada') : tr('del dispositiu', 'del dispositivo')}.` : tr(`Cap veu sense connexió en ${llengua()}.`, `Ninguna voz sin conexión en ${llengua()}.`), v ? '' : 'malament');
    instalaB.hidden = i.dins || i.acabada; novaB.hidden = !i.nova; veusB.hidden = !!v;
  };
  const fi = [quanCanviiInstal(pinta), quanCanviiLaVeu(pinta)]; pinta();
  return { el: seccio(tr('Instal·lació i ús sense connexió', 'Instalación y uso sin conexión'), app, plafons, veu, h('div', { class: 'accions' }, novaB, instalaB, veusB)), deixa: () => fi.forEach(f => f()) };
}
