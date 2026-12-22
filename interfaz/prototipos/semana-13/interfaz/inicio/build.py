from pathlib import Path as P
import base64, subprocess
def build(src,out):
 subprocess.run(['../../node_modules/.bin/esbuild',src,'--bundle','--format='+('iife' if out=='motor.js' else 'esm'),'--minify','--outfile='+out],check=True)
def enc(n):return base64.b64encode(P(n).read_bytes()).decode()
build('../../api/trabajador.js','motor.js')
build('inicio.js','main.js')
css=P('estilo.css').read_text().replace('__N__',enc('nunito.woff')).replace('__B__',enc('barlow-condensed.woff'))
js=P('main.js').read_text()
assert 'new URL("./trabajador.js",import.meta.url)' in js
js=js.replace('new URL("./trabajador.js",import.meta.url)','URL.createObjectURL(new Blob([Uint8Array.from(atob("'+enc('motor.js')+'"),c=>c.charCodeAt(0))],{type:"text/javascript"}))')
js=js.replace(')),{type:"module"}', '))')
assert 'import.meta' not in js
h=P('base.html').read_text().replace('__CSS__',css).replace('__GEO__',enc('jugador.gz')).replace('__JS__',js)
assets=''.join('<script type="application/octet-stream" id="'+key+'">'+enc(file+'.webp')+'</script>' for key,file in [('paperart','libreta'),('figuras','figuras'),*[(s,s) for s in ['deporte','ocio','salud','video','gestos','golpes']]])
h=h.replace('<body>','<body>'+assets)
P('Semana-13.html').write_text(h+'<!--'+''.join(P(x).read_text() for x in ['LICENCIA-THREE.txt','nunito.txt','barlow-condensed.txt'])+'-->')
