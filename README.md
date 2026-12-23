# Keryx Assistit

Els plafons alfabètics per imprimir de la [UTAC](https://www.utac.cat/descarregues/plafons-alfabetics/) com a teclat per a
l'**interlocutor**. La persona mira el plafó, igual que en paper; l'interlocutor hi toca les lletres que indica i el missatge
s'escriu a dalt, en lloc d'apuntar-lo en una pissarra.

Prototip 0.1: 11 plafons de lletres. Els tres de frases i el Speakbook es veuen a l'inici però encara no escriuen. El plafó
QWERTY no hi és perquè és d'indicació directa.

## Modes

| Mode | Què fa tocar el plafó |
|---|---|
| Teclat | Escriu la lletra. Amb un temps de premuda, tocar només assenyala i mantenir premut escriu. |
| Encercament | Assenyala la fila o el bloc i després la lletra. «Ha dit sí» (o mantenir premut) confirma cada pas. |
| Mirada | Primera i segona mirada. L'app troba la lletra i «Ha dit sí» l'escriu. |

## El plafó és el full imprès

- `tools/genera_plafons.py`: el dibuix surt del PDF (traços vectorials) i les zones que es toquen, del PowerPoint editable.
- `tools/genera_fitxes.py`: el text de l'ajuda surt de la fitxa de cada plafó, sense canvis.
- `tools/optimitza.mjs`: redueix els SVG. `tools/compara.mjs`: compara cada full amb el PDF original.

```sh
O=../web-utac/assets/docs/plafons-alfabetics
python3 -I tools/genera_plafons.py $O && python3 -I tools/genera_fitxes.py $O && node tools/optimitza.mjs
mkdir -p /tmp/compara && node tools/compara.mjs $O /tmp/compara
```

## Desenvolupament

```sh
npm install
npm run dev            # servidor local
npm test               # motor: caselles, modes, premuda, text, veus
npm run build          # dist/index.html, un sol fitxer
npm run test:pantalla  # l'app en un navegador real, a 13 mides de pantalla
```

Les claus d'emmagatzematge comencen per `assistit.`. Si s'hi afegeix una memòria cau fora de línia, el nom no pot començar
per `keryx-`: el service worker de Keryx esborra les que comencen així al mateix domini.

## Llicències

Codi: GPL-3.0-or-later, amb parts adaptades d'UTAC Keryx i UTAC LECAA Docs. Plafons i fitxes (`src/plafons/`): CC BY-NC-SA 4.0,
© Unitat de Tècniques Augmentatives de Comunicació (UTAC). El full del Speakbook: CC BY-SA 4.0, basat en l'obra de Patrick Joyce.
Icones: Lucide (ISC). Lletra: Atkinson Hyperlegible (OFL).
