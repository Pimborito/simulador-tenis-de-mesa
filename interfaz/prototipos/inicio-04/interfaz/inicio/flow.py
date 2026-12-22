import os
from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 for w,h in [(390,844),(1280,800),(320,704),(920,675)]:
  u=w<500
  t=b.new_page(viewport=dict(width=w,height=h),is_mobile=u,has_touch=u)
  t.set_default_timeout(5000)
  t.on('pageerror',lambda e:print(e))
  t.goto(pathlib.Path('Inicio-04.html').resolve().as_uri())
  def wait():t.wait_for_selector('[data-ready]');t.wait_for_selector('#load:empty',state='attached');t.evaluate('document.fonts.ready');t.wait_for_timeout(250)
  wait()
  def snap(name):
   t.wait_for_timeout(110);t.screenshot(path=f'{w}{name}.png')
   assert t.evaluate('document.body.scrollWidth<=innerWidth')
  def click(a): 
   x=(t.locator('dialog') if t.locator('dialog[open]').count() else t).locator('[data-a="'+a+'"]:visible').first
   (x.tap if u else x.click)()
   t.wait_for_function('!document.body.classList.contains("busy")')
   if t.locator('#error').count():assert not t.locator('#error').inner_text(),t.locator('#error').inner_text()
  snap('')
  assert t.locator(".go").bounding_box()["y"]+t.locator(".go").bounding_box()["height"]<=h
  if w in (320,920):t.close();continue
  click('menu');snap('menu');click('perfil');click('close')
  click('dia:0');snap('day');assert t.locator('[data-a="slot:0"]').count()==0
  click('slot:1');click('choose:3');snap('edit')
  t.locator('input[type=checkbox]').nth(0).check();t.locator('input[type=checkbox]').nth(1).check()
  t.locator('input[value=fuerte]').check()
  click('apply');click('close');click('save');click('store')
  assert t.locator('#toast').inner_text()=='Partida guardada';print(w,'Guardada')
  t.reload();wait();click('save');click('load');click('dia:0');click('slot:1');click('choose:3')
  assert t.locator('input[type=checkbox]:checked').count()==2 and t.locator('input[value=fuerte]').is_checked()
  click('close');click('torneos');click('tor:0');click('signup:0');snap('tor');click('close')
  click('seguir');click('advance')
  for i in range(12):
   t.wait_for_timeout(290)
   print(t.locator('#title').inner_text())
   if t.locator('#title').inner_text()=='Resumen semanal':break
   if i==0:
    t.locator('[data-a="response:0"]').dblclick();t.wait_for_timeout(150);assert 'libro de pases' in t.locator('#title').inner_text().lower()
   else:click('response:0')
  snap('res');click('close');assert 'Semana 2' in t.locator('#fecha').text_content()
  click('plata');snap('money');click('close');snap('week');t.close()
 b.close()
