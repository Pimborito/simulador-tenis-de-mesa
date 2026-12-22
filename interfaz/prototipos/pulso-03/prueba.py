from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for w,h in [(320,704),(390,844),(1280,800)]:
  t=b.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500)
  t.goto(Path('entrega/Pulso-03.html').resolve().as_uri())
  for mode in ['malo','normal','inspirado']:
   t.locator('[data-mode='+mode+']').click()
   t.wait_for_function("parseFloat(document.querySelector('.fill').style.width)>69",timeout=3800)
   width=t.locator('.fill').evaluate('(e)=>parseFloat(e.style.width)')
   assert width>69,(mode,width)
   t.locator('.reveal').click()
   assert mode in t.locator('.result').inner_text().lower(),(mode,t.locator('.result').inner_text())
   t.wait_for_timeout(1200)
   assert mode in t.locator('.result').inner_text().lower()
  t.locator('[data-mode=malo]').click()
  t.wait_for_timeout(4700)
  assert 'malo' in t.locator('.result').inner_text().lower()
  t.screenshot(path=f'/tmp/pulso-{w}.png',full_page=True)
  assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print(w,'OK',flush=True);t.close()
 b.close()
