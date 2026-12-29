"""Prueba de la pantalla del tipo de entrenador. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 prueba.py [carpeta para capturas]

En 8 tamaños y con los tres casos: las fichas, el detalle de los tres tipos y el comparador, sin errores de consola, textos cortados, encimados ni botones chicos, y que
los límites escritos sean los del motor (los tres del tipo, más altos). Cómo se llega y se sale en el juego lo mira `juego-01/prueba/entrenador.py`."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'perfil-01' / 'prueba'))
from revisar import REVISAR

URL = 'http://localhost:8766/interfaz/prototipos/tipo-01/index.html'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['comun', 'europa', 'entrenadora']
TIPOS = ['formador', 'estratega', 'conductor']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []


def esperar(que, bien):
    if not bien: print('MAL  ', que, flush=True); fallas.append(que)


with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for ancho, alto in TAMANOS:
        for caso in CASOS:
            aqui = f'{ancho}x{alto} {caso}'
            g = navegador.new_page(viewport={'width': ancho, 'height': alto}, reduced_motion='reduce')
            g.on('console', lambda m: fallas.append(f'consola: {m.text[:200]} {m.location.get("url", "")[-90:]}') if m.type == 'error' and 'favicon' not in m.location.get('url', '') else None)
            g.on('pageerror', lambda e: fallas.append(f'error: {e}'))
            g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('.tipo', timeout=90000); g.wait_for_selector('.boton-prueba'); g.wait_for_timeout(400)
            g.add_style_tag(content='.botones-prueba, .nota-prueba { display: none !important }')

            def tocar(que): g.locator(que).first.dispatch_event('click'); g.wait_for_timeout(150)

            def mirar(que):
                fallas.extend(f'{aqui} {que}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
                esperar(f'{aqui} {que}: no se corre de costado', g.locator('#escena').evaluate('x => x.scrollWidth <= x.clientWidth'))
                if capturas: g.screenshot(path=f'{capturas}/{aqui.replace(" ", "-")}-{que}.png')

            mirar('fichas')
            altos = []
            for tipo in TIPOS:
                tocar(f'[data-a="ver:{tipo}"]'); mirar(tipo)
                limites = [int(t.split()[-1]) for t in g.locator('.grupos .atributos small').all_inner_texts()]
                del_tipo = [int(t.split()[-1]) for t in g.locator('.grupos .suyo .atributos small').all_inner_texts()]
                esperar(f'{aqui} {tipo}: 9 límites y 3 más altos', len(limites) == 9 and len(del_tipo) == 3 and min(del_tipo) > 85 and sorted(limites)[:6] == [85] * 6)
                altos.append(del_tipo[0]); tocar('[data-a="ver:lista"]')
            esperar(f'{aqui}: uno llega a 97 (lo tuyo) y los otros a 93', sorted(altos) == [93, 93, 97])
            tocar('[data-a="ver:comparar"]'); mirar('comparar')
            esperar(f'{aqui}: el comparador tiene 9 filas y una columna con estrella', g.locator('.comparador tbody th[scope=row]').count() == 9 and g.locator('.comparador thead i').count() == 1)
            if caso == 'entrenadora': esperar(f'{aqui}: los nombres en femenino', 'formadora' in g.locator('.comparador thead').inner_text().lower())
            g.close()
        print(f'{ancho}x{alto} visto', flush=True)
    navegador.close()

print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} fallas'); sys.exit(bool(fallas))
