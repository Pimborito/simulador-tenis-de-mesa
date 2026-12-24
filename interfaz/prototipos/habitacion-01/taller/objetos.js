// Lo que le falta al cuarto de Inicio 04 para tener los seis objetos del menú. `foto.py` lo pega dentro de escena.js, antes de la cámara: usa sus piezas (box, cyl, oval, rod, shadow).
const ropero=group(room,'Placard',-2.03,0,1.36);ropero.rotation.y=pi/2
shadow(ropero,0,0,0,1.5,1.2,.9)
box(ropero,wood,0,.93,0,1.06,1.74,.56,.03);box(ropero,oak,0,1.82,0,1.14,.07,.62,.02);box(ropero,dark,0,.04,0,1,.09,.5)
for(const s of [-1,1]){box(ropero,oak,s*.256,.95,.286,.492,1.62,.034,.02);box(ropero,wood,s*.256,1.3,.306,.37,.76,.012,.01);box(ropero,wood,s*.256,.5,.306,.37,.54,.012,.01);box(ropero,oak,s*.256,1.3,.313,.33,.72,.01,.01);box(ropero,oak,s*.256,.5,.313,.33,.5,.01,.01);oval(ropero,gold,s*.05,.95,.325,.028)}
box(ropero,red,-.2,1.93,0,.42,.15,.34,.02);box(ropero,white,-.2,2.0,0,.44,.04,.36,.01)
const lata=group(room,'Lata',-.13,.696,-1.06)
cyl(lata,0xd9402f,0,.1,0,.088,.2);cyl(lata,white,0,.1,0,.0895,.07);for(const y of [.004,.198])cyl(lata,0xd8dde0,0,y,0,.093,.014);cyl(lata,dark,0,.206,0,.08,.004)
for(const [x,z,a] of [[-.02,.01,.2],[.03,-.02,-.35]])box(lata,0x7fb069,x,.235,z,.06,.12,.006,.002).rotation.set(0,a*2,a)
const album=group(room,'Álbum',-1.03,.55,-.12);album.rotation.y=.3
shadow(album,0,-.012,0,.95,.75,.6)
box(album,0xfff1d0,0,.034,0,.56,.05,.42,.01);box(album,0x781535,0,.064,0,.6,.016,.45,.008);box(album,0x781535,0,.006,0,.6,.016,.45,.008);box(album,0x781535,-.292,.035,0,.026,.072,.45,.01)
box(album,gold,.02,.0735,-.1,.36,.004,.07,.001);for(const x of [-.13,.02,.17])box(album,[0x4095c6,white,gold][Math.round((x+.13)/.15)],x,.0735,.07,.11,.004,.15,.001)
