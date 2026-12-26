"""python3 pasada.py <p|c> <archivo…>: abre cada partida en las pantallas de verdad, avanza la semana y anota lo que se traba, se sale, se corta o se lee mal."""
import sys, json, re
from playwright.sync_api import sync_playwright
B='http://localhost:8766'; P=B+'/interfaz/prototipos/'; f=sys.argv[1]; W,H=(1366,768) if f=='p' else (393,800)
REV=r'''()=>{const x=[];const ve=(e)=>{const c=e.getBoundingClientRect(),s=getComputedStyle(e);return c.width>1&&c.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>0.05};const desliza=(e)=>{for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll/.test(s.overflowY+s.overflowX)&&(p.scrollHeight>p.clientHeight+2||p.scrollWidth>p.clientWidth+2))return true}return false};
const modal=document.querySelector('.aviso-del-motor');const q=(e)=>(e.getAttribute('aria-label')||e.innerText||e.dataset.a||'').trim().replace(/\s+/g,' ').slice(0,50);
for(const e of document.querySelectorAll('button, a, input, select')){if(!ve(e)||e.disabled||(modal&&!modal.contains(e)))continue;const c=e.getBoundingClientRect();const mx=(c.left+c.right)/2,my=(c.top+c.bottom)/2;if(mx<0||my<0||mx>innerWidth||my>innerHeight){if(!desliza(e)&&!(document.scrollingElement.scrollHeight>innerHeight+4&&getComputedStyle(document.body).overflowY!=='hidden'))x.push('NO SE PUEDE TOCAR: '+q(e));continue}const t=document.elementFromPoint(mx,my);if(t&&t!==e&&!e.contains(t)&&!t.contains(e)&&!desliza(e))x.push('tapado: '+q(e)+' por '+(t.className?.baseVal??t.className)+'')}
const raiz=modal??document.body;const w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const t=n.textContent.trim();if(!t||!n.parentElement||!ve(n.parentElement)||/SCRIPT|STYLE/.test(n.parentElement.tagName))continue;if(/\b(null|undefined|NaN)\b|\{\w*\}|\[object/.test(t)||/\b[a-záéíóú]{2,}[A-Z][a-z]+\b/.test(t))x.push('texto raro: '+t.slice(0,80));const r=document.createRange();r.selectNodeContents(n);for(const c of r.getClientRects()){if(c.right>innerWidth+3&&c.left<innerWidth||c.left<-3&&c.right>0){if(!desliza(n.parentElement))x.push('texto cortado al costado: '+t.slice(0,60));break}}
const pa=n.parentElement,s=getComputedStyle(pa);if(s.overflowX==='hidden'&&pa.scrollWidth>pa.clientWidth+3&&!['inline'].includes(s.display))x.push('texto cortado: '+t.slice(0,60))}
for(const e of raiz.querySelectorAll('svg')){if(!ve(e)||e.closest('.pieza'))continue;const v=e.viewBox?.baseVal;if(!v?.width||e.getAttribute('preserveAspectRatio')!=='none')continue;const c=e.getBoundingClientRect(),k=(c.width/c.height)/(v.width/v.height);if(k>1.5||k<.67)x.push('dibujo aplastado: '+(e.parentElement.className?.baseVal??e.parentElement.className)+' '+c.width.toFixed(0)+'x'+c.height.toFixed(0))}
return [...new Set(x)]}'''
with sync_playwright() as p:
    n=p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for c in sys.argv[2:]:
        g=n.new_page(viewport={'width':W,'height':H}); sal={'archivo':c,'forma':f,'fallas':[],'avisos':[],'papelitos':[]}; g.on('pageerror',lambda e:sal['fallas'].append(['ERROR',str(e)[:200]])); g.on('response',lambda r:r.status>399 and 'favicon' not in r.url and sal['fallas'].append(['404',r.url[-80:]])); k=[0]
        try:
            g.route('**/vacia.html',lambda r:r.fulfill(body='<!doctype html>',content_type='text/html')); g.route('**/p.gz',lambda r:r.fulfill(path=f'/tmp/vida/partidas/{c}.gz'))
            g.goto(B+'/vacia.html'); g.evaluate('''async()=>{const {crearGuardado}=await import('/guardado/guardado.js');const {crearAlmacenIndexedDB}=await import('/guardado/almacen.js');const s=crearGuardado({almacen:crearAlmacenIndexedDB('una-vida-de-mesa-prototipos')});const x=await s.importar(new Uint8Array(await(await fetch('/p.gz')).arrayBuffer()));await s.guardarEn('manual1',x.partida??x)}''')
            def q(t=600): g.wait_for_function("!document.body.matches('.ocupado, .cargando')",timeout=60000); g.wait_for_timeout(t)
            def mirar(donde):
                k[0]+=1; g.screenshot(path=f'/tmp/vida/cap/{f}-{c}-{k[0]:02d}-{re.sub("[^a-z]","",donde)[:12]}.png'); sal['fallas']+=[[donde,x] for x in g.evaluate(REV)]
            clic=lambda s:g.locator(s).first.dispatch_event('click'); hay=lambda s:g.locator(s).count()>0
            g.goto(P+'juego-01/?pantalla=habitacion&vida=1'); g.wait_for_selector('.cosa.cuaderno',timeout=60000); q()
            for s in ('laptop','jugador','bandera','celular'):
                clic(f'.cosa.{s}'); g.wait_for_function(f"location.search.includes('pantalla={s}')",timeout=20000); q(1000); mirar(s)
                if s=='laptop': sal['laptop']=g.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,900)")
                g.go_back(); g.wait_for_selector('.cosa.cuaderno',timeout=20000); q(300)
            clic('.cosa.cuaderno'); g.wait_for_selector('[data-a=avanzar]',timeout=30000); q(1000); mirar('cuaderno'); clic('[data-a=avanzar]'); g.wait_for_timeout(1200); balance=False
            for i in range(120):
                if hay('.aviso-del-motor'):
                    g.wait_for_timeout(500); sal['avisos'].append(g.evaluate("(document.querySelector('.aviso-del-motor').className.replace('aviso-del-motor ','')+' | '+document.querySelector('.aviso-del-motor').innerText).replace(/\\s+/g,' ')")); mirar('aviso'); clic('.aviso-opciones button:last-child'); g.wait_for_timeout(900); continue
                if hay('[data-a=seguir]'):
                    if not balance: g.wait_for_timeout(1500); balance=True; sal['papelitos']=g.evaluate("[...document.querySelectorAll('[data-a^=\"torneo:\"]')].map(e=>e.innerText.replace(/\\s+/g,' '))"); sal['balance']=g.evaluate("document.body.innerText.replace(/\\s+/g,' ').slice(0,900)"); mirar('balance')
                    clic('[data-a=seguir]'); g.wait_for_timeout(1200); continue
                if hay('[data-a=verTodo]'): clic('[data-a=verTodo]')
                if 'habitacion' in g.evaluate('location.search') or 'pantalla' not in g.evaluate('location.search'): q(); mirar('alvolver'); break
                g.wait_for_timeout(350)
            else: sal['fallas'].append(['avance','NO TERMINA la semana'])
        except Exception as e: sal['fallas'].append(['PRUEBA',str(e)[:200]])
        print(json.dumps(sal,ensure_ascii=False),flush=True); g.close()
