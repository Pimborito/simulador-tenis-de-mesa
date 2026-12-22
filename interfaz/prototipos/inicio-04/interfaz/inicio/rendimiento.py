import os,sys,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM","/tmp/chromium"),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
 for w,h in [(390,844),(1280,800)]:
  t=b.new_page(viewport=dict(width=w,height=h),is_mobile=w==390,has_touch=w==390)
  t.add_init_script("""window.__framesBench=[];var protoBench=WebGL2RenderingContext.prototype,__fenceBench=protoBench.fenceSync;protoBench.fenceSync=function(...a){__framesBench.push([performance.now(),this.drawingBufferWidth]);return __fenceBench.apply(this,a)}""")
  t.on("pageerror",lambda e:print(e)); t.on("console",lambda m:print(m.text[:130]) if m.type=="error" else None)
  t.goto(pathlib.Path(sys.argv[1]).resolve().as_uri());t.wait_for_timeout(2200);print(t.locator("body").inner_text()[:90]);t.wait_for_selector('#load:empty',state='attached')
  if t.locator('#fps').count():
   t.locator('[data-a="menu"]:visible').click()
   t.screenshot(path=f'menu{w}.png')
   t.locator('[data-a="fps"]').click()
  t.wait_for_timeout(2000)
  t.evaluate('__framesBench=[]');t.wait_for_timeout(6500)
  a=t.evaluate("__framesBench"); print(w,len(a),a[0],a[-1],round((len(a)-1)*1000/(a[-1][0]-a[0][0]),2),t.locator('#fps').all_inner_texts(),flush=True)
  if t.locator('#fps').count():
   t.screenshot(path=f'fps{w}.png')
   t.locator('[data-a="menu"]:visible').click();t.locator('[data-a="fps"]').click();assert not t.locator('#fps').is_visible()
  t.close()
 b.close()
