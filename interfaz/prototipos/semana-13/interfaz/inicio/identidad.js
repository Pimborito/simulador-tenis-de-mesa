export const clubes=[
{id:'gtm',nombre:'Remanso',sigla:'REM',tipo:'Academia de tenis de mesa',zona:'Escobar',mesas:9,nivel:80,perfil:'Academia privada',texto:'Una garza blanca entre el sol y los juncos del Delta. Las ondas del río recorren la camiseta.',colores:['#074547','#34d2af','#ffe6a2','#fff6d9'],nombres:['Petróleo','Agua','Sol','Marfil']},
{id:'tmr',nombre:'Deportivo Berazategui',sigla:'CDB',tipo:'Club',zona:'Berazategui',mesas:8,nivel:77,perfil:'Institucional',texto:'La llama de un horno de vidrio recuerda el oficio de la ciudad. Una banda cruzada une los dos uniformes.',colores:['#781535','#ec4833','#ffb83c','#fff1d4'],nombres:['Bordó','Fuego','Ámbar','Crema']},
{id:'studio',nombre:'Corte Oeste',sigla:'CO',tipo:'Tenis de mesa',zona:'Morón',mesas:5,nivel:40,perfil:'Academia privada',texto:'Un vencejo en picada deja una estela de cortes diagonales. Las alas toman la forma de una C abierta.',colores:['#211d56','#7762ed','#cafa53','#f5f4ff'],nombres:['Índigo','Violeta','Lima','Nieve']}
]
const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
const circ=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
export function mark(i){
 const [a,b,c,d]=clubes[i].colores
 if(i===0)return circ(100,100,96,d)+circ(100,100,90,a)+circ(100,100,81,b)+circ(100,100,75,a)+circ(109,78,48,c)+path('M23 105Q54 82 93 103T177 104V124Q141 175 99 168T23 120Z',a)+path('M52 127Q79 101 112 87L96 76Q83 66 96 53Q106 44 119 51L132 63L154 68L125 74L111 65L129 87Q139 104 123 122Q85 113 52 127Z',d)+path('M124 60L159 69L129 72Z',b)+circ(112,57,3.7,a)+path('M43 128Q73 96 105 94Q92 115 70 121L114 111L106 119Z',b)+path('M36 133Q62 116 101 128T165 119Q150 149 107 138T36 133M56 149Q77 137 104 146T144 147Q130 165 98 155T56 149',b)+path('M44 118L33 77L49 94L52 76L63 101Z',b)
 if(i===1){
 const shape='M15 22L64 20L100 5L136 20L185 22V100Q185 159 100 197Q15 159 15 100Z'
 return path(shape,d)+'<g transform="translate(5 5) scale(.95)">'+path(shape,a)+'</g><g transform="translate(10 10) scale(.9)">'+path(shape,c)+'</g><g transform="translate(15 15) scale(.85)">'+path(shape,a)+'</g>'+path('M34 75L162 38L166 66L34 105ZM44 127L164 92L161 101L48 135Z',b)+path('M99 167C44 141 54 104 76 79L78 106C87 91 72 67 106 31C100 66 139 72 124 108Q142 98 139 78C163 125 130 152 99 167Z',a)+path('M99 161C44 135 64 104 70 99Q71 113 83 119C94 100 75 83 103 43C104 75 141 83 118 123Q136 114 141 99C148 133 119 152 99 161Z',c)+path('M99 160Q73 131 104 100Q103 119 118 129Q116 146 99 160Z',b)+circ(100,137,10,d)+circ(47,49,6,c)+circ(151,48,6,c)
 }
 return path('M9 74L111 12L198 38L164 136L78 193L5 151L27 108Z',d)+path('M16 77L112 19L190 43L158 132L77 186L13 148L34 107Z',a)+path('M20 147L56 109L149 57L92 49L29 92L36 75L108 29L178 48L154 105L83 161L62 155L124 112L54 142Z',b)+path('M9 100L121 62L87 94L180 62L131 114L111 113L68 147L80 118L32 128L63 110Z',d)+path('M91 96L154 77L124 102L109 100L82 120L93 106L56 118Z',c)+path('M83 164L155 117L150 129L80 177L58 163Z',c)+circ(130,91,4,a)
}
export const svg=(w,h,s)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">'+s+'</svg>'
export function motif(i,a,b,c){
 if(!i)return Array.from({length:15},(_,j)=>'<path transform="translate(0 '+(j*10)+')" d="M-10 21Q24 -2 61 17T128 20T212 3" fill="none" stroke="'+(j%6===0?c:b)+'" stroke-width="'+(j%6===0?2:6)+'"/>').join('')
 if(i===1)return path('M-20 125L220 -27V17L-20 169Z',b)+path('M-20 113L220 -39V-34L-20 118ZM-20 178L220 26V31L-20 183Z',c)
 return path('M0 16L65 0L20 44L107 4L29 79L158 20L74 113L200 48L200 84L58 143L83 101L0 131Z',b)+path('M0 95L87 46L44 91L149 31L98 82L199 30L198 41L68 110L101 73L0 121Z',c)
}
export function screen(i){
 const [a,b,c,d]=clubes[i].colores
 return svg(800,460,'<svg width="800" height="460" overflow="hidden">'+path('M0 0H800V460H0Z',a)+'<g opacity=".38" transform="scale(4)">'+motif(i,a,b,c)+'</g>'+circ(400,230,217,a)+'<g transform="translate(196 26) scale(2.04)">'+mark(i)+'</g></svg>')
}
export function jersey(i,away,prefix='j'){
 const [a,b,c,d]=clubes[i].colores,base=away?d:a,hi=away?a:b,third=away?b:c
 const cut='M68 13L93 6Q110 15 127 6L152 13L190 34L211 78L172 98L158 71L161 205Q110 217 59 205L62 71L48 98L9 78L30 34Z'
 const p=prefix+i+Number(away)
 return svg(220,224,`<defs><clipPath id="${p}">${path(cut,'white')}</clipPath>
 <linearGradient id="${p}s"><stop stop-color="#060b1c" stop-opacity=".45"/><stop offset=".22" stop-color="#fff" stop-opacity=".14"/><stop offset=".28" stop-color="#081221" stop-opacity=".26"/><stop offset=".36" stop-color="#fff" stop-opacity=".03"/><stop offset=".55" stop-color="#fff" stop-opacity=".11"/><stop offset=".7" stop-color="#06132b" stop-opacity=".1"/><stop offset=".79" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#08112c" stop-opacity=".4"/></linearGradient>
 <pattern id="${p}t" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".56" fill="#fff" opacity=".25"/></pattern></defs>
 <g clip-path="url(#${p})">${path(cut,base)}
 <g transform="translate(0 ${i===0?91:i===1?33:75}) scale(1.1)">${motif(i,base,hi,third)}</g>
 ${path('M0 0H73L58 73L46 100H0ZM147 0H220V104H173L162 74Z',hi)}
 ${path('M0 70L51 95L55 86L0 58ZM220 70L169 95L165 86L220 58Z',third)}
 ${path('M37 30L81 9H87L56 26L49 39ZM183 30L139 9H133L164 26L171 39Z',third)}
 ${path('M58 72L77 198L63 183ZM162 72L145 196L159 187Z','#0002')}
 ${path('M57 198Q110 209 164 198V201Q110 211 57 201Z',third)}
 ${path(cut,'url(#'+p+'s)')}${path(cut,'url(#'+p+'t)')}
 ${path('M85 3L110 13L135 3Q129 26 110 34Q91 26 85 3Z',third)}
 ${path('M91 4L110 8L129 4Q124 21 110 27Q94 19 91 4Z',a)}
 ${path('M85 9L97 25L84 36L79 14ZM135 9L123 25L136 36L141 14Z',hi)}
 <g transform="translate(121 42) scale(.134)">${mark(i)}</g>
 ${circ(82,52,4,third)}${path('M73 61L89 55L81 62Z',away?a:d)}
 </g>`)
}
export function banner(i){
 const [a,b,c,d]=clubes[i].colores
 return svg(200,400,path('M0 0H200V400H0Z',a)+path('M0 0H200V12H0ZM0 215L100 280L200 215V248L100 313L0 248Z',b)+path('M0 267L100 332L200 267V279L100 344L0 279ZM0 384H200V400H0Z',c)+'<g transform="translate(10 26) scale(.9)">'+mark(i)+'</g>')
}
