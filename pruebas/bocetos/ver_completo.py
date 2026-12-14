# Revisa un boceto ENTERO del diseño (no la vista previa recortada). Qué mira: dibuja el tablero al tamaño que dice su
# `.dc.html`, guarda la captura de página completa y avisa si algún texto cae debajo del ticker o fuera del tablero.
# Cómo se usa (hace falta Playwright y Chrome):
#   python3 pruebas/bocetos/ver_completo.py <carpeta con los .dc.html> PropE_Alumno 1280 1160 PropE_AlumnoCelu 390 844 ...
# (cada boceto va con su ancho y su alto, los de canvas.json). Qué tiene que dar: "OK" en cada uno; "DESBORDA" lista los
# textos tapados y hay que agrandar el alto del tablero (o acomodar la pantalla) y volver a revisar. Las capturas quedan
# en /tmp/completo_<boceto>.png: mirarlas enteras, el chequeo no detecta lo que se vea mal por otro motivo.
import os, re, sys, tempfile
from playwright.sync_api import sync_playwright

JS = """() => {
  const t = [...document.querySelectorAll('div')].find(e => /CIRCUITO/.test(e.textContent) && e.children.length <= 2 && e.getBoundingClientRect().height < 60);
  const tope = t ? t.getBoundingClientRect().top : innerHeight;
  const fuera = [];
  for (const e of document.querySelectorAll('div,span,a,button')) {
    if (e.children.length || !e.textContent.trim()) continue;
    if (t && t.contains(e)) continue;
    const r = e.getBoundingClientRect();
    if (r.bottom > tope + 1 || r.right > innerWidth + 1) fuera.push(e.textContent.trim().slice(0, 40) + ' (abajo ' + Math.round(r.bottom) + ' / tope ' + Math.round(tope) + ')');
  }
  return { alto: document.documentElement.scrollHeight, fuera };
}"""

carpeta, resto = sys.argv[1], sys.argv[2:]
pares = [(resto[i], int(resto[i + 1]), int(resto[i + 2])) for i in range(0, len(resto), 3)]
hubo_errores = False
with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
    chrome = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for nombre, ancho, alto in pares:
        fuente = open(os.path.join(carpeta, f'{nombre}.dc.html'), encoding='utf-8').read()
        css = re.search(r'<style>(.*?)</style>', fuente, re.S).group(1)
        cuerpo = re.search(r'<helmet>.*?</helmet>(.*?)<script type="text/x-dc"', fuente, re.S).group(1)
        archivo = os.path.join(tmp, f'{nombre}.html')
        open(archivo, 'w', encoding='utf-8').write(f'<style>{css}</style>{cuerpo}')
        pagina = chrome.new_page(viewport={'width': ancho, 'height': alto})
        pagina.goto(f'file://{archivo}'); pagina.wait_for_timeout(500)
        r = pagina.evaluate(JS)
        pagina.screenshot(path=f'/tmp/completo_{nombre}.png', full_page=True)
        bien = not r['fuera'] and r['alto'] <= alto
        hubo_errores |= not bien
        print(nombre, ancho, alto, '->', 'OK' if bien else 'DESBORDA', r['fuera'][:6], 'alto de la página', r['alto'])
sys.exit(1 if hubo_errores else 0)
