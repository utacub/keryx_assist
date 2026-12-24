# Keryx Assist

Els plafons alfabètics per imprimir de la [UTAC](https://www.utac.cat/descarregues/plafons-alfabetics/) com a teclat tàctil per
a l'**interlocutor**. És el mateix que es fa amb el paper: la persona mira el plafó i indica, per encercament o amb la mirada;
l'interlocutor toca la tauleta i el missatge s'escriu a dalt, en lloc d'apuntar-lo en una pissarra.

L'app no té cap mètode d'accés: tot ho toca sempre l'interlocutor, que no té dificultats motrius.

Prototip 0.8, en català i en castellà: els 11 plafons de lletres pensats per a l'encercament o per a la mirada. El plafó QWERTY no hi és perquè és
d'indicació directa, i els de frases i el Speakbook s'han descartat.

## Què fa tocar el plafó

| Plafons | Primer toc | Segon toc |
|---|---|---|
| Per files (AEIOU) | Escriu la lletra | |
| De blocs, i E-Tran per passos | Obre el bloc | Escriu la lletra |
| De blocs i E-Tran amb codi | El bloc va al centre i els sis colors o números es queden al seu lloc | El color o el número escriu la lletra |
| Codificat de dos dígits | Primer número | Segon número: escriu la lletra |

El bloc obert és un 50 % més gran (`AUGMENT`, a `src/plafons/blocs.ts`). Tocar el paper en blanc torna a tots els blocs.

Als plafons amb codi només s'activen els codis, com en paper. Amb un temps de premuda (Ajustos), tocar només assenyala i cal
mantenir premut: serveix per fer l'encercament amb el dit sobre la pantalla.

Els botons de fora del plafó són petits i es poden triar, i fer més grans, als ajustos (`src/botons.ts`). La **pantalla completa** només deixa el plafó i una tecla per sortir-ne, que no tapa cap lletra. A l'iPad i a l'iPhone omple la finestra però no demana la pantalla completa del Safari, perquè s'acaba en lliscar el dit avall i posa una creu a sobre de la A; amb l'app instal·lada no hi ha barres.

## Moviment

El que s'ha tocat es mou i la resta s'esvaeix: res no apareix de cop (`src/ui/escena.ts`, `src/moviment.ts`). Tot fa servir la
mateixa corba, una molla sense rebot (`--molla`, a l'estil), i dura 420 ms. El moviment no bloqueja mai cap toc: les tecles ja
responen al full nou des del primer moment. Si el dispositiu demana menys moviment, els canvis són immediats.

## El plafó és el full imprès

- `tools/genera_plafons.py`: el dibuix surt del PDF (traços vectorials) i les zones que es toquen, del PowerPoint editable.
- `src/plafons/blocs.ts`: els blocs oberts són el mateix dibuix, retallat i ampliat.
- `tools/genera_fitxes.py`: el text de l'ajuda surt de la fitxa de cada plafó, sense canvis.
- `tools/optimitza.mjs`: redueix els SVG i en treu el que només serveix per preparar el paper (`tools/retall.mjs`): les línies
  de retall i les finestres dels E-Tran. És l'única diferència amb el full imprès.
- `tools/compara.mjs`: compara cada full amb el PDF original i comprova que no hi ha cap altra diferència.

```sh
O=../web-utac/assets/docs/plafons-alfabetics
python3 -I tools/genera_plafons.py $O && python3 -I tools/genera_fitxes.py $O && node tools/optimitza.mjs
mkdir -p /tmp/compara && node tools/compara.mjs $O /tmp/compara
```

## Desenvolupament

```sh
npm install
npm run dev            # servidor local
npm test               # motor: caselles, blocs, codis, premuda, text, veus
npm run build          # dist/index.html, un sol fitxer
npm run build:web      # dist-web/, la versió que es pot instal·lar
npm run test:pantalla  # l'app en un navegador real, a 13 mides de pantalla
# per parts, i a la vegada: node tests/pantalla.mjs escriu | aspecte | moviment | completa | mides
```

## Veus

Les mateixes opcions que UTAC Keryx 0.7.4, en sis llengües (català, castellà, basc, gallec, anglès i francès):

- **Piper**, dins l'app (`src/motor/piper/`). Es descarreguen una vegada, només quan es demana, es desen a IndexedDB
  (`assist-veus`) i després funcionen sense connexió. El motor ve de jsDelivr i les veus, de Hugging Face.
- **Del dispositiu** i **en línia**, amb la síntesi de veu del navegador (`src/motor/veu.ts`). Una veu en línia només es fa
  servir si es tria: el navegador envia el text al seu proveïdor.

Tot el que sona passa per `src/motor/parla.ts`. Les explicacions són a `src/ui/veus.ts`. Per descarregar veus, la pàgina on
s'obre l'app ha de deixar connectar amb aquests servidors: des d'un fitxer local es pot, i des del prototip de claude.ai, no.

```sh
npm run test:veus                   # veus simulades
VEUS=<carpeta> npm run test:veus    # també les de debò, amb els fitxers ja baixats
```

Quan la veu triada és en línia i no hi ha connexió, o falla, parla una veu local de la mateixa llengua (`suplent`, a
`parla.ts`): primer una de descarregada i, si no, una del dispositiu. La tria no canvia i la veu en línia torna sola. Mai al
revés: una veu local no se substitueix per una que envia el text.

## Versió web i instal·lació

`npm run build:web` munta el mateix fitxer amb el que cal perquè es pugui instal·lar (PWA): el manifest, les icones del kit de
marca i el service worker (`web/`). Cal servir-la per https.

- **Sense connexió**: el service worker desa l'app sencera el primer cop que s'obre. Les veus descarregades són a IndexedDB.
- **Versions noves**: es baixen al fons i no entren fins que es demana, amb el botó de l'inici, o fins que es tanca l'app. Mai
  enmig d'un missatge.
- `src/pwa.ts` sap si l'app és instal·lada i si ja es pot obrir sense connexió; `src/ui/instal.ts` ho ensenya a l'inici i als
  ajustos, amb els passos per a cada sistema. Al fitxer sol i al prototip de claude.ai no surt res d'això.
- A l'iPad, l'app instal·lada no comparteix les dades amb Safari: les veus s'han de descarregar des de l'app instal·lada.
- Les claus d'emmagatzematge comencen per `assist.` i les memòries, per `assist-`: utacub.github.io és el domini de més
  d'una app, i el service worker de Keryx esborra les memòries que comencen per `keryx-`. L'`id` del manifest és absolut
  perquè el sistema no la confongui amb les altres.

```sh
npm run build && npm run build:web && npm run test:web     # VEUS=<carpeta> també fa parlar una veu de debò sense connexió
sh tools/publica.sh                                        # munta la versió web i la puja a la branca `web`
```

La web surt de la branca `web`: a GitHub, Settings → Pages → Deploy from a branch → `web`, `/ (root)`. L'adreça és
https://utacub.github.io/keryx_assist/. Treballar a `main` no la canvia.

## Sistemes i navegadors

`tests/sistemes.mjs` obre la versió web i toca tota l'app (els 11 plafons, els botons, les finestres, el temps de premuda, sense
connexió, l'actualització i les veus) als navegadors de debò, en horitzontal i en vertical. Un sol guió parla amb tots amb el protocol
WebDriver, sense cap biblioteca; `tests/appium.mjs` i `tests/playwright.mjs` hi fan de pont on cal. `tests/installa.mjs` instal·la l'app
al sistema, la tanca i l'obre sense connexió.

Es fa córrer a mà, a GitHub: Actions → «Prova als sistemes» → Run workflow (`.github/workflows/sistemes.yml`). Desa una imatge de cada
pantalla. No es fa sola en cada canvi: triga i ocupa moltes màquines.

| Sistema | Navegadors | Com es prova |
|---|---|---|
| Windows 11 i Server 2022 | Edge, Chrome, Firefox; app instal·lada amb Edge i Chrome | Màquines Windows |
| macOS | Safari | Màquines Mac |
| iPadOS i iOS | Safari | Simuladors d'Apple, amb els tocs del sistema (Appium) |
| Android 14, 15 i 16 | Chrome | Tauletes i mòbils virtuals |
| ChromeOS | Chrome | El Chrome de Linux amb la pantalla tàctil, l'agent i les mides d'un Chromebook: no n'hi ha cap de virtual |
| Linux | Chrome, Edge, Firefox, WebKitGTK; app instal·lada amb Chrome i Edge | Ubuntu |

Navegadors més antics amb què s'ha provat: Chrome 104 (2022) i el motor de Safari 15.4 (2022), el dels iPads que ja no s'actualitzen. Els que no
entenen les consultes de contenidor (`@container`) reben les mateixes regles com a consultes de pantalla: les afegeix `vite.config.ts` en
muntar l'app. Si el navegador és encara més antic i l'app no arrenca, `index.html` ho diu en lloc de deixar la pantalla en blanc.

## Català i castellà

- El selector és a dalt de l'inici, amb les dues llengües a la vista. Com a UTAC Keryx, canviar-la canvia també la llengua de la veu i
  conserva el missatge. A Ajustos → Veu es pot triar una altra llengua per a la veu sense canviar l'app.
- Cada text va al costat de la seva traducció, `tr('català', 'castellà')` (`src/idioma.ts`), i es tria en dibuixar-lo: a les
  constants, amb un `get`. Les fitxes dels plafons són a `src/plafons/fitxes.json` i `fitxes-es.json`.
- Els textos que ja eren a Keryx porten la mateixa traducció que allà. Els plafons no es tradueixen: són els fulls impresos.
- `npm run test:idiomes` recorre tota l'app en les dues llengües i avisa de qualsevol text que hagi quedat per traduir.

## Llicències

Codi: GPL-3.0-or-later, amb parts adaptades d'UTAC Keryx i UTAC LECAA Docs. Plafons i fitxes (`src/plafons/`): CC BY-NC-SA 4.0,
© Unitat de Tècniques Augmentatives de Comunicació (UTAC).
Veus: Piper (Rhasspy, Open Home Foundation), ONNX Runtime Web 1.18.0 (MIT), piper-wasm 1.0.0 (Diffusion Studio, MIT) i eSpeak NG
(GPL-3.0); la llicència de cada veu és a `src/motor/piper/cataleg.ts`.
Logotip i icona (`src/marca/`): kit de marca de Keryx Assist 1.0, UTAC. Els logotips de les institucions (`src/marca/institucions/`)
són marques de cadascuna i no tenen cap llicència lliure. Icones: Lucide (ISC). Lletra: Atkinson Hyperlegible (OFL).
