# Keryx Assist

Els plafons alfabètics per imprimir de la [UTAC](https://www.utac.cat/descarregues/plafons-alfabetics/) com a teclat tàctil per
a l'**interlocutor**. És el mateix que es fa amb el paper: la persona mira el plafó i indica, per encercament o amb la mirada;
l'interlocutor toca la tauleta i el missatge s'escriu a dalt, en lloc d'apuntar-lo en una pissarra.

L'app no té cap mètode d'accés: tot ho toca sempre l'interlocutor, que no té dificultats motrius.

Prototip 0.3: 11 plafons de lletres. Els tres de frases i el Speakbook es veuen a l'inici però encara no escriuen. El plafó
QWERTY no hi és perquè és d'indicació directa.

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

Els botons de fora del plafó són petits i es poden triar, i fer més grans, als ajustos (`src/botons.ts`). La **pantalla completa** només deixa el plafó i una tecla per sortir-ne, que no tapa cap lletra.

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
npm run test:pantalla  # l'app en un navegador real, a 13 mides de pantalla
# per parts, i a la vegada: node tests/pantalla.mjs escriu | aspecte | moviment | completa | mides
```

Les claus d'emmagatzematge comencen per `assist.`. Si s'hi afegeix una memòria cau fora de línia, el nom no pot començar
per `keryx-`: el service worker de Keryx esborra les que comencen així al mateix domini.

## Llicències

Codi: GPL-3.0-or-later, amb parts adaptades d'UTAC Keryx i UTAC LECAA Docs. Plafons i fitxes (`src/plafons/`): CC BY-NC-SA 4.0,
© Unitat de Tècniques Augmentatives de Comunicació (UTAC). El full del Speakbook: CC BY-SA 4.0, basat en l'obra de Patrick Joyce.
Logotip i icona (`src/marca/`): kit de marca de Keryx Assist 1.0, UTAC. Icones: Lucide (ISC). Lletra: Atkinson Hyperlegible (OFL).
