import os,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 t=b.new_page(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True)
 t.goto(pathlib.Path("Inicio-04.html").resolve().as_uri())
 t.wait_for_selector('#load:empty',state='attached')
 def frame():
  t.wait_for_timeout(1050);return t.evaluate('document.querySelector("canvas").toDataURL()')
 assert frame()!=frame()
 t.emulate_media(reduced_motion='reduce')
 assert frame()==frame()
 print('Movimiento activo y reducido comprobados')
 for zone in ['escobar','moron','berazategui']:
  t.set_content('<body></body>')
  t.goto('about:blank')
  t.set_content(pathlib.Path('Inicio-04.html').read_text().replace('zona:"berazategui",estilo:"atacante"','zona:"'+zone+'",estilo:"atacante"'))
  t.wait_for_selector('#load:empty',state='attached',timeout=10000)
  print(t.locator('.bio').inner_text())
  t.screenshot(path=zone+'.png')
 b.close()
