/* Informació de l'app: els mateixos apartats i les mateixes traduccions que la «Informació de Keryx» (UTAC Keryx 0.8.3), adaptats a
   Keryx Assist. GPL-3.0-or-later. */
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
import { idioma, tr } from '../idioma';
import { MODELS } from '../motor/piper/cataleg';
import { PLAFONS } from '../plafons';
import { esWeb } from '../pwa';
import { dialeg, enllac, seccio } from './base';
import { dialegAjustos } from './dialegs';
import { dialegEnLinia } from './veus';

type Tros = Node | string;
const p = (...t: Tros[]): HTMLElement => h('p', {}, ...t), em = (t: string): HTMLElement => h('em', {}, t);
const CODI = 'https://github.com/utacub/keryx_assist', LECAA = 'https://github.com/utacub/lecaa_docs/tree/c1f870a65a35573ed66fc597834a7376269b9fae';

const INSTITUCIONS: { logo: string; mida: [number, number]; peu: string; url: string }[] = [
  { logo: utac, mida: [640, 367], peu: 'Unitat de Tècniques Augmentatives de Comunicació', url: 'https://www.utac.cat/' },
  { logo: ub, mida: [560, 169], peu: 'Universitat de Barcelona', url: 'https://web.ub.edu/' },
  { logo: fbg, mida: [720, 133], peu: 'Fundació Bosch i Gimpera', url: 'https://www.fbg.ub.edu/' },
  { logo: educacio, mida: [497, 100], peu: 'UTAC Educació · Departament d’Educació i Formació Professional', url: 'https://educacio.gencat.cat/' },
  { logo: dretsSocials, mida: [575, 100], peu: 'UTAC Sírius · Departament de Drets Socials i Inclusió', url: 'https://dretssocials.gencat.cat/' },
];

/** Per a què serveix, què és, de qui és i amb quina llicència, i on és. */
const eines = (): [string, string, string, string][] => [
  [tr('Plafons', 'Tableros'), tr('Plafons alfabètics', 'Tableros alfabéticos'), 'UTAC · CC BY-NC-SA 4.0', plafonsUtac()],
  [tr('Aplicació', 'Aplicación'), 'Claude', 'Anthropic', 'https://claude.ai'],
  [tr('Veus i opcions', 'Voces y opciones'), 'Keryx 0.7.4', 'UTAC · GPL 3.0', 'https://github.com/utacub/keryx'],
  [tr('Codi de veus', 'Código de voces'), 'LECAA Docs (c1f870a)', 'UTAC · GPL 3.0', LECAA],
  [tr('Veus per descarregar', 'Voces para descargar'), `Piper (${MODELS.map(m => m.titol).join(', ')})`, 'Rhasspy · Open Home Foundation', 'https://github.com/rhasspy/piper'],
  [tr('Motor de veu', 'Motor de voz'), 'ONNX Runtime Web 1.18.0', 'Microsoft · MIT', 'https://onnxruntime.ai'],
  [tr('Motor de veu', 'Motor de voz'), 'piper-wasm 1.0.0 · Piper phonemizer · eSpeak NG', 'Diffusion Studio · MIT · GPL 3.0', 'https://github.com/diffusionstudio/piper-wasm'],
  [tr('Tipografia', 'Tipografía'), 'Atkinson Hyperlegible', 'Braille Institute · OFL 1.1', 'https://www.brailleinstitute.org/freefont/'],
  [tr('Icones', 'Iconos'), 'Lucide', 'Lucide · ISC', 'https://lucide.dev'],
];
const plafonsUtac = (): string => tr('https://www.utac.cat/descarregues/plafons-alfabetics/', 'https://www.utac.cat/es/descarregues/plafons-alfabetics/');

const LLICENCIES: [string, string][] = [
  ['GNU GPL 3.0', gpl], ['ONNX Runtime · MIT', onnx], ['Piper phonemizer · MIT', phonemize], ['Atkinson Hyperlegible · OFL', ofl], ['Lucide · ISC', isc],
];

