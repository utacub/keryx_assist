/* Informació de l'app: els mateixos apartats que la «Informació de Keryx» (UTAC Keryx 0.8.3), adaptats a Keryx Assist. GPL-3.0-or-later. */
import gpl from '../../LICENSE?raw';
import ofl from '/node_modules/@fontsource/atkinson-hyperlegible/LICENSE?raw';
import isc from '/node_modules/lucide-static/LICENSE?raw';
import onnx from '../llicencies/onnxruntime.txt?raw';
import phonemize from '../llicencies/piper-phonemize.txt?raw';
import conjunt from '../marca/utac-keryx-assist.png';
import utac from '../marca/institucions/utac.webp';
import ub from '../marca/institucions/ub.webp';
import fbg from '../marca/institucions/fbg.webp';
import educacio from '../marca/institucions/educacio.webp';
import dretsSocials from '../marca/institucions/drets-socials.webp';
import { boto, h } from '../dom';
import { MODELS } from '../motor/piper/cataleg';
import { PLAFONS } from '../plafons';
import { esWeb } from '../pwa';
import { dialeg, enllac, seccio } from './base';
import { dialegAjustos } from './dialegs';
import { dialegEnLinia } from './veus';

type Tros = Node | string;
const p = (...t: Tros[]): HTMLElement => h('p', {}, ...t), em = (t: string): HTMLElement => h('em', {}, t);
const CODI = 'https://github.com/utacub/keryx_assist', PLAFONS_UTAC = 'https://www.utac.cat/descarregues/plafons-alfabetics/', LECAA = 'https://github.com/utacub/lecaa_docs/tree/c1f870a65a35573ed66fc597834a7376269b9fae';

const INSTITUCIONS: { logo: string; mida: [number, number]; peu: string; url: string }[] = [
  { logo: utac, mida: [640, 367], peu: 'Unitat de Tècniques Augmentatives de Comunicació', url: 'https://www.utac.cat/' },
  { logo: ub, mida: [560, 169], peu: 'Universitat de Barcelona', url: 'https://web.ub.edu/' },
  { logo: fbg, mida: [720, 133], peu: 'Fundació Bosch i Gimpera', url: 'https://www.fbg.ub.edu/' },
  { logo: educacio, mida: [497, 100], peu: 'UTAC Educació · Departament d’Educació i Formació Professional', url: 'https://educacio.gencat.cat/' },
  { logo: dretsSocials, mida: [575, 100], peu: 'UTAC Sírius · Departament de Drets Socials i Inclusió', url: 'https://dretssocials.gencat.cat/' },
];

/** Per a què serveix, què és, de qui és i amb quina llicència, i on és. */
const EINES: [string, string, string, string][] = [
  ['Plafons', 'Plafons alfabètics', 'UTAC · CC BY-NC-SA 4.0', PLAFONS_UTAC],
  ['Aplicació', 'Claude', 'Anthropic', 'https://claude.ai'],
  ['Veus i opcions', 'Keryx 0.7.4', 'UTAC · GPL 3.0', 'https://github.com/utacub/keryx'],
  ['Codi de veus', 'LECAA Docs (c1f870a)', 'UTAC · GPL 3.0', LECAA],
  ['Veus per descarregar', `Piper (${MODELS.map(m => m.titol).join(', ')})`, 'Rhasspy · Open Home Foundation', 'https://github.com/rhasspy/piper'],
  ['Motor de veu', 'ONNX Runtime Web 1.18.0', 'Microsoft · MIT', 'https://onnxruntime.ai'],
  ['Motor de veu', 'piper-wasm 1.0.0 · Piper phonemizer · eSpeak NG', 'Diffusion Studio · MIT · GPL 3.0', 'https://github.com/diffusionstudio/piper-wasm'],
  ['Tipografia', 'Atkinson Hyperlegible', 'Braille Institute · OFL 1.1', 'https://www.brailleinstitute.org/freefont/'],
  ['Icones', 'Lucide', 'Lucide · ISC', 'https://lucide.dev'],
];

const LLICENCIES: [string, string][] = [
  ['GNU GPL 3.0', gpl], ['ONNX Runtime · MIT', onnx], ['Piper phonemizer · MIT', phonemize], ['Atkinson Hyperlegible · OFL', ofl], ['Lucide · ISC', isc],
];

