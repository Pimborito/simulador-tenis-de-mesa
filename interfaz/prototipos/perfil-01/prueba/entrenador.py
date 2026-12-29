"""Prueba del perfil del entrenador en Chrome. Con un servidor en la raíz del repo (python3 -m http.server 8766): python3 entrenador.py [carpeta para capturas]

En 8 tamaños con el ayudante y el principal, y en dos con todos los casos: las cuatro pestañas, un atributo abierto y dos temas elegidos, sin errores de consola,
textos cortados, encimados ni botones chicos. Una vez: que la pasantía, la barba y el estudio queden en la API, y en el juego, que se abra desde la oficina y el menú
y que se pueda pasar la semana con la pasantía y el estudio decididos."""
import sys
from playwright.sync_api import sync_playwright
from revisar import REVISAR

RAIZ = 'http://localhost:8766/interfaz/prototipos/'
URL = RAIZ + 'perfil-01/entrenador.html'
TAMANOS = [(320, 640), (360, 740), (393, 735), (393, 873), (844, 390), (1280, 720), (1366, 768), (1920, 1080)]
CASOS = ['problemas', 'principalConProblemas', 'meses', 'sinAlumnos', 'unAlumno', 'nombreLargo', 'dosRenglones', 'clubPropio', 'afuera', 'recibido']
PESTANAS = ['quien', 'atributos', 'pasantia', 'estudio']
capturas = sys.argv[1] if len(sys.argv) > 1 else None
fallas = []


def esperar(que, bien):
    print('bien ' if bien else 'MAL  ', que, flush=True)
    if not bien: fallas.append(que)


def quieta(g, ms=300):
    g.wait_for_function("!document.body.matches('.ocupado, .cargando')", timeout=90000, polling=100); g.wait_for_timeout(ms)


def tocar(g, que):
    g.locator(que).first.dispatch_event('click'); quieta(g)


def mirar(g, aqui):
    fallas.extend(f'{aqui}: {x}'.replace('\n', ' ') for x in g.evaluate(REVISAR))
    if capturas: g.screenshot(path=f'{capturas}/{aqui.replace(" ", "-")}.png')


def recorrer(g, aqui):
    donde = set()
    for pestana in PESTANAS:
        tocar(g, f'[data-a="abrir:{pestana}"]'); donde.add(round(g.locator('.pestanas').bounding_box()['y'])); mirar(g, f'{aqui} {pestana}')
    tocar(g, '[data-a="abrir:atributos"]'); tocar(g, '[data-a="detalle:ojo"]'); mirar(g, f'{aqui} atributo abierto'); tocar(g, '[data-a="detalle:ojo"]')
    tocar(g, '[data-a="abrir:pasantia"]')
    if g.locator('[data-a="tema:ojo"]').count(): tocar(g, '[data-a="tema:ojo"]'); tocar(g, '[data-a="tema:planificacion"]'); mirar(g, f'{aqui} dos temas')
    tocar(g, '[data-a="abrir:estudio"]')
    if g.locator('[data-a="elegirVida:estudio:medio"]:not([disabled])').count(): tocar(g, '[data-a="elegirVida:estudio:medio"]'); mirar(g, f'{aqui} estudio elegido')
    esperar(f'{aqui}: las pestañas no se mueven', len(donde) == 1)