function referencies(): Tros[][] {
  const sd = tr('s. d.', 's. f.'), codi = tr('[Codi font]', '[Código fuente]'), consulta = (dia: number, ca: string, es: string): string => tr(`Consultat el ${dia} de ${ca} de 2026. `, `Consultado el ${dia} de ${es} de 2026. `);
  return [
    [tr('BJ Adaptaciones. (2007, 2 de novembre). ', 'BJ Adaptaciones. (2007, 2 de noviembre). '), em('BJ Hermes en el SIMO 2007'), '. El blog de Qinera. ', 'https://blog.qinera.com/baj-adaptaciones-y-toshiba-presentan-baj-hermes-en-el-simo-2007-los-dias-6-11-de-noviembre-de-2007/'],
    [`Britannica Editors. (${sd}). Kēryx. ${tr('A', 'En')} `, em('Encyclopaedia Britannica'), '. ', consulta(5, 'novembre', 'noviembre'), 'https://www.britannica.com/topic/keryx'],
    [`MDN contributors. (${sd}-a). `, em('SpeechSynthesisVoice: localService property'), '. MDN Web Docs. ', 'https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService'],
    [`MDN contributors. (${sd}-b). `, em('Window: localStorage property'), '. MDN Web Docs. ', 'https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage'],
    [tr('Microsoft. (2026, 22 de maig). ', 'Microsoft. (2026, 22 de mayo). '), em('ConfigureOnlineTextToSpeech'), '. Microsoft Learn. ', 'https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/configureonlinetexttospeech'],
    [`Theoi Project. (${sd}). `, em('Hermes family'), '. ', consulta(23, 'desembre', 'diciembre'), 'https://www.theoi.com/Olympios/HermesFamily.html'],
    [`UTAC. (${sd}). `, em(tr('Plafons alfabètics', 'Tableros alfabéticos')), '. ', consulta(23, 'desembre', 'diciembre'), plafonsUtac()],
    ['UTAC. (2026a). ', em('Keryx'), ` (${tr('versió', 'versión')} 0.7.4) ${codi}. GitHub. `, 'https://github.com/utacub/keryx'],
    ['UTAC. (2026b). ', em('LECAA Docs'), ` (c1f870a) ${codi}. GitHub. `, LECAA],
  ];
}

const curta = (url: string): string => url.replace(/^https:\/\/(www\.)?|\/$/g, '');
const dialegText = (titol: string, text: string): HTMLDialogElement => dialeg(titol, 'text-llicencia', h('pre', { lang: 'en', tabindex: 0 }, text.trim()));

