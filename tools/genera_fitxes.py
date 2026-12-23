#!/usr/bin/env python3
"""Treu el text de la fitxa d'ús de cada plafó (primera pàgina del PowerPoint) sense canviar-ne cap paraula.

Ús: python3 -I tools/genera_fitxes.py <carpeta plafons-alfabetics del repositori web-utac>
"""
import json, sys, zipfile
from pathlib import Path
import xml.etree.ElementTree as ET

A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
origen, arrel = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
FORA = {'plafo-qwerty'}            # és d'indicació directa: no forma part de l'app
fitxes = {}
for f in sorted(origen.glob('*.pptx')):
    if f.stem in FORA:
        continue
    slide = ET.fromstring(zipfile.ZipFile(f).read('ppt/slides/slide1.xml'))
    blocs = []
    for sp in slide.iter(P + 'sp'):
        ps = [''.join(t.text or '' for t in p.iter(A + 't')).strip() for p in sp.iter(A + 'p')]
        ps = [p for p in ps if p]
        if ps and len(''.join(ps)) > 1:
            blocs.append((sp.find(f'{P}nvSpPr/{P}cNvPr').get('name'), ps))
    textos = [ps for _, ps in blocs]
    titol = next(i for i, ps in enumerate(textos) if ps[0] == 'Com es fa servir')
    altres = next(i for i, ps in enumerate(textos) if ps[0].startswith('Altres maneres'))
    abans = next(i for i, ps in enumerate(textos) if ps[0].startswith('Abans de començar'))
    fitxes[f.stem] = {
        'etiqueta': textos[0][0], 'nom': textos[1][0], 'resum': ' '.join(textos[2]),
        'usos': [ps[0] for n, ps in blocs[3:titol] if n.startswith('Rounded')],
        'passos': [{'titol': ps[0], 'text': ' '.join(ps[1:])} for ps in textos[titol + 1:altres] if len(ps) > 1],
        'exemple': next((' '.join(ps) for ps in textos if ps[0].startswith('Exemple')), ''),
        'altres': ' '.join(textos[altres + 1]), 'abans': textos[abans + 1],
    }
(arrel / 'src/plafons/fitxes.json').write_text(json.dumps(fitxes, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
for k, v in fitxes.items():
    print(k, '|', v['etiqueta'], '|', v['nom'], '|', v['resum'], '|', v['usos'], '|', len(v['passos']))
