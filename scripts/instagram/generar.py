#!/usr/bin/env python3
"""Genera las imágenes (JPEG 1080x1350) de los carruseles de Instagram a partir de carruseles.json.
Salida: static/ig-<id>-<n>.jpg (build-static las publica en la raíz de getricoach.com).
Uso: python3 scripts/instagram/generar.py   (necesita Pillow y la fuente Inter)."""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.join(os.path.dirname(__file__), '..', '..')
W, H = 1080, 1350
FONDO, PANEL, NARANJA, BLANCO, GRIS = (13, 13, 15), (26, 26, 30), (255, 107, 43), (247, 248, 248), (170, 172, 178)
MARGEN = 90
FUENTES = {
    'bold': '/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',
    'semi': '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',
    'reg': '/usr/share/fonts/opentype/inter/Inter-Regular.otf',
}

def f(nombre, tam):
    return ImageFont.truetype(FUENTES[nombre], tam)

def ajustar(draw, texto, fuente, ancho):
    """Divide el texto en líneas que caben en `ancho` píxeles."""
    lineas, actual = [], ''
    for palabra in texto.replace('zona 2', 'zona\u00a02').split(' '):
        prueba = (actual + ' ' + palabra).strip()
        if draw.textlength(prueba, font=fuente) <= ancho:
            actual = prueba
        else:
            if actual: lineas.append(actual)
            actual = palabra
    if actual: lineas.append(actual)
    return lineas

def bloque(draw, x, y, texto, fuente, color, ancho, interlineado):
    for linea in ajustar(draw, texto, fuente, ancho):
        draw.text((x, y), linea, font=fuente, fill=color)
        y += interlineado
    return y

def marca(draw, n, total):
    draw.rounded_rectangle((MARGEN, 80, MARGEN + 16, 96), 4, fill=NARANJA)
    draw.text((MARGEN + 30, 72), 'TriCoach AI', font=f('semi', 30), fill=BLANCO)
    if total:
        t = f'{n}/{total}'
        draw.text((W - MARGEN - draw.textlength(t, font=f('reg', 28)), 76), t, font=f('reg', 28), fill=GRIS)
    draw.rectangle((0, H - 10, W, H), fill=NARANJA)

def diapositiva(s, n, total):
    img = Image.new('RGB', (W, H), FONDO)
    d = ImageDraw.Draw(img)
    ancho = W - 2 * MARGEN
    portada, cierre = s.get('tipo') == 'portada', s.get('tipo') == 'cierre'
    marca(d, n, None if portada else total)
    if portada:
        d.text((MARGEN, 430), s['kicker'], font=f('semi', 34), fill=NARANJA)
        y = bloque(d, MARGEN, 500, s['titulo'], f('bold', 118), BLANCO, ancho, 135)
        d.rectangle((MARGEN, y + 20, MARGEN + 120, y + 28), fill=NARANJA)
        bloque(d, MARGEN, y + 70, s['sub'], f('reg', 46), GRIS, ancho, 62)
        d.text((MARGEN, H - 150), 'Desliza →', font=f('semi', 34), fill=BLANCO)
    elif cierre:
        y = bloque(d, MARGEN, 380, s['titulo'], f('bold', 100), BLANCO, ancho, 118)
        y = bloque(d, MARGEN, y + 30, s['texto'], f('reg', 44), GRIS, ancho, 62)
        d.rounded_rectangle((MARGEN, y + 70, W - MARGEN, y + 190), 28, fill=NARANJA)
        d.text((MARGEN + 40, y + 108), s['enlace'], font=f('semi', 38), fill=(13, 13, 15))
        d.text((MARGEN, y + 240), 'Enlace en la bio', font=f('reg', 34), fill=GRIS)
    else:
        d.text((MARGEN, 260), s['kicker'], font=f('semi', 32), fill=NARANJA)
        y = bloque(d, MARGEN, 330, s['titulo'], f('bold', 84), BLANCO, ancho, 100)
        d.rounded_rectangle((MARGEN, y + 30, W - MARGEN, y + 40 + 0), 4, fill=PANEL)
        bloque(d, MARGEN, y + 90, s['texto'], f('reg', 50), (214, 216, 220), ancho, 76)
    return img

def main():
    with open(os.path.join(os.path.dirname(__file__), 'carruseles.json'), encoding='utf8') as fh:
        carruseles = json.load(fh)
    destino = os.path.join(RAIZ, 'static')
    solo = sys.argv[1:]  # opcional: ids a regenerar (así no se reescriben los demás)
    for c in carruseles:
        if solo and c['id'] not in solo:
            continue
        total = len(c['slides'])
        for i, s in enumerate(c['slides'], 1):
            ruta = os.path.join(destino, f"ig-{c['id']}-{i}.jpg")
            diapositiva(s, i, total).save(ruta, 'JPEG', quality=88, optimize=True)
        print(f"{c['id']}: {total} imágenes")

if __name__ == '__main__':
    main()
