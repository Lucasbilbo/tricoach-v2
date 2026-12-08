#!/usr/bin/env python3
"""Genera un Reel vertical (MP4 1080x1920, sin música, ~25 s) por cada carrusel de carruseles.json,
a partir de las imágenes static/ig-<id>-<n>.jpg (ejecutar antes generar.py). Salida: static/ig-reel-<id>.mp4.
Sin audio con derechos: solo texto en pantalla (pista de audio silenciosa para que Instagram lo acepte).
Uso: python3 scripts/instagram/generar-reels.py   (necesita ffmpeg y Pillow)."""
import json, os, sys, subprocess, tempfile
from PIL import Image

RAIZ = os.path.join(os.path.dirname(__file__), '..', '..')
STATIC = os.path.join(RAIZ, 'static')
FONDO = (13, 13, 15)
W, H = 1080, 1920
FPS = 30
FUNDIDO = 0.4

def duracion(slide):
    # Portada y cierre cortas; las diapositivas con texto necesitan tiempo para leerse.
    if slide.get('tipo') in ('portada', 'cierre'):
        return 3.2
    palabras = len((slide.get('titulo', '') + ' ' + slide.get('texto', '')).split())
    return max(3.6, min(5.4, 1.8 + palabras * 0.19))

def fotograma(ruta_jpg, destino, portada=False):
    from PIL import ImageDraw
    img = Image.open(ruta_jpg).convert('RGB')
    d = ImageDraw.Draw(img)
    d.rectangle((0, img.height - 14, img.width, img.height), fill=FONDO)  # quita la barra naranja del carrusel
    if portada:
        d.rectangle((80, img.height - 170, 560, img.height - 80), fill=FONDO)  # quita «Desliza →»: en un Reel no se desliza
    lienzo = Image.new('RGB', (W, H), FONDO)
    d = ImageDraw.Draw(lienzo)
    lienzo.paste(img, (0, 150))  # más arriba del centro: la interfaz de Reels tapa la parte baja
    d.rectangle((0, H - 14, W, H), fill=(255, 107, 43))
    lienzo.save(destino, 'PNG')

def generar(c):
    n = len(c['slides'])
    salida = os.path.join(STATIC, f"ig-reel-{c['id']}.mp4")
    with tempfile.TemporaryDirectory() as tmp:
        entradas, filtros, tiempos = [], [], []
        for i, s in enumerate(c['slides'], 1):
            png = os.path.join(tmp, f'{i}.png')
            fotograma(os.path.join(STATIC, f"ig-{c['id']}-{i}.jpg"), png, portada=(s.get('tipo') == 'portada'))
            d = duracion(s) + (FUNDIDO if i < n else 0)
            tiempos.append(d)
            entradas += ['-loop', '1', '-t', f'{d:.2f}', '-framerate', str(FPS), '-i', png]
            filtros.append(f'[{i-1}:v]format=yuv420p,setsar=1[v{i-1}]')
        # Encadena con fundidos
        previo, acumulado = 'v0', tiempos[0]
        for i in range(1, n):
            siguiente = f'x{i}'
            filtros.append(f'[{previo}][v{i}]xfade=transition=fade:duration={FUNDIDO}:offset={acumulado - FUNDIDO:.2f}[{siguiente}]')
            acumulado += tiempos[i] - FUNDIDO
            previo = siguiente
        total = acumulado
        cmd = ['ffmpeg', '-y', '-loglevel', 'error', *entradas,
               '-f', 'lavfi', '-t', f'{total:.2f}', '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100',
               '-filter_complex', ';'.join(filtros), '-map', f'[{previo}]', '-map', f'{n}:a',
               '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-pix_fmt', 'yuv420p', '-r', str(FPS),
               '-c:a', 'aac', '-b:a', '32k', '-shortest', '-movflags', '+faststart', salida]
        subprocess.run(cmd, check=True)
    return salida, total

def main():
    with open(os.path.join(os.path.dirname(__file__), 'carruseles.json'), encoding='utf8') as fh:
        carruseles = json.load(fh)
    solo = sys.argv[1:]  # opcional: ids a regenerar (así no se reescriben los demás)
    for c in carruseles:
        if solo and c['id'] not in solo:
            continue
        ruta, total = generar(c)
        print(f"{c['id']}: {total:.1f} s, {os.path.getsize(ruta)/1e6:.1f} MB")

if __name__ == '__main__':
    main()