const REFERENCIES: Tros[][] = [
  ['BJ Adaptaciones. (2007, 2 de novembre). ', em('BJ Hermes en el SIMO 2007'), '. El blog de Qinera. ', 'https://blog.qinera.com/baj-adaptaciones-y-toshiba-presentan-baj-hermes-en-el-simo-2007-los-dias-6-11-de-noviembre-de-2007/'],
  ['Britannica Editors. (s. d.). Kēryx. A ', em('Encyclopaedia Britannica'), '. Consultat el 5 de novembre de 2026. ', 'https://www.britannica.com/topic/keryx'],
  ['MDN contributors. (s. d.-a). ', em('SpeechSynthesisVoice: localService property'), '. MDN Web Docs. ', 'https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService'],
  ['MDN contributors. (s. d.-b). ', em('Window: localStorage property'), '. MDN Web Docs. ', 'https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage'],
  ['Microsoft. (2026, 22 de maig). ', em('ConfigureOnlineTextToSpeech'), '. Microsoft Learn. ', 'https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/configureonlinetexttospeech'],
  ['Theoi Project. (s. d.). ', em('Hermes family'), '. Consultat el 23 de desembre de 2026. ', 'https://www.theoi.com/Olympios/HermesFamily.html'],
  ['UTAC. (s. d.). ', em('Plafons alfabètics'), '. Consultat el 23 de desembre de 2026. ', PLAFONS_UTAC],
  ['UTAC. (2026a). ', em('Keryx'), ' (versió 0.7.4) [Codi font]. GitHub. ', 'https://github.com/utacub/keryx'],
  ['UTAC. (2026b). ', em('LECAA Docs'), ' (c1f870a) [Codi font]. GitHub. ', LECAA],
];

const curta = (url: string): string => url.replace(/^https:\/\/(www\.)?|\/$/g, '');
const dialegText = (titol: string, text: string): HTMLDialogElement => dialeg(titol, 'text-llicencia', h('pre', { lang: 'en', tabindex: 0 }, text.trim()));

