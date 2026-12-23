#!/usr/bin/env python3
"""Genera les dades dels plafons a partir dels originals del web de la UTAC.

- L'aspecte surt del PDF imprès (pdftocairo -svg): traços vectorials idèntics al full.
- Les zones que es toquen (caselles, blocs, codis) surten del PowerPoint editable, que té
  cada casella com a forma separada i amb les mateixes coordenades.

Ús: python3 -I tools/genera_plafons.py <carpeta plafons-alfabetics del repositori web-utac>
Cal poppler-utils. Després: node tools/optimitza.mjs
"""
import json, re, subprocess, sys, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import xml.etree.ElementTree as ET

ORIGEN = Path(sys.argv[1])
ARREL = Path(__file__).resolve().parent.parent
FULLS = ARREL / 'src/plafons/fulls'
A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
AMPLE, ALT = 10692000, 7560000            # full A4 horitzontal, en EMU
UNITAT = 12700                             # EMU per punt: les coordenades de l'SVG del PDF

LLETRES = re.compile(r'^(?:[A-ZÇÑ0-9]|ESPAI|ESPACIO|ERROR|SÍ|NO)$')
COLORS = {'E0202B': 'vermell', '1C66D6': 'blau', 'FFE100': 'groc', '14803C': 'verd', 'FF9416': 'taronja', '111111': 'negre'}


def rect(x, y, w, h):
    return [round(v / UNITAT, 2) for v in (x, y, w, h)]


def unio(rs):
    x0, y0 = min(r[0] for r in rs), min(r[1] for r in rs)
    x1, y1 = max(r[0] + r[2] for r in rs), max(r[1] + r[3] for r in rs)
    return [round(v, 2) for v in (x0, y0, x1 - x0, y1 - y0)]


def dins(a, b, marge=2):
    return a[0] >= b[0] - marge and a[1] >= b[1] - marge and a[0] + a[2] <= b[0] + b[2] + marge and a[1] + a[3] <= b[1] + b[3] + marge


def llegeix(fitxer, pagina):
    """Llista de formes amb el grup que les conté."""
    z = zipfile.ZipFile(ORIGEN / f'{fitxer}.pptx')
    arrel = ET.fromstring(z.read(f'ppt/slides/slide{pagina}.xml'))
    formes, grups = [], []

    def camina(node, grup):
        for e in node:
            if e.tag == P + 'grpSp':
                grups.append(e.find(f'{P}nvGrpSpPr/{P}cNvPr').get('name'))
                camina(e, len(grups) - 1)
            elif e.tag == P + 'sp':
                x = e.find(f'{P}spPr/{A}xfrm')
                o, q = x.find(A + 'off'), x.find(A + 'ext')
                farcit = e.find(f'{P}spPr/{A}solidFill/{A}srgbClr')
                formes.append({
                    'forma': e.find(f'{P}spPr/{A}prstGeom').get('prst'),
                    'text': ''.join(t.text or '' for t in e.iter(A + 't')).strip(),
                    'r': rect(int(o.get('x')), int(o.get('y')), int(q.get('cx')), int(q.get('cy'))),
                    'color': farcit.get('val') if farcit is not None else None,
                    'grup': grup,
                })
    camina(arrel.find(f'{P}cSld/{P}spTree'), None)
    return formes, grups


def casella(f, g, codi=None):
    c = {'t': f['text'] if f['text'] != 'ESPACIO' else 'ESPAI', 'r': f['r'], 'g': g}
    if codi is not None:
        c['k'] = codi
    return c


def files(formes):
    """Agrupa caselles soltes per files, de dalt a baix i d'esquerra a dreta."""
    cs = [f for f in formes if f['forma'] == 'roundRect' and LLETRES.match(f['text'])]
    alt = {}
    for f in cs:
        alt.setdefault(round(f['r'][1]), []).append(f)
    caselles, grups = [], []
    for y in sorted(alt):
        fila = sorted(alt[y], key=lambda f: f['r'][0])
        caselles += [casella(f, len(grups)) for f in fila]
        grups.append({'r': unio([f['r'] for f in fila])})
    return caselles, grups


def blocs(formes, noms, codi=None):
    caselles, grups = [], []
    for i in range(len(noms)):
        seves = [f for f in formes if f['grup'] == i]
        lletres = [f for f in seves if f['forma'] == 'roundRect' and LLETRES.match(f['text'])]
        # Ordre de lectura: per files i d'esquerra a dreta.
        lletres.sort(key=lambda f: (round(f['r'][1]), f['r'][0]))
        for f in lletres:
            k = None
            if codi == 'color':
                k = COLORS[f['color']]
            elif codi == 'numero':
                k = next(p['text'] for p in seves if p['forma'] == 'rect' and dins(p['r'], f['r'], 6))
            caselles.append(casella(f, i, k))
        r = unio([f['r'] for f in lletres])
        marc = [f['r'] for f in formes if f['grup'] is None and not f['text'] and f['forma'] in ('rect', 'roundRect') and dins(r, f['r']) and f['r'][2] < 300]
        grups.append({'r': marc[0] if marc else r})
    return caselles, grups