export function dialegInformacio(): HTMLDialogElement {
  const punt = (ca: string, es: string): HTMLElement => h('li', {}, tr(ca, es));
  const d = dialeg(tr('Informació de Keryx Assist', 'Información de Keryx Assist'), 'informacio',
    h('img', { class: 'conjunt', src: conjunt, alt: 'UTAC Keryx Assist', width: 1600, height: 466 }),
    seccio('La idea',
      p(tr('Keryx Assist converteix els plafons alfabètics de la UTAC en un teclat per a l’interlocutor (UTAC, s. d.). La persona indica les lletres com ho faria amb el plafó de paper, amb encercament assistit o amb la mirada, i l’interlocutor les toca a la tauleta. El missatge es va escrivint, en lloc d’apuntar-lo en una pissarra, i es pot llegir en veu alta.',
        'Keryx Assist convierte los tableros alfabéticos de la UTAC en un teclado para el interlocutor (UTAC, s. f.). La persona indica las letras como lo haría con el tablero de papel, con barrido asistido o con la mirada, y el interlocutor las toca en la tableta. El mensaje se va escribiendo, en lugar de apuntarlo en una pizarra, y se puede leer en voz alta.')),
      p(tr('Cada plafó és el mateix full que es pot imprimir, sense les marques que només serveixen per preparar el paper.',
        'Cada tablero es la misma hoja que se puede imprimir, sin las marcas que solo sirven para preparar el papel. En los que están impresos en catalán, la tecla ESPAI es el espacio.'))),
    seccio(tr('Per què es diu Keryx', 'Por qué se llama Keryx'),
      p(tr('Keryx ve del grec ', 'Keryx viene del griego '), h('span', { lang: 'grc' }, 'κῆρυξ'), ' (', em('kēryx'), tr('), «herald»: el missatger públic que portava la paraula d’altri i tenia el dret de ser escoltat. El seu patró era Hermes, el missatger dels déus (Britannica Editors, s. d.). En el mite, Kēryx (Ceryx en llatí, Kèrix en català) és fill d’Hermes i fundador dels Kērykes, els heralds dels misteris d’Eleusis (Pausànies, 1.38.3, citat a Theoi Project, s. d.).',
        '), «heraldo»: el mensajero público que llevaba la palabra de otros y tenía derecho a ser escuchado. Su patrón era Hermes, el mensajero de los dioses (Britannica Editors, s. f.). En el mito, Kēryx (Ceryx en latín, Cérix en castellano) es hijo de Hermes y fundador de los Kērykes, los heraldos de los misterios de Eleusis (Pausanias, 1.38.3, citado en Theoi Project, s. f.).')),
      p(tr('El nom remet als comunicadors per escrit BJ Hermes (BJ Adaptaciones, 2007) i Hermes Mobile, de BJ-Adaptaciones. Keryx és doncs, d’alguna manera, hereu d’aquests i altres programaris, i en vol continuar la tasca ajudant a lliurar el missatge per la persona que no el pot expressar amb la parla. Keryx Assist n’és la versió per a l’interlocutor.',
        'El nombre remite a los comunicadores por escrito BJ Hermes (BJ Adaptaciones, 2007) y Hermes Mobile, de BJ-Adaptaciones. Keryx es, pues, de algún modo, heredero de estos y otros programas, y quiere continuar su labor ayudando a entregar el mensaje por la persona que no puede expresarlo con el habla. Keryx Assist es la versión para el interlocutor.'))),
    seccio(tr('Origen i institucions', 'Origen e instituciones'),
      p(tr('Keryx Assist s’ha creat des de la Unitat de Tècniques Augmentatives de Comunicació (UTAC), fent servir eines d’intel·ligència artificial, a partir de les veus i les opcions de Keryx (UTAC, 2026a) i de LECAA Docs (UTAC, 2026b).',
        'Keryx Assist se ha creado desde la Unitat de Tècniques Augmentatives de Comunicació (UTAC), utilizando herramientas de inteligencia artificial, a partir de las voces y las opciones de Keryx (UTAC, 2026a) y de LECAA Docs (UTAC, 2026b).')),
      p(tr('La UTAC és un equip de la Universitat de Barcelona i de la Fundació Bosch i Gimpera. Concreta la seva activitat a partir de dos serveis de la Generalitat de Catalunya: UTAC Educació, del Departament d’Educació i Formació Professional, i UTAC Sírius, del Departament de Drets Socials i Inclusió.',
        'La UTAC es un equipo de la Universitat de Barcelona y de la Fundació Bosch i Gimpera. Concreta su actividad a partir de dos servicios de la Generalitat de Catalunya: UTAC Educació, del Departament d’Educació i Formació Professional, y UTAC Sírius, del Departament de Drets Socials i Inclusió.')),
      h('div', { class: 'institucions' }, ...INSTITUCIONS.map(i => h('figure', {},
        h('a', { href: i.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': i.peu }, h('img', { src: i.logo, alt: '', width: i.mida[0], height: i.mida[1] })),
        h('figcaption', { lang: 'ca' }, i.peu))))),
    seccio(tr('Com començar', 'Cómo empezar'), h('ul', { class: 'punts' },
      punt('Tria un plafó a l’inici i toca la lletra que ha indicat la persona. El missatge surt a dalt.', 'Elige un tablero en el inicio y toca la letra que ha indicado la persona. El mensaje aparece arriba.'),
      punt('Als plafons de blocs, el primer toc fa gran el bloc i el segon escriu la lletra. Si el plafó té codi, el segon toc és el color o el número. Al codificat de dos dígits, toca els dos números.', 'En los tableros de bloques, el primer toque agranda el bloque y el segundo escribe la letra. Si el tablero tiene código, el segundo toque es el color o el número. En el codificado de dos dígitos, toca los dos números.'),
      punt('«Parla» llegeix el missatge. El text es conserva i pots continuar escrivint.', '«Hablar» lee el mensaje. El texto se conserva y puedes seguir escribiendo.'),
      punt('Si fas l’encercament amb el dit sobre la pantalla, posa un temps de premuda a Ajustos: un toc curt només assenyala, i la lletra s’escriu quan la mantens premuda.', 'Si haces el barrido con el dedo sobre la pantalla, pon un tiempo de pulsación en Ajustes: un toque corto solo señala, y la letra se escribe cuando la mantienes pulsada.'),
      punt('«Pantalla completa» deixa només el plafó i una tecla per sortir-ne.', '«Pantalla completa» deja solo el tablero y una tecla para salir.'),
      punt('«Ajuda d’aquest plafó» explica pas a pas com es fa servir cadascun.', '«Ayuda de este tablero» explica paso a paso cómo se usa cada uno.'),
      punt('A Ajustos pots triar quins botons es veuen i de quina mida, i com sona la veu.', 'En Ajustes puedes elegir qué botones se ven y de qué tamaño, y cómo suena la voz.'),
      punt('A dalt de l’inici pots posar l’app en català o en castellà. També canvia la llengua de la veu, i el missatge escrit no es tradueix.', 'Arriba, en el inicio, puedes poner la app en catalán o en castellano. También cambia el idioma de la voz, y el mensaje escrito no se traduce.'),
      esWeb && punt('Instal·lada, l’app s’obre des de la seva icona i funciona sense connexió. Descarrega-hi una veu per poder parlar sempre.', 'Instalada, la app se abre desde su icono y funciona sin conexión. Descarga una voz para poder hablar siempre.'))),
    seccio(tr('Veus en línia', 'Voces en línea'),
      p(tr('Pots seleccionar veus en línia a Ajustos → Veu. Microsoft Edge a Windows i macOS pot oferir les seves veus naturals a les aplicacions web, si estan disponibles i habilitades (Microsoft, 2026). Si es talla la connexió, parla una veu del dispositiu en la mateixa llengua, si n’hi ha cap.',
        'Puedes seleccionar voces en línea en Ajustes → Voz. Microsoft Edge en Windows y macOS puede ofrecer sus voces naturales a las aplicaciones web, si están disponibles y habilitadas (Microsoft, 2026). Si se corta la conexión, habla una voz del dispositivo en el mismo idioma, si la hay.')),
      h('div', { class: 'accions' }, boto('cloud', tr('Com fer servir les veus en línia', 'Cómo utilizar las voces en línea'), () => { dialegEnLinia(); }, { class: 'suau' }))),
    seccio(tr('Abast d’aquesta versió', 'Alcance de esta versión'),
      p(tr(`Inclou ${PLAFONS.length} plafons alfabètics, els pensats per a l’encercament assistit o per indicar amb la mirada; la veu del navegador i veus descarregables, en sis llengües; la lectura mentre s’escriu; el temps de premuda, i la pantalla completa. L’app és en català i en castellà.`,
        `Incluye ${PLAFONS.length} tableros alfabéticos, los pensados para el barrido asistido o para indicar con la mirada; la voz del navegador y voces descargables, en seis idiomas; la lectura mientras se escribe; el tiempo de pulsación, y la pantalla completa. La app está en catalán y en castellano.`)),
      p(tr('No s’ha validat clínicament ni amb persones usuàries. Cal provar l’app i la veu amb el dispositiu real abans de confiar-hi per a l’ús quotidià.', 'No se ha validado clínicamente ni con personas usuarias. Hay que probar la app y la voz con el dispositivo real antes de confiar en ellas para el uso cotidiano.'))),
    seccio(tr('Dades i connexió', 'Datos y conexión'),
      p(tr('L’app inclou el codi, els logotips, la lletra, les icones i els plafons. No inclou analítica. En descarregar una veu, es descarreguen el model i el motor de veu; després la síntesi Piper es fa al dispositiu, sense enviar-hi el missatge. Les veus en línia, si en tries una, envien el text al seu proveïdor. El navegador diu si cada veu és del dispositiu o en línia (MDN contributors, s. d.-a), però les del dispositiu s’han de provar de debò sense connexió.',
        'La app incluye el código, los logotipos, la tipografía, los iconos y los tableros. No incluye analítica. Al descargar una voz, se descargan el modelo y el motor de voz; después la síntesis Piper se realiza en el dispositivo, sin enviar el mensaje. Las voces en línea, si eliges una, envían el texto a su proveedor. El navegador indica si cada voz es del dispositivo o en línea (MDN contributors, s. f.-a), pero las del dispositivo deben probarse de verdad sin conexión.')),
      p(tr('Els ajustos i les veus descarregades es desen només en aquest navegador (MDN contributors, s. d.-b). El missatge s’esborra en tancar l’app.', 'Los ajustes y las voces descargadas se guardan solo en este navegador (MDN contributors, s. f.-b). El mensaje se borra al cerrar la app.'))),
    seccio(tr('Per a l’interlocutor', 'Para el interlocutor'), p(tr('Espera que la persona acabi el missatge i parla-hi directament. No acabis les seves frases sense permís i pregunta si no has entès el que volia dir. La persona decideix què comparteix.', 'Espera a que la persona termine el mensaje y habla directamente con ella. No acabes sus frases sin permiso y pregunta si no has entendido lo que quería decir. La persona decide qué comparte.'))),
    seccio(tr('Eines i recursos', 'Herramientas y recursos'), h('ul', { class: 'eines-usades' }, ...eines().map(([us, que, qui, url]) => h('li', {}, h('span', {}, us), h('div', {}, h('strong', {}, que), h('span', {}, qui), enllac(url, curta(url))))))),
    seccio(tr('Llicències', 'Licencias'),
      p(tr('Keryx Assist és programari lliure, amb la llicència GNU GPL 3.0 o posterior: es pot fer servir, estudiar, modificar i compartir, i les versions modificades s’han de compartir amb la mateixa llicència. ', 'Keryx Assist es software libre, con la licencia GNU GPL 3.0 o posterior: se puede usar, estudiar, modificar y compartir, y las versiones modificadas deben compartirse con la misma licencia. '), enllac(CODI, tr('Codi font', 'Código fuente')), ' · ', enllac('https://www.gnu.org/licenses/gpl-3.0.html', 'GNU GPL 3.0')),
      p(tr('Els plafons, les seves explicacions i els textos de l’ajuda tenen la llicència Creative Commons Reconeixement-NoComercial-CompartirIgual 4.0 Internacional. Els logotips són marques de la UTAC i de les altres institucions, i no hi estan inclosos. ', 'Los tableros, sus explicaciones y los textos de la ayuda tienen la licencia Creative Commons Reconocimiento-NoComercial-CompartirIgual 4.0 Internacional. Los logotipos son marcas de la UTAC y de las demás instituciones, y no están incluidos. '), enllac(tr('https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ca', 'https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es'), 'CC BY-NC-SA 4.0')),
      p(tr('Les veus descarregables tenen llicències pròpies:', 'Las voces descargables tienen licencias propias:')),
      h('ul', { class: 'punts' }, ...MODELS.map(m => h('li', {}, `${m.titol}: ${m.llicencia} `, enllac(m.urlLlicencia, tr('Llicència', 'Licencia'))))),
      p(tr('Text complet de les llicències:', 'Texto completo de las licencias:')),
      h('div', { class: 'accions' }, ...LLICENCIES.map(([nom, text]) => boto(null, nom, () => { dialegText(nom, text); }, { class: 'suau' })))),
    seccio(tr('Referències', 'Referencias'), h('ul', { class: 'referencies' }, ...referencies().map(r => h('li', {}, ...r.slice(0, -1), enllac(r.at(-1) as string, r.at(-1) as string))))),
    h('p', { class: 'nota versio' }, `UTAC Keryx Assist · ${tr('Versió', 'Versión')} ${__VERSIO__} · ${new Date(__DATA__).toLocaleDateString(idioma(), { dateStyle: 'long', timeZone: 'UTC' })}`));
  d.append(h('footer', {}, boto('settings', tr('Ajustos', 'Ajustes'), () => { d.close(); dialegAjustos(); }), boto(null, tr('Tanca', 'Cerrar'), () => d.close(), { class: 'principal' })));
  return d;
}