export function dialegInformacio(): HTMLDialogElement {
  const d = dialeg('Informació de Keryx Assist', 'informacio',
    h('img', { class: 'conjunt', src: conjunt, alt: 'UTAC Keryx Assist', width: 1600, height: 466 }),
    seccio('La idea',
      p('Keryx Assist converteix els plafons alfabètics de la UTAC en un teclat per a l’interlocutor (UTAC, s. d.). La persona indica les lletres com ho faria amb el plafó de paper, amb encercament assistit o amb la mirada, i l’interlocutor les toca a la tauleta. El missatge es va escrivint, en lloc d’apuntar-lo en una pissarra, i es pot llegir en veu alta.'),
      p('Cada plafó és el mateix full que es pot imprimir, sense les marques que només serveixen per preparar el paper.')),
    seccio('Per què es diu Keryx',
      p('Keryx ve del grec ', h('span', { lang: 'grc' }, 'κῆρυξ'), ' (', em('kēryx'), '), «herald»: el missatger públic que portava la paraula d’altri i tenia el dret de ser escoltat. El seu patró era Hermes, el missatger dels déus (Britannica Editors, s. d.). En el mite, Kēryx (Ceryx en llatí, Kèrix en català) és fill d’Hermes i fundador dels Kērykes, els heralds dels misteris d’Eleusis (Pausànies, 1.38.3, citat a Theoi Project, s. d.).'),
      p('El nom remet als comunicadors per escrit BJ Hermes (BJ Adaptaciones, 2007) i Hermes Mobile, de BJ-Adaptaciones. Keryx és doncs, d’alguna manera, hereu d’aquests i altres programaris, i en vol continuar la tasca ajudant a lliurar el missatge per la persona que no el pot expressar amb la parla. Keryx Assist n’és la versió per a l’interlocutor.')),
    seccio('Origen i institucions',
      p('Keryx Assist s’ha creat des de la Unitat de Tècniques Augmentatives de Comunicació (UTAC), fent servir eines d’intel·ligència artificial, a partir de les veus i les opcions de Keryx (UTAC, 2026a) i de LECAA Docs (UTAC, 2026b).'),
      p('La UTAC és un equip de la Universitat de Barcelona i de la Fundació Bosch i Gimpera. Concreta la seva activitat a partir de dos serveis de la Generalitat de Catalunya: UTAC Educació, del Departament d’Educació i Formació Professional, i UTAC Sírius, del Departament de Drets Socials i Inclusió.'),
      h('div', { class: 'institucions' }, ...INSTITUCIONS.map(i => h('figure', {},
        h('a', { href: i.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': i.peu }, h('img', { src: i.logo, alt: '', width: i.mida[0], height: i.mida[1] })),
        h('figcaption', {}, i.peu))))),
    seccio('Com començar', h('ul', { class: 'punts' },
      h('li', {}, 'Tria un plafó a l’inici i toca la lletra que ha indicat la persona. El missatge surt a dalt.'),
      h('li', {}, 'Als plafons de blocs, el primer toc fa gran el bloc i el segon escriu la lletra. Si el plafó té codi, el segon toc és el color o el número. Al codificat de dos dígits, toca els dos números.'),
      h('li', {}, '«Parla» llegeix el missatge. El text es conserva i pots continuar escrivint.'),
      h('li', {}, 'Si fas l’encercament amb el dit sobre la pantalla, posa un temps de premuda a Ajustos: un toc curt només assenyala, i la lletra s’escriu quan la mantens premuda.'),
      h('li', {}, '«Pantalla completa» deixa només el plafó i una tecla per sortir-ne.'),
      h('li', {}, '«Ajuda d’aquest plafó» explica pas a pas com es fa servir cadascun.'),
      h('li', {}, 'A Ajustos pots triar quins botons es veuen i de quina mida, i com sona la veu.'),
      esWeb && h('li', {}, 'Instal·lada, l’app s’obre des de la seva icona i funciona sense connexió. Descarrega-hi una veu per poder parlar sempre.'))),
    seccio('Veus en línia',
      p('Pots seleccionar veus en línia a Ajustos → Veu. Microsoft Edge a Windows i macOS pot oferir les seves veus naturals a les aplicacions web, si estan disponibles i habilitades (Microsoft, 2026). Si es talla la connexió, parla una veu del dispositiu en la mateixa llengua, si n’hi ha cap.'),
      h('div', { class: 'accions' }, boto('cloud', 'Com fer servir les veus en línia', () => { dialegEnLinia(); }, { class: 'suau' }))),
    seccio('Abast d’aquesta versió',
      p(`Inclou ${PLAFONS.length} plafons alfabètics, els pensats per a l’encercament assistit o per indicar amb la mirada; la veu del navegador i veus descarregables, en sis llengües; la lectura mentre s’escriu; el temps de premuda, i la pantalla completa. La interfície és en català.`),
      p('No s’ha validat clínicament ni amb persones usuàries. Cal provar l’app i la veu amb el dispositiu real abans de confiar-hi per a l’ús quotidià.')),
    seccio('Dades i connexió',
      p('L’app inclou el codi, els logotips, la lletra, les icones i els plafons. No inclou analítica. En descarregar una veu, es descarreguen el model i el motor de veu; després la síntesi Piper es fa al dispositiu, sense enviar-hi el missatge. Les veus en línia, si en tries una, envien el text al seu proveïdor. El navegador diu si cada veu és del dispositiu o en línia (MDN contributors, s. d.-a), però les del dispositiu s’han de provar de debò sense connexió.'),
      p('Els ajustos i les veus descarregades es desen només en aquest navegador (MDN contributors, s. d.-b). El missatge s’esborra en tancar l’app.')),
    seccio('Per a l’interlocutor', p('Espera que la persona acabi el missatge i parla-hi directament. No acabis les seves frases sense permís i pregunta si no has entès el que volia dir. La persona decideix què comparteix.')),
    seccio('Eines i recursos', h('ul', { class: 'eines-usades' }, ...EINES.map(([us, que, qui, url]) => h('li', {}, h('span', {}, us), h('div', {}, h('strong', {}, que), h('span', {}, qui), enllac(url, curta(url))))))),
    seccio('Llicències',
      p('Keryx Assist és programari lliure, amb la llicència GNU GPL 3.0 o posterior: es pot fer servir, estudiar, modificar i compartir, i les versions modificades s’han de compartir amb la mateixa llicència. ', enllac(CODI, 'Codi font'), ' · ', enllac('https://www.gnu.org/licenses/gpl-3.0.html', 'GNU GPL 3.0')),
      p('Els plafons, les seves explicacions i els textos de l’ajuda tenen la llicència Creative Commons Reconeixement-NoComercial-CompartirIgual 4.0 Internacional. Els logotips són marques de la UTAC i de les altres institucions, i no hi estan inclosos. ', enllac('https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ca', 'CC BY-NC-SA 4.0')),
      p('Les veus descarregables tenen llicències pròpies:'),
      h('ul', { class: 'punts' }, ...MODELS.map(m => h('li', {}, `${m.titol}: ${m.llicencia} `, enllac(m.urlLlicencia, 'Llicència')))),
      p('Text complet de les llicències:'),
      h('div', { class: 'accions' }, ...LLICENCIES.map(([nom, text]) => boto(null, nom, () => { dialegText(nom, text); }, { class: 'suau' })))),
    seccio('Referències', h('ul', { class: 'referencies' }, ...REFERENCIES.map(r => h('li', {}, ...r.slice(0, -1), enllac(r.at(-1) as string, r.at(-1) as string))))),
    h('p', { class: 'nota versio' }, `UTAC Keryx Assist · Versió ${__VERSIO__} · ${__DATA__}`));
  d.append(h('footer', {}, boto('settings', 'Ajustos', () => { d.close(); dialegAjustos(); }), boto(null, 'Tanca', () => d.close(), { class: 'principal' })));
  return d;
}
