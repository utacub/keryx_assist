/* Instal·lar l'app i saber què hi funciona sense connexió. Només surt a la versió web. */
import { boto, h, icona, type NomIcona } from '../dom';
import { ajustos, canvia } from '../ajustos';
import { actualitza, esWeb, instal, instala, quanCanviiInstal } from '../pwa';
import { piper, quanCanviiLaVeu, refrescaVeus, veuLocal } from '../motor/parla';
import { esPiper, nomVeu } from '../motor/veu';
import { LLENGUES } from '../motor/text-keryx';
import { dialeg, seccio } from './base';
import { obreMesVeus } from './veus';

const llengua = (): string => LLENGUES[ajustos.llengua].nom.toLowerCase();

/* ── Com s'instal·la a cada sistema, amb el d'ara a dalt ── */

type Sistema = 'apple' | 'android' | 'ordinador' | 'mac';
function sistema(): Sistema {
  const u = navigator.userAgent;
  if (/iPhone|iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'apple';
  return /Android/.test(u) ? 'android' : /Macintosh/.test(u) && !/Chrome\//.test(u) ? 'mac' : 'ordinador';
}
const PASSOS: Record<Sistema, () => HTMLElement> = {
  apple: () => seccio('iPad i iPhone', h('ol', { class: 'passos' },
    h('li', {}, 'Obre aquesta pàgina amb Safari i toca «Comparteix».'),
    h('li', {}, 'Tria «Afegir a la pantalla d’inici». Si hi surt l’opció d’obrir-la com a app web, deixa-la activada.'),
    h('li', {}, 'Obre-la des de la icona, la primera vegada amb connexió, i descarrega-hi la veu.')),
    h('p', { class: 'nota' }, 'L’app instal·lada no comparteix les dades amb Safari: les veus i els ajustos d’aquí no hi passen.')),
  android: () => seccio('Android', h('ol', { class: 'passos' }, h('li', {}, 'Obre aquesta pàgina amb Chrome i toca el menú ⋮.'), h('li', {}, 'Tria «Instal·la l’aplicació» o «Afegeix a la pantalla d’inici».'))),
  ordinador: () => seccio('Windows, amb Edge o Chrome', 
    h('p', {}, 'Edge: obre el menú ··· i tria Més eines → Aplicacions → Instal·la aquest lloc com a aplicació.'),
    h('p', {}, 'Chrome: prem la icona d’instal·lar que surt a la barra d’adreces.'),
    h('p', { class: 'nota' }, 'Instal·lada amb Edge, l’app també pot fer servir les veus en línia de Microsoft quan hi ha connexió.')),
  mac: () => seccio('Mac, amb Safari', h('p', {}, 'Obre el menú Fitxer i tria «Afegir al Dock».')),
};
function dialegPassos(): void {
  const ara = sistema(), ordre = [ara, ...(Object.keys(PASSOS) as Sistema[]).filter(s => s !== ara)];
  dialeg('Instal·la Keryx Assist', 'veus', h('p', {}, 'S’instal·la des del navegador, sense cap botiga d’aplicacions.'), ...ordre.map(s => PASSOS[s]()),
    h('p', { class: 'nota' }, 'Els noms dels menús poden variar segons la versió del sistema i del navegador.'));
}
/** Si el navegador ho sap fer sol, ho demana. Si no, explica els passos. */
const demana = (): void => { if (instal().potDemanar) void instala(); else dialegPassos(); };

/* ── Franja de l'inici ── */

interface Franja { clau: string; icona: NomIcona; titol: string; text: string; boto: string; fes: () => void; amaga?: 'avisInstal' | 'avisVeu' }
function franjaAra(ambVeus: boolean): Franja | null {
  const i = instal();
  if (i.nova) return { clau: 'nova', icona: 'refresh-cw', titol: 'Hi ha una versió nova', text: 'Ja és baixada. El missatge es conserva.', boto: 'Actualitza', fes: actualitza };
  if (!i.dins) return i.acabada || !ajustos.avisInstal ? null : { clau: 'instal', icona: 'download', titol: 'Instal·la Keryx Assist', text: 'S’obre com una app i funciona sense connexió.', boto: 'Instal·la', fes: demana, amaga: 'avisInstal' };
  if (ambVeus && ajustos.avisVeu && !veuLocal()) return { clau: `veu-${ajustos.llengua}`, icona: 'volume-2', titol: 'Falta una veu per a quan no hi hagi connexió', text: `Encara no n’hi ha cap en ${llengua()} en aquest dispositiu.`, boto: 'Tria-la', fes: obreMesVeus, amaga: 'avisVeu' };
  return null;
}
/** Un sol avís a l'inici, i només si hi ha res a fer. */
export function franja(): HTMLElement | null {
  if (!esWeb) return null;
  const el = h('aside', { class: 'franja', hidden: true }); let clau = '', ambVeus = false;
  const pinta = (): void => {
    if (viva && !el.isConnected) { deixa(); return; }
    const f = franjaAra(ambVeus);
    el.hidden = !f; if (!f || f.clau === clau) { clau = f?.clau ?? ''; return; }
    clau = f.clau;
    el.replaceChildren(icona(f.icona), h('div', { class: 'que' }, h('strong', {}, f.titol), h('span', {}, f.text)), boto(null, f.boto, f.fes, { class: 'principal' }),
      ...(f.amaga ? [boto('x', 'Amaga aquest avís', () => { canvia({ [f.amaga!]: false }); pinta(); }, { class: 'nomes-icona suau' })] : []));
  };
  let viva = false;
  const fi = [quanCanviiInstal(pinta), quanCanviiLaVeu(pinta)], deixa = (): void => fi.forEach(f => f());
  pinta();
  // Els navegadors tarden una mica a dir quines veus tenen: abans no se sap si en falta cap.
  setTimeout(() => { viva = true; refrescaVeus(); void piper.llest.then(() => { ambVeus = true; pinta(); }); }, 1500);
  return el;
}

/* ── Apartat dels ajustos ── */

export function seccioInstal(): { el: HTMLElement | null; deixa: () => void } {
  if (!esWeb) return { el: null, deixa: () => {} };
  const fila = (): HTMLElement => h('p', { class: 'estat-veu', role: 'status' }), app = fila(), plafons = fila(), veu = fila();
  const posa = (e: HTMLElement, text: string, com = ''): void => { if (e.textContent !== text) e.textContent = text; e.className = `estat-veu ${com}`; };
  const instalaB = boto('download', 'Instal·la', demana, { class: 'suau' }), novaB = boto('refresh-cw', 'Actualitza a la versió nova', actualitza, { class: 'principal' }), veusB = boto('volume-2', 'Tria una veu sense connexió', obreMesVeus, { class: 'suau' });
  const pinta = (): void => {
    const i = instal(), v = veuLocal();
    posa(app, i.dins ? 'App instal·lada en aquest dispositiu.' : i.acabada ? 'App instal·lada. Ja la pots obrir des de la seva icona.' : 'App encara no instal·lada.', i.dins || i.acabada ? '' : 'cap');
    posa(plafons, i.aPunt ? 'Els plafons i tots els ajustos ja funcionen sense connexió.' : i.falla ? 'No s’ha pogut desar l’app per fer-la servir sense connexió. Torna-la a obrir amb connexió.' : 'Desant l’app en aquest dispositiu…', i.aPunt ? '' : i.falla ? 'malament' : 'cap');
    posa(veu, v ? `Veu sense connexió en ${llengua()}: ${nomVeu(v)}, ${esPiper(v) ? 'descarregada' : 'del dispositiu'}.` : `Cap veu sense connexió en ${llengua()}.`, v ? '' : 'malament');
    instalaB.hidden = i.dins || i.acabada; novaB.hidden = !i.nova; veusB.hidden = !!v;
  };
  const fi = [quanCanviiInstal(pinta), quanCanviiLaVeu(pinta)]; pinta();
  return { el: seccio('Instal·lació i ús sense connexió', app, plafons, veu, h('div', { class: 'accions' }, novaB, instalaB, veusB)), deixa: () => fi.forEach(f => f()) };
}