with sync_playwright() as p:
    navegador = p.chromium.launch(executable_path='/usr/bin/google-chrome')

    def nueva(ancho, alto, quien):
        g = navegador.new_page(viewport={'width': ancho, 'height': alto}, reduced_motion='reduce')
        g.on('console', lambda m: fallas.append(f'{quien} consola: {m.text[:200]} {m.location.get("url", "")[-90:]}') if m.type == 'error' and 'favicon' not in m.location.get('url', '') and not m.location.get('url', '').endswith('-clases.webp') else None)
        g.on('pageerror', lambda e: fallas.append(f'{quien} error: {e}'))
        return g

    def abrir(ancho, alto, caso):
        g = nueva(ancho, alto, f'{ancho}x{alto} {caso}'); g.goto(f'{URL}?caso={caso}'); g.wait_for_selector('.pestanas', timeout=90000); g.wait_for_selector('.boton-prueba', timeout=90000); quieta(g, 500)
        return g

    for ancho, alto in TAMANOS:
        for caso in ('ayudante', 'principal'): g = abrir(ancho, alto, caso); recorrer(g, f'{caso} {ancho}x{alto}'); g.close()
    for ancho, alto in ((393, 735), (1366, 768)):
        for caso in CASOS: g = abrir(ancho, alto, caso); recorrer(g, f'{caso} {ancho}x{alto}'); g.close()
    g = abrir(320, 640, 'nombreLargo'); mirar(g, 'nombreLargo 320x640 quien'); g.close()

    g = abrir(393, 873, 'principal'); tocar(g, '[data-a="abrir:pasantia"]')
    esperar('sin elegir no se puede ir', g.locator('[data-a=irse]').is_disabled())
    for tema in ('banco', 'ojo', 'trato'): tocar(g, f'[data-a="tema:{tema}"]')
    esperar('el tercer tema reemplaza al primero', [g.locator(f'[data-a="tema:{t}"]').get_attribute('aria-pressed') for t in ('banco', 'ojo', 'trato')] == ['false', 'true', 'true'])
    tocar(g, '[data-a=irse]'); esperar('queda decidida la pasantía', 'te vas esta semana' in g.inner_text('.papel').lower() and 'Trato' in g.inner_text('.asi-quedaria'))
    tocar(g, '[data-a=quedarse]'); esperar('se puede arrepentir', g.locator('[data-a=irse]').count() == 1)
    tocar(g, '[data-a="abrir:estudio"]'); esperar('sin título dice por qué no trabaja', 'solo podés tener medio trabajo' in g.inner_text('.papel'))
    tocar(g, '[data-a="elegirVida:estudio:medio"]'); tocar(g, '[data-a="elegirVida:carrera:kinesiologia"]'); tocar(g, '[data-a=cambiarVida]')
    esperar('empieza a estudiar y queda', 'medio ritmo' in g.inner_text('.papel').lower() and g.locator('.asi-quedaria').count() == 0); g.close()
    g = abrir(393, 873, 'ayudante'); esperar('sin plata no se puede ir y dice por qué', (tocar(g, '[data-a="abrir:pasantia"]'), tocar(g, '[data-a="tema:banco"]'), g.locator('[data-a=irse]').is_disabled() and 'No te alcanza' in g.inner_text('.papel'))[2])
    tocar(g, '[data-a="abrir:quien"]'); tocar(g, '[data-a="barba:candado"]'); esperar('cambia la barba y queda', g.locator('[data-a="barba:candado"]').get_attribute('aria-pressed') == 'true'); g.close()
    g = abrir(393, 873, 'afuera'); tocar(g, '[data-a="abrir:pasantia"]'); esperar('afuera: dice cuánto le queda y no deja elegir', 'quedan 3 semanas' in g.inner_text('.papel') and g.locator('[data-a=irse]').count() == 0); g.close()

    # en el juego: se abre desde la oficina y el menú, y la semana pasa con la pasantía y el estudio decididos
    for ancho, alto in ((393, 735), (1366, 768)):
        aqui = f'juego {ancho}x{alto}'; g = nueva(ancho, alto, aqui); juego = RAIZ + 'juego-01/'
        g.goto(juego); g.wait_for_selector('.vida', timeout=120000); quieta(g)
        g.evaluate("""async () => { const { crearServicio } = await import(new URL('../comun/servicio.js', location.href)); const s = crearServicio(new URL('./trabajador.js', location.href)); await s.iniciar();
          await s.enviar('situacion', { cual: 'principal', semilla: 7, sexo: 'f', nombre: 'Dana Prueba' }); await s.enviar('guardar', { ranura: 'prueba' }); }""")
        def ir(pantalla): g.goto(f'{juego}?pantalla={pantalla}&vida=4'); g.wait_for_selector('.de-la-carga', state='detached', timeout=120000); quieta(g, 1500)
        ir('oficina'); tocar(g, '[data-a=jugador]'); g.wait_for_selector('.objeto.carnet', timeout=90000); quieta(g, 800); esperar(f'{aqui}: se abre desde la oficina', g.locator('[data-a="abrir:pasantia"]').count() == 1)
        tocar(g, '[data-a="abrir:pasantia"]'); tocar(g, '[data-a="tema:banco"]'); tocar(g, '[data-a=irse]')
        tocar(g, '[data-a="abrir:estudio"]'); tocar(g, '[data-a="elegirVida:estudio:medio"]'); tocar(g, '[data-a="elegirVida:carrera:administracion"]'); tocar(g, '[data-a=cambiarVida]')
        tocar(g, '[data-a=salir]'); g.wait_for_selector('.cosa.tablilla', timeout=90000); quieta(g)
        tocar(g, '[data-menu=abrir]'); tocar(g, '[data-menu="ir:perfilDeEntrenador"]'); g.wait_for_selector('.objeto.carnet', timeout=90000); quieta(g); esperar(f'{aqui}: se abre desde el menú', True)
        tocar(g, '[data-a=salir]'); g.wait_for_selector('.cosa.tablilla', timeout=90000); quieta(g)
        tocar(g, '[data-a=tablilla]'); g.wait_for_selector('[data-a=avanzar]', timeout=90000); quieta(g, 800)
        if capturas: g.screenshot(path=f'{capturas}/{aqui.replace(" ", "-")}-planilla.png')
        tocar(g, '[data-a=avanzar]'); g.wait_for_selector('[data-a=seguirSemana]', timeout=110000); quieta(g, 800)
        if capturas: g.screenshot(path=f'{capturas}/{aqui.replace(" ", "-")}-resumen.png')
        tocar(g, '[data-a=seguirSemana]'); quieta(g, 1500)
        ir('pizarra'); esperar(f'{aqui}: la pizarra abre estando afuera', g.locator('[data-a^="abrir:alumno"]').count() > 0)
        ir('perfilDeEntrenador'); tocar(g, '[data-a="abrir:pasantia"]'); esperar(f'{aqui}: la semana siguiente está de pasantía', 'estás de pasantía' in g.inner_text('.papel').lower()); mirar(g, f'{aqui} de pasantia'); g.close()
    navegador.close()

print('\n'.join(dict.fromkeys(fallas))); print(f'{len(set(fallas))} errores'); sys.exit(bool(fallas))
