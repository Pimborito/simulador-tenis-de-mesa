from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 t=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
 errs=[];t.on('pageerror',lambda e:errs.append(str(e)))
 t.goto(Path('Semana-13.html').resolve().as_uri());t.wait_for_selector('#load:empty',state='attached',timeout=45000)
 def click(a):t.locator('[data-a="'+a+'"]:visible').first.click();t.wait_for_timeout(150)
 click('seguir');click('advance')
 for i in range(15):
  if t.locator('.diario-vivo').count():break
  click('response:0')
 assert t.locator('.diario-vivo').count()
 t.wait_for_selector('.resumen-amplio',timeout=65000)
 text=t.locator('.resumen-amplio').inner_text();assert '4 sesiones realizadas' in text
 assert not errs,errs
 print('recorrido automático completo OK',flush=True)
 b.close()
