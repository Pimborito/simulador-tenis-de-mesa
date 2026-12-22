from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for reduce in [False,True]:
  t=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce' if reduce else 'no-preference')
  errores=[];t.on('pageerror',lambda e:errores.append(str(e)))
  t.goto(Path('Semana-13.html').resolve().as_uri());t.wait_for_selector('#load:empty',state='attached',timeout=45000)
  def click(a):t.locator('[data-a="'+a+'"]:visible').first.click();t.wait_for_timeout(150)
  click('seguir');click('advance')
  for i in range(20):
   if t.locator('.diario-vivo').count():break
   click('response:0')
  assert t.locator('.diario-vivo').count()
  if reduce:
   assert t.locator('[data-a=pausarec]').inner_text()=='Reproducir'
   assert t.locator('.rec-resultado').inner_text()!=''
  else:
   t.wait_for_timeout(1200)
   ancho=t.locator('.medidor-tramo').evaluate('(x)=>parseFloat(x.style.width)');assert ancho>0,ancho
   click('pausarec');a=t.locator('.medidor-tramo').evaluate('(x)=>parseFloat(x.style.width)')
   t.wait_for_timeout(750);bwidth=t.locator('.medidor-tramo').evaluate('(x)=>parseFloat(x.style.width)')
   assert abs(a-bwidth)<.1,(a,bwidth)
   click('mostrar');res=t.locator('.rec-resultado').inner_text();assert res
   t.wait_for_timeout(1500);assert t.locator('.rec-resultado').inner_text()==res
  click('recorrido:1')
  assert t.locator('.linea-semana .hoy').inner_text().lower()=='mar'
  click('balance');assert t.locator('.resumen-amplio').count()
  assert not errores,errores
  print('reducido',reduce,'OK',flush=True);t.close()
 b.close()