def pagina(fitxer, n, mecanica):
    formes, noms = llegeix(fitxer, n)
    cap = {'full': f'{fitxer}-{n}'}
    if mecanica == 'files':
        cap['caselles'], cap['grups'] = files(formes)
    elif mecanica == 'blocs':
        cap['caselles'], cap['grups'] = blocs(formes, noms)
    elif mecanica == 'blocs-color':
        cap['caselles'], cap['grups'] = blocs(formes, noms, 'color')
        cap['codis'] = [{'k': COLORS[f['color']], 'r': f['r'], 'rodo': True} for f in formes if f['forma'] == 'ellipse']
        for c in cap['codis']:                       # E-Tran: el cercle és dins d'una peça
            for i, g in enumerate(cap['grups']):
                if dins(c['r'], g['r']):
                    c['g'] = i
    elif mecanica == 'blocs-numero':
        cap['caselles'], cap['grups'] = blocs(formes, noms, 'numero')
        fora = [f for f in formes if f['grup'] is None and re.fullmatch('[1-6]', f['text'])]
        if fora:
            cap['codis'] = [{'k': f['text'], 'r': f['r']} for f in fora]
        else:                                        # E-Tran: el número en negre és una casella del bloc
            cap['codis'] = [{'k': c['t'], 'r': c['r'], 'g': c['g']} for c in cap['caselles'] if c['t'] == str(c['g'] + 1)]
    elif mecanica == 'xifres':
        cs = []
        for i, nom in enumerate(noms):
            seves = [f for f in formes if f['grup'] == i]
            text = next(f for f in seves if LLETRES.match(f['text']) and f['forma'] == 'rect')
            codi = next(f for f in seves if re.fullmatch(r'\d\d', f['text']))
            base = next(f for f in seves if not f['text'])
            cs.append({'t': text['text'], 'r': base['r'], 'g': int(codi['text'][0]) - 1, 'k': codi['text']})
        cap['caselles'] = cs
        cap['grups'] = [{'r': unio([c['r'] for c in cs if c['g'] == g])} for g in range(6)]
        cap['codis'] = [{'k': f['text'], 'r': f['r']} for f in formes if f['grup'] is None and re.fullmatch('[1-6]', f['text'])]
    elif mecanica == 'pas1':
        cap['caselles'], cap['grups'] = blocs(formes, noms)
        for i, g in enumerate(cap['grups']):
            g['va'] = i + 1
        for f in formes:                             # ESPAI i ERROR, fora dels blocs
            if f['grup'] is None and f['text'] in ('ESPAI', 'ERROR'):
                cap['caselles'].append(casella(f, len(cap['grups'])))
                cap['grups'].append({'r': f['r']})
    elif mecanica == 'pas2':
        cs, _ = files(formes)
        for c in cs:
            c['g'] = 0
        cap['caselles'], cap['grups'] = cs, [{'r': unio([c['r'] for c in cs])}]
    return cap


# id, [(pàgina, mecànica)], pàgina de la vista de l'interlocutor
PLAFONS = [
    ('plafo-aeiou', [(2, 'files')], None),
    ('plafo-aeiou-numeros', [(2, 'files')], None),
    ('plafo-qwerty', [(2, 'files')], None),
    ('plafo-blocs', [(2, 'blocs')], None),
    ('plafo-blocs-numeros', [(2, 'blocs')], None),
    ('plafo-blocs-codi-color', [(2, 'blocs-color')], None),
    ('plafo-blocs-codi-numeric', [(2, 'blocs-numero')], None),
    ('plafo-codificat-dos-digits', [(2, 'xifres')], None),
    ('etran-codi-color', [(3, 'blocs-color')], (4, 'blocs-color')),
    ('etran-codi-numeric', [(3, 'blocs-numero')], (4, 'blocs-numero')),
    ('etran-per-passos', [(2, 'pas1')] + [(n, 'pas2') for n in range(3, 9)], None),
    ('etran-per-passos-color', [(2, 'pas1')] + [(n, 'pas2') for n in range(3, 9)], None),
]
NOMES_FULL = [('frases-codi-ulls-catala', 2), ('frases-codi-ulls-castella', 2), ('frases-predefinides', 2), ('speakbook-catala', 2)]


def main():
    FULLS.mkdir(parents=True, exist_ok=True)
    dades, fulls = {}, []
    for id_, pagines, darrere in PLAFONS:
        dades[id_] = {'pagines': [pagina(id_, n, m) for n, m in pagines]}
        fulls += [(id_, n) for n, _ in pagines]
        if darrere:
            dades[id_]['darrere'] = pagina(id_, *darrere)
            fulls.append((id_, darrere[0]))
    fulls += NOMES_FULL

    def dibuixa(f):
        id_, n = f
        subprocess.run(['pdftocairo', '-svg', '-f', str(n), '-l', str(n), str(ORIGEN / f'{id_}.pdf'), str(FULLS / f'{id_}-{n}.svg')], check=True)
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(dibuixa, fulls))
    (ARREL / 'src/plafons/dades.json').write_text(json.dumps(dades, ensure_ascii=False, separators=(',', ':')).replace('{"full"', '\n{"full"') + '\n', encoding='utf-8')
    for k, v in dades.items():
        p = v['pagines'][0]
        print(k, len(p['caselles']), 'caselles', len(p['grups']), 'grups', len(p.get('codis', [])), 'codis')


main()
