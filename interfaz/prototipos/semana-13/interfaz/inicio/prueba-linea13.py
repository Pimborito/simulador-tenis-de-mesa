from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 for w,h in [(320,704),(390,844),(1280,800)]:
  t=b.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500)
  errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(Path('Semana-13.html').resolve().as_uri());t.wait_for_selector('#load:empty',state='attached',timeout=45000)
  def click(a):t.locator('[data-a="'+a+'"]:visible').first.click();t.wait_for_timeout(180)
  click('dia:0');assert t.locator('.stamp').count()==21
  labels=t.locator('.stamp').evaluate_all('(a)=>a.map(x=>x.getAttribute("aria-label"))')
  assert len([x for x in labels if 'Libre' in x])==0,labels
  t.screenshot(path=f'/tmp/semana13-{w}.png');click('close')
  click('seguir');click('advance')
  for _ in range(15):
   if t.locator('.diario-vivo').count():break
   click('response:0')
  assert t.locator('.diario-vivo').count()
  click('pausarec')
  if t.locator('.rec-resultado').inner_text()=='':click('mostrar')
  seen=[]
  for i in range(7):
   assert t.locator('.linea-semana .hoy').inner_text().lower().startswith(['lun','mar','mié','jue','vie','sáb','dom'][i])
   seen.append((t.locator('.diario-vivo h2').inner_text(),t.locator('.rec-resultado').inner_text()))
   assert t.locator('.rec-resultado').inner_text()
   if i==0:t.screenshot(path=f'/tmp/linea13-{w}.png')
   if i==1:t.screenshot(path=f'/tmp/actividad13-{w}.png')
   click('recorrido:'+str(i+1))
  assert t.locator('.avance-balance').count()
  vistos=[]
  for i in range(25):
   if t.locator('.resumen-amplio').count():break
   nombre=t.locator('.avance-nombre').inner_text()
   click('mostrar');valor=t.locator('.avance-valor').inner_text()
   assert valor!='…';vistos.append((nombre,valor))
   if i==0:t.screenshot(path=f'/tmp/mejora13-{w}.png')
   click('avancepaso')
  assert t.locator('.resumen-amplio').count(),vistos
  print('mejoras',w,vistos,flush=True)
  assert '4 sesiones realizadas' in t.locator('.resumen-amplio').inner_text()
  t.screenshot(path=f'/tmp/bal13-{w}.png')
  print(w,seen,flush=True)
  assert not errors,errors
  t.close()
 b.close()
