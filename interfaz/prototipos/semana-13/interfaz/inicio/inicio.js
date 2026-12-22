import {crearServicio} from '../servicio.js'
import {ambientar} from './escena.js'
import {clubes,svg,mark} from './identidad.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],dlg=$('dialog'),srv=crearServicio()
const paths={
menu:'M3 5h18M3 12h14M3 19h18',close:'M5 5l14 14M5 19L19 5',back:'M15 4l-8 8 8 8',
save:'M4 3h13l4 4v14H3V3h1M7 3v6h9V3M7 21v-8h10v8',
plata:'M21 7H5a2 2 0 010-4h13v4M3 5v13a2 2 0 002 2h16V7M21 11h-5a2 2 0 000 4h5',
cal:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m3 0h.2M7 17h2m3 0h2',
energia:'M14 2L4 14h7l-1 8 10-13h-7z',animo:'M22 12A10 10 0 112 12a10 10 0 1120 0M8 14q4 6 8 0M9 9v1m6-1v1',
estres:'M2 12h5l3-9 4 18 3-9h5',cansancio:'M12 2C10 7 5 10 5 15a7 7 0 0014 0c0-5-5-8-7-13M9 15q0 2 2 3',
club:'M6 13C1 6 11-1 17 4s3 13-4 13L8 15zM7 14l-5 6 2 2 6-6M6 9l10 7M21 20a2 2 0 11-4 0 2 2 0 114 0',
fisico:'M7 12h10M3 8v8m18-8v8M6 5v14m12-14v14M1 12h2m18 0h2',
descanso:'M20 16A10 10 0 018 3a10 10 0 1012 13M15 3v6m-3-3h6',
libre:'M12 6v12M6 12h12',torneos:'M6 3h12v5c0 11-12 11-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10',
perfil:'M17 7a5 5 0 11-10 0 5 5 0 1110 0M3 21c0-9 18-9 18 0',
info:'M12 3a9 9 0 100 18 9 9 0 100-18M12 11v5m0-9v.3',edit:'M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4',
lock:'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3',ok:'M4 12l5 5L20 6',hobby:'M4 8q1-3 5-2h6q4-1 5 2l2 10q-1 4-6-2H8q-5 6-6 2zM6 11h4M8 9v4m7-1h.2m2-2h.2',
analisisVideo:'M3 4h18v16H3zM10 8l6 4-6 4z',noticias:'M4 17h16l-2-4V9a6 6 0 00-12 0v4zM10 20q2 3 4 0M12 2v1'}
const icon=(k,w=22)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[k]||paths.cal)+'"/></svg>'
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const row=(a,name,sub='',k='',end='')=>'<button class="row" data-a="'+a+'">'+(k?icon(k):'')+'<span>'+esc(name)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span><b class="end">'+esc(end)+'</b></button>'
const line=(l,r)=>'<div class="line"><span>'+esc(l)+'</span><b>'+esc(r)+'</b></div>'
const primary=(a,l)=>'<button data-a="'+a+'" class="primary">'+esc(l)+'</button>'
const send=async(tipo,args={})=>{let r=await srv.enviar({tipo,...args});if(!r.ok)throw Error(r.motivo);return r}
const view=async pantalla=>(await send('ver',{pantalla})).datos
let home,plan,ins,day=0,slot=1,busy=false,back='',locked=false,warn,timer,summary=[],sel,fr,prev
const ranura='semana-demo-13'
const display=(title,html,parent='',fixed=false,menu=false)=>{
 clearTimeout(playTimer);cancelAnimationFrame(pulsoRaf);dlg.classList.remove('planner','paper','recap');back=parent;locked=fixed;dlg.classList.toggle('menu',menu);$('#title').textContent=title;$('#content').innerHTML=html+'<p role="alert" id="error"></p>'
 $('#back').hidden=!parent;$('#close').hidden=fixed
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0;$('#title').tabIndex=-1;$('#title').focus({preventScroll:true})
}
function toast(t){clearTimeout(timer);$('#toast').textContent=t;timer=setTimeout(()=>$('#toast').textContent='',2500)}
function draw(){
 let {persona:p,estado:s}=home
 $('#fecha').innerHTML=icon('cal')+esc(home.fecha)
 $('#saldo').innerHTML=icon('plata')+esc(home.saldo)
 $('#persona').innerHTML='<div class="identity"><button class="name" data-a="perfil">'+esc(p.completo)+'</button><div class="level"><small>Niv.</small><span>'+home.nivel+'</span></div></div><div class="bio">'+'<b>'+esc(home.club)+'</b><span class="pc"> · </span>'+p.edad+' años · '+esc(p.estilo[0].toUpperCase()+p.estilo.slice(1))+'</div><div class="stats">'+[['energia','Energía','#ffd16c'],['animo','Ánimo','#69e6b7'],['cansancio','Cansancio','#85c9ff'],['estres','Estrés','#ff9783']].map(([k,l,c])=>'<div class="stat" style="--c:'+c+'">'+icon(k,19)+l+'<div class="meter"><i style="width:'+Math.min(100,Math.max(0,s[k]))+'%"></i></div><strong>'+s[k]+'</strong></div>').join('')+'</div>'
 let n=home.avisos[0]||home.consejosDelProfe[0]||home.competenciasDeLaSemana[0]
 const feature=(a,k,l,t)=>'<button class="feature" data-a="'+a+'">'+icon(k,25)+'<span><b>'+esc(l)+'</b><small>'+esc(t)+'</small></span></button>'
 $('#news').innerHTML='<div class="label">Esta semana</div>'+feature('noticias','noticias',n?.tipo==='libroPases'?'Libro de pases':n?.titulo||n?.nombre||'Esta semana',n?.dia||(n?'Ver detalles':'Sin novedades'))+feature('torneos','torneos','Torneos',ins.anotados?ins.anotados+(ins.anotados===1?' inscripción':' inscripciones'):ins.torneos.length+(ins.torneos.length===1?' disponible':' disponibles'))
 $('#agenda').innerHTML='<div class="label"><span class="pc">Mi semana</span><span class="mobile">'+esc(home.fecha)+'</span><button class="pc" data-a="dia">'+icon('edit',17)+'Editar el '+plan.dias[day].nombre.toLowerCase()+'</button></div><div class="days">'+plan.dias.map((d,i)=>{
 let f=d.franjas.find(f=>!f.fija&&f.actividad.tipo!=='libre'),t=f?.actividad.tipo||'libre',k=({clase:'club',preparador:'fisico',porCuenta:'club'})[t]||t,l=({club:'Club',porCuenta:'Individual',analisisVideo:'Video',preparador:'Preparador',charlaProfe:'Charla',clase:'Clase',hobby:'Hobby',psicologo:'Psicólogo',publicar:'Redes'})[t]||f?.texto||'Libre'
 return '<button aria-label="'+esc(d.nombre+' · '+d.franjas.map(f=>f.texto).join(', '))+'" class="day '+(day===i?'sel ':'')+(f?'':'free')+'" data-a="dia:'+i+'"><b>'+d.nombre.slice(0,3).toUpperCase()+'</b><i>'+icon(k)+'</i><small>'+esc(l)+'</small></button>'
 }).join('')+'</div>'
 $('.edit').innerHTML=icon('edit',17)+'Editar el '+plan.dias[day].nombre.toLowerCase()
}
async function refresh(){
 const [r,d,t]=await Promise.all([send('ver',{pantalla:'inicioJugador'}),view('plantilla'),view('inscripciones')])
 home=r.datos;plan=d;ins=t
 const id=r.estado.persona?.clubId;home.idClub=id
 home.club=clubes.find(c=>c.id===id)?.nombre||home.club||'Sin club'
 await ambientar(id)
 draw()
}
Object.assign(paths,{
 amanecer:'M2 18h20M4 21h16M6 18a6 6 0 0112 0M12 9V2m-3 3 3-3 3 3M3 11l2 2m14 0 2-2',
 tarde:'M17 12a5 5 0 11-10 0 5 5 0 0110 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 escuela:'M2 8l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 8v8',
 salud:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 publicar:'M4 9v6h4l12 5V4L8 9zM8 9v6l2 6H6l-2-6',
 charlaProfe:'M3 4h18v13H9l-6 4zM7 9h10m-10 4h6',
 arrow:'M9 5l7 7-7 7'
})
const lookup=a=>plan.catalogo.find(x=>x.tipo===a.tipo&&x.hobby===a.hobby)
const glyph=a=>({porCuenta:'club',preparador:'fisico',clase:'club',kinesiologia:'salud',nutricionista:'salud',psicologo:'animo'})[a.tipo]||a.tipo
const tint=a=>({club:'#62e7c1',porCuenta:'#69cee9',fisico:'#ffbc68',preparador:'#ffbc68',descanso:'#c6a6ff',libre:'#b3cbd8',hobby:'#f4a6c5',escuela:'#abcded'})[a.tipo]||'#84dfd7'
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1)
const tag=d=>d.nombre.slice(0,3).toUpperCase()
const details=a=>[a.intensidad&&'Intensidad '+a.intensidad,...(a.ejercicios||[]).map(k=>lookup(a)?.pideEjercicios?.opciones.find(o=>o.clave===k)?.nombre)].filter(Boolean).join(' · ')
const training=(j,k)=>!!plan.dias[j]?.franjas[k]?.turnoDelClub
const dinero=n=>'$ '+Math.round(n).toLocaleString('es-AR')
const gastoPlan=()=>plan.dias.flatMap(d=>d.franjas).reduce((n,f)=>n+(f.fija?0:lookup(f.actividad)?.costo?.valor||0),0)
function mostrarGasto(root){
 const seleccion=[...root.querySelectorAll('input[name=rep]:checked')].map(x=>Number(x.value))
 const total=gastoPlan()+seleccion.reduce((n,j)=>n+(sel.costo?.valor||0)-(lookup(plan.dias[j].franjas[slot].actividad)?.costo?.valor||0),0)
 const salida=root.querySelector('.gasto-semanal')
 if(salida)salida.textContent='Semana con esta selección · '+dinero(total)+' · Saldo '+home.saldo
}
const shield=()=>svg(200,200,mark(1))
const images={escuela:0,fisico:1,porCuenta:2,club:2,descanso:3,preparador:4,analisisVideo:5,amigos:6,videojuegos:7,series:8,redes:9,psicologo:10,kinesiologia:11,nutricionista:12,charlaProfe:13,publicar:14,estudiar:15,facultad:15,clase:2}
function sticker(f,j,k){
 const a=f.actividad,t=a.tipo,spot=training(j,k)
 const idx=images[a.hobby||t]
 const pic=t==='club'&&home.idClub==='tmr'?shield():idx!==undefined?'<i class="figura" aria-hidden="true" style="background-position:'+((idx%4)*100/3)+'% '+(Math.floor(idx/4)*100/3)+'%"></i>':t==='libre'?'<i class="vacant">+</i>':'<i class="other" style="--ink:'+tint(a)+'">'+icon(glyph(a),25)+'</i>'
 return (spot&&t!=='club'?'<i class="ghost">'+shield()+'</i>':'')+pic+(f.fija?'<i class="padlock">'+icon('lock',11)+'</i>':'')
}
function book(msg=''){
 const d=plan.dias[day],f=d.franjas[slot],a=f.actividad,turn=training(day,slot)
 const table=plan.dias.map((x,j)=>'<div class="ruled"><strong>'+tag(x)+'</strong>'+x.franjas.map((y,k)=>'<button class="stamp" aria-pressed="'+(j===day&&slot===k)+'" aria-label="'+esc(x.nombre+' '+y.nombre+' · '+y.texto+(y.fija?', fijo':training(j,k)?', turno del club':''))+'" data-a="cell:'+(3*j+k)+'">'+sticker(y,j,k)+'</button>').join('')+'</div>').join('')
 return '<div class="book"><button class="exitbook" data-a="close" aria-label="Volver al inicio"></button><div class="leaf"><div class="date">'+esc(home.fecha)+'</div><div class="columns"><b></b>'+['Mañana','Tarde','Noche'].map((t,i)=>'<span>'+icon(['amanecer','tarde','descanso'][i],24)+t+'</span>').join('')+'</div><div class="timetable">'+table+'</div><div class="foot">'+detail(msg)+'</div><div class="gasto-cuaderno">Gasto en actividades <strong>'+esc(dinero(gastoPlan()))+'</strong></div></div></div>'
}
function detail(msg=''){
 const d=plan.dias[day],f=d.franjas[slot],a=f.actividad,turn=training(day,slot)
 const status=f.fija?'Horario fijo':turn?(a.tipo==='club'?'Turno del club · Vas a ir':'Turno del club · No vas'):a.tipo==='libre'?'Elegí una actividad':details(a)
 const edit=f.fija?'':button('open',turn&&a.tipo==='libre'?'Elegir':a.tipo==='libre'?'Agregar':'Editar')
 return '<section><strong>'+d.nombre+' · '+f.nombre+'</strong><b>'+esc(f.texto)+'</b><small role="status">'+esc(msg||status)+'</small></section>'+edit+''
}
function button(key,title){return '<button class="goldbtn" data-a="'+key+'">'+title+'</button>'}
let lastPlan
function spread(html='',parent='',msg=''){
 const sheet=dlg.querySelector('.spread')
 if(!sheet||!dlg.open||plan!==lastPlan){
  display('Mi semana','<div class="spread '+(html?'editing':'')+'">'+book(msg)+html+'</div>',parent)
  lastPlan=plan
  dlg.classList.add('paper')
  return
 }
 back=parent
 const edit=sheet.querySelector('.inkpad')
 if(edit)edit.remove()
 sheet.classList.toggle('editing',!!html)
 $('#error').textContent=''
 const old=sheet.querySelector('.stamp[aria-pressed=true]')
 const next=sheet.querySelector('[data-a="cell:'+String(3*day+slot)+'"]')
 if(old!==next){
  old.setAttribute('aria-pressed','false')
  next.setAttribute('aria-pressed','true')
  sheet.querySelector('.foot').innerHTML=detail(msg)
 }
 if(html)sheet.insertAdjacentHTML('beforeend',html)
 if(edit||html)dlg.scrollTop=0
}
dlg.addEventListener('close',()=>{if(dlg.classList.contains('paper'))draw()})
function dayView(msg=''){spread('','',msg)}
function openCell(){
 const f=plan.dias[day].franjas[slot]
 if(f.fija)return dayView()
 if(home.idClub==='tmr'&&training(day,slot)&&['club','libre'].includes(f.actividad.tipo))return clubView()
 if(f.actividad.tipo!=='libre'&&lookup(f.actividad))return configure(plan.catalogo.indexOf(lookup(f.actividad)))
 return catalog()
}
const prevBtn=()=>'<button data-a="dia" class="return">'+icon('back',18)+' Mi semana</button>'
function catalog(){
 const d=plan.dias[day],f=d.franjas[slot]
 const groups=['Entrenar','Tiempo libre','Salud y bienestar','Otras actividades']
 const group=x=>({entrenamiento:0,analisis:0,descanso:1,hobby:1,salud:2,mental:2})[x.categoria]??3
 const options=groups.map((name,k)=>{
  const rows=plan.catalogo.map((x,j)=>group(x)!==k||x.tipo==='libre'||(x.tipo==='club'&&plan.club&&!training(day,slot))?'':'<button data-a="choose:'+j+'">'+sticker({actividad:x},-1,-1)+'<span>'+esc(x.nombre)+(x.costo?'<small> · '+esc(x.costo.texto)+'</small>':'')+'</span></button>').join('')
  return rows?'<h3>'+name+'</h3><div class="choices">'+rows+'</div>':''
 }).join('')
 spread('<div class="inkpad"><div class="rail">'+prevBtn()+'<b>'+d.nombre+' · '+f.nombre+'</b></div><h2>Elegí una actividad</h2>'+(plan.club&&!training(day,slot)?'<p>Club · Consultá los turnos en el cuaderno.</p>':'')+options+'</div>','dia')
}
const levels=(s,a)=>s.intensidades?'<h3>Intensidad</h3><div class="intensity">'+s.intensidades.map(l=>'<label><input type="radio" name="carga" value="'+l+'" '+(l===(a.intensidad||'normal')?'checked':'')+'><b>'+cap(l)+'</b></label>').join('')+'</div>':''
function repeat(club){
 return '<div class="copies">'+plan.dias.map((x,j)=>{
  const y=x.franjas[slot],off=y.fija||(club?!training(j,slot)||!['libre','club'].includes(y.actividad.tipo):y.actividad.tipo!=='libre')
  return '<label><input type="checkbox" name="rep" aria-label="'+x.nombre+'" value="'+j+'" '+(day===j?'checked disabled':off?'disabled':'')+'><b>'+tag(x)+'</b><i>'+(off&&day!==j?(y.actividad.tipo==='libre'?'–':icon(y.fija?'lock':glyph(y.actividad),17)):'<span>+</span>')+'</i></label>'
 }).join('')+'</div>'
}
function clubView(){
 const f=plan.dias[day].franjas[slot],go=f.actividad.tipo==='club'
 sel=plan.catalogo.find(x=>x.tipo==='club')
 if(!sel)return catalog()
 spread('<div class="inkpad venue"><div class="court"><button data-a="dia" aria-label="Volver al cuaderno">'+icon('back',20)+esc(home.club)+'</button><span>'+icon('energia',20)+home.estado.energia+'</span></div><div class="brush"><h2>Entrenar en el club</h2></div><section><p>'+plan.dias[day].nombre+' · '+esc(f.nombre)+' · Turno del club</p>'+levels(sel,f.actividad)+'<h3>Aplicar a estos días</h3>'+repeat(true)+'<span class="count">1 franja seleccionada</span><p class="explain">Los demás días siguen como están.</p><div class="tools"><button data-a="slot">Otra actividad</button>'+(go?'<button data-a="clear">No asistir</button>':'<button data-a="dia">Volver</button>')+button('apply',go?'Confirmar':'Asistir')+'</div></section></div>','dia')
}
function configure(i){
 sel=plan.catalogo[i]
 if(sel.tipo==='club'&&home.idClub==='tmr'&&training(day,slot))return clubView()
 const d=plan.dias[day],f=d.franjas[slot],old=lookup(f.actividad)===sel?f.actividad:{},ex=sel.pideEjercicios
 if(home.idClub==='tmr'&&laminas[sel.hobby||sel.tipo])return ilustrada(d,f,old,ex)
 const choices=ex?'<h3>'+(ex.maximo===1?'Elegí un ejercicio':'Elegí entre '+ex.minimo+' y '+ex.maximo+' ejercicios')+'</h3><div class="drills">'+ex.opciones.map((x,j)=>'<label><input type="'+(ex.maximo===1?'radio':'checkbox')+'" name="ej" value="'+j+'" '+(old.ejercicios?.includes(x.clave)?'checked':'')+'>'+esc(x.nombre)+'</label>').join('')+'</div>':''
 spread('<div class="inkpad"><div class="rail">'+prevBtn()+'<b>'+d.nombre+' · '+f.nombre+'</b></div><div class="bigpic">'+sticker({actividad:sel},-1,-1)+'</div><h2>'+esc(sel.nombre)+'</h2>'+levels(sel,old)+choices+(ex?'<div class="consejo-ejercicio" role="status"></div>':'')+'<h3>Repetir en horarios libres</h3>'+repeat(false)+'<div class="tools"><button data-a="slot">Otra actividad</button>'+(f.actividad.tipo!=='libre'?'<button data-a="clear">Dejar libre</button>':'')+button('apply','Confirmar')+'</div></div>','dia')
 const root=dlg.querySelector('.inkpad');root.addEventListener('change',()=>{mostrarGasto(root);mostrarConsejo(root)});mostrarGasto(root);mostrarConsejo(root)
}
async function apply(clear=false){
 const ex=clear?null:sel.pideEjercicios
 const actividad=clear?{tipo:'libre'}:{tipo:sel.tipo,hobby:sel.hobby,intensidad:$('#content input[name=carga]:checked')?.value}
 if(ex){
  actividad.ejercicios=all('input[name=ej]:checked').map(x=>ex.opciones[x.value].clave)
  if(actividad.ejercicios.length<ex.minimo||actividad.ejercicios.length>ex.maximo)throw Error(ex.maximo===1?'Elegí un ejercicio.':'Elegí entre '+ex.minimo+' y '+ex.maximo+' ejercicios.')
 }
 const targets=clear?[day]:[day,...all('input[name=rep]:enabled:checked').map(x=>+x.value)]
 let done=0
 for(const j of targets){
  const d=plan.dias[j],f=d.franjas[slot]
  if(f.fija||j!==day&&f.actividad.tipo!=='libre'&&!(actividad.tipo==='club'&&training(j,slot)&&f.actividad.tipo==='club'))continue
  try{await send('poner',{dia:d.dia,franja:f.franja,actividad});done++}
  catch(err){if(done){await refresh();dayView('Se aplicó en '+done+' de '+targets.length+' días.')}throw Error(d.nombre+' · '+err.message)}
 }
 await refresh();dayView(done>1?'Actividad guardada en '+done+' días':actividad.tipo==='libre'?'Horario liberado':'Actividad guardada')
}
const checks=(opts,values=[])=>opts.map((o,i)=>'<label><input type="checkbox" value="'+i+'" '+(values.includes(o.clave)?'checked':'')+'>'+esc(o.nombre||o.texto||o.clave)+'</label>').join('')
function selected(opts){return all('#content input[type=checkbox]:checked').map(x=>opts[x.value].clave)}
function news(){
 display('Novedades',[...home.avisos,...home.consejosDelProfe,...home.competenciasDeLaSemana].map(n=>'<h3>'+esc(n.titulo||n.nombre)+'</h3><p>'+esc(n.texto||n.detalle||n.dia)+'</p>').join('')||'<p>No hay novedades esta semana.</p>')
}
function tournaments(){display('Torneos','<div class="eyebrow">'+esc(home.fecha)+'</div>'+(ins.torneos.map((t,i)=>row('tor:'+i,t.nombre,t.dia,'torneos',t.inscripto?'Inscripto':'')).join('')||'<p>Sin torneos disponibles.</p>'))}
function menu(){display('Menú',[[ 'perfil','Mi perfil'],['dia','Planificar la semana','cal'],['torneos','Torneos'],['noticias','Novedades'],['plata','Economía'],['save','Partida'],['fps',$('#fps').hidden?'Mostrar FPS':'Ocultar FPS','info']].map(([a,l,k])=>row(a,l,'',k||a)).join(''),'',false,true)}
async function finish(r){
 if(r.estado.freno){
 fr=r.estado.freno
 display(fr.titulo,'<p>'+esc(fr.texto)+'</p>'+fr.opciones.map((o,i)=>row('response:'+i,o.texto)).join(''),'',true);return}
 if(r.estado.etapa!=='jugador'){display('Fin de la prueba','<p>Esta versión cubre la etapa de jugador.</p>'+primary('reload','Reiniciar'),'',true);return}
 day=0;slot=1;await refresh()
 if(prev){
 const antes=prev;prev=null;await presentar(antes)
 }else dlg.close()
}
async function act(action){
 let [a,index]=action.split(':'),i=Number(index),d=plan.dias[day]
 if(a==='recorrido')return escenaRecorrido(i)
 if(a==='mostrar')return dlg.querySelector('.avance-balance')?revelarMejora():revelarRecorrido()
 if(a==='avancepaso')return siguienteMejora()
 if(a==='pausarec')return dlg.querySelector('.avance-balance')?pausaMejoras():pausaRecorrido()
 if(a==='momento'){if($('.cierre'))quieto=true;return momento(i)}
 if(a==='balance')return balance()
 if(a==='jornada')return jornada(i)
 if(a==='pausa')return pausa()
 if(a==='close'){if(!locked)dlg.close();return}
 if(a==='back')return act(back)
 if(a==='menu')return menu()
 if(a==='fps'){$('#fps').hidden=!$('#fps').hidden;dlg.close();return}
 if(a==='dia'){if(index!==undefined){day=i;slot=1}return dayView()}
 if(a==='cell'){if(i===day*3+slot&&!dlg.querySelector('.editing'))return openCell();day=Math.floor(i/3);slot=i%3;return dayView()}
 if(a==='open')return openCell()
 if(a==='noticias')return news()
 if(a==='torneos')return tournaments()
 if(a==='tor'){
 let t=ins.torneos[i]
 return display('Inscripción','<h3>'+esc(t.nombre)+'</h3><p>'+esc(t.dia)+' · Saldo '+esc(home.saldo)+'</p>'+(t.inscripto?'':checks(t.categorias)+(t.tipo==='tmt'?'<p>Sin selección, se asigna la división correspondiente. Solo podés elegir un TMT por semana.</p>':''))+primary('signup:'+i,t.inscripto?'Cancelar inscripción':'Inscribirme'),'torneos')}
 if(a==='signup'){let t=ins.torneos[i];await send('inscribir',{clave:t.clave,anotado:!t.inscripto,categorias:selected(t.categorias)});await refresh();return tournaments()}
 if(a==='slot')return catalog()
 if(a==='choose')return configure(i)
 if(a==='apply'||a==='clear')return apply(a==='clear')
 if(a==='perfil'){let p=await view('fichaJugador');return display('Mi perfil',line(p.nombre,p.edad+' años · '+home.club)+line('Nivel',p.nivel)+p.grupos.map(g=>'<h3>'+esc(g.nombre)+'</h3>'+g.atributos.map(x=>line(x.nombre,x.valor)).join('')).join(''))}
 if(a==='plata'){let p=await view('economia');return display('Economía',line('Saldo',p.saldo)+line('Deuda',p.deuda)+'<h3>Última semana</h3>'+(p.semana.ingresos.map(x=>line(x.texto,'+ '+x.monto)).join('')+p.semana.gastos.map(x=>line(x.texto,'− '+x.monto)).join('')||'<p>Sin movimientos.</p>'))}
 if(a==='save'){return display('Partida','<p>La prueba inicia una partida de ejemplo cada vez que la abrís. Guardá para retomarla en este navegador. Volver a guardar reemplaza la copia de esta prueba.</p>'+row('store','Guardar partida','','save')+row('load','Cargar partida','','back'))}
 if(a==='store'){await send('guardar',{ranura});dlg.close();toast('Partida guardada');return}
 if(a==='load'){await send('cargar',{ranura});await refresh();dlg.close();toast('Partida cargada');return}
 if(a==='seguir')return display('¿Simular esta semana?','<p>'+esc(home.fecha)+'</p>'+line('Entrenamientos',plan.dias.flatMap(d=>d.franjas).filter(f=>plan.catalogo.some(x=>x.tipo===f.actividad.tipo&&x.categoria==='entrenamiento')).length)+line('Inscripciones',ins.anotados)+line('Actividades programadas',dinero(gastoPlan()))+line('Saldo disponible',home.saldo)+'<p>El costo de las actividades puede cambiar si se cancela alguna. Otros gastos de la semana se calculan aparte.</p><p>Los partidos se juegan automáticamente. Si tenés que decidir algo, la simulación se pausa.</p>'+primary('advance','Simular semana'))
 if(a==='advance'){prev=home;return finish(await send('continuar'))}
 if(a==='response')return finish(await send('responder',{freno:fr.id,clave:fr.opciones[i].clave}))
 if(a==='reload')location.reload()
}
dlg.oncancel=e=>{e.preventDefault();if(!busy&&!locked){if(back)act(back);else dlg.close()}}
let blockUntil=0
document.onclick=async e=>{
 let b=e.target.closest('[data-a]');if(!b||busy)return
 if(e.detail && performance.now() < blockUntil && /^response/.test(b.dataset.a))return
 if(/^(cell:|dia$|dia:|open$|choose:|slot$)/.test(b.dataset.a)){
  act(b.dataset.a).catch(err=>toast(err.message));return
 }
 $('#toast').textContent=''
 busy=true;document.body.classList.add('busy')
 try{
  await act(b.dataset.a)
  if(/^response/.test(b.dataset.a))blockUntil=performance.now()+240
 }catch(err){if(dlg.open){$('#error').textContent=err.message;$('#error').scrollIntoView({block:'nearest'})}else toast(err.message)}
 finally{busy=false;document.body.classList.remove('busy')}
}
async function init(){
 for(const name of ['paperart','figuras','deporte','ocio','salud','video','gestos','golpes']){
  const buf=Uint8Array.from(atob(document.getElementById(name).textContent),x=>x.charCodeAt(0))
  const url=URL.createObjectURL(new Blob([buf],{type:'image/webp'}))
  document.documentElement.style.setProperty('--'+name,'url("'+url+'")')
  if(!['paperart','figuras'].includes(name))continue;const img=new Image();img.src=url;img.decode().catch(()=>{})
 }
 for(let x of all('[data-a="menu"]'))x.innerHTML=icon('menu',26)
 for(let id of ['close','back','save'])$('#'+id).innerHTML=icon(id)
 await send('nuevaPartida',{semilla:3,zona:'berazategui',estilo:'atacante',arranque:'deAdolescente',nombre:'Nico',familia:'media',sexo:'m'})
 await send('ajustes',{partidosEnVivo:'ninguno',autoguardar:false})
 const semanaEjemplo=[
 ['lunes','tarde',{tipo:'club',intensidad:'normal'}],['lunes','noche',{tipo:'charlaProfe'}],
 ['martes','tarde',{tipo:'analisisVideo'}],['martes','noche',{tipo:'hobby',hobby:'redes'}],
 ['miercoles','tarde',{tipo:'club',intensidad:'normal'}],['miercoles','noche',{tipo:'descanso'}],
 ['jueves','tarde',{tipo:'club',intensidad:'normal'}],['jueves','noche',{tipo:'hobby',hobby:'series'}],
 ['viernes','tarde',{tipo:'club',intensidad:'normal'}],['viernes','noche',{tipo:'publicar'}],
 ['sabado','manana',{tipo:'descanso'}],['sabado','tarde',{tipo:'hobby',hobby:'videojuegos'}],['sabado','noche',{tipo:'descanso'}],
 ['domingo','manana',{tipo:'descanso'}],['domingo','tarde',{tipo:'hobby',hobby:'series'}],['domingo','noche',{tipo:'descanso'}]
 ]
 for(const [dia,franja,actividad] of semanaEjemplo)await send('poner',{dia,franja,actividad})

 await refresh();$('#load').textContent='';if(location.hash==='#catalogo'){day=5;slot=1;catalog()}
}
init().catch(e=>$('#load').textContent=e.message)
dlg.addEventListener('change',e=>{
 if(e.target.name==='ej'&&sel?.pideEjercicios){
  const n=all('input[name=ej]:checked').length,{minimo,maximo}=sel.pideEjercicios
  $('#error').textContent=n>=minimo&&n<=maximo?'':maximo===1?'Elegí un ejercicio.':'Elegí entre '+minimo+' y '+maximo+' ejercicios.'
 }
})
dlg.addEventListener('change',e=>{
 if(e.target.name==='rep'&&dlg.querySelector('.count')){
  const n=all('input[name=rep]:checked').length
  $('.count').textContent=n===1?'1 franja seleccionada':n+' franjas seleccionadas'
  const skip=dlg.querySelector('[data-a=clear]')
  if(skip)skip.disabled=n>1
 }
})

const textoLimite=a=>({limiteTemporal:'alcanzó su límite actual. Podrá volver a mejorar con la madurez.',limiteDefinitivo:'alcanzó su límite definitivo.',gananciaMinima:'todavía puede mejorar, pero el progreso de una sesión normal es muy pequeño.'})[a.estado]||a.estadoTexto
function mostrarConsejo(root){
 const area=root.querySelector('.consejo-ejercicio')
 if(!area||!sel?.pideEjercicios)return
 const elegidos=[...root.querySelectorAll('input[name=ej]:checked')].map(x=>sel.pideEjercicios.opciones[Number(x.value)]).filter(Boolean)
 const avisos=elegidos.flatMap(o=>(o.atributos||[]).filter(a=>a.estado!=='conMargen').map(a=>({ej:o.nombre,...a})))
 area.innerHTML=avisos.length?'<strong>Consejo del profe</strong>'+avisos.map(a=>'<p>'+esc(a.ej)+' · '+esc(a.nombre)+' '+esc(textoLimite(a))+'</p>').join(''):''
}
const laminas={
 fisico:['deporte',0],porCuenta:['deporte',1],charlaProfe:['deporte',2,'Conversá con tu entrenador sobre cómo venís jugando.'],publicar:['deporte',3,'Compartí algo de tu entrenamiento con quienes te siguen.'],
 descanso:['ocio',0,'Tomate un respiro para recuperar energía.'],amigos:['ocio',1,'Hacete un rato para compartir con tus amigos.'],videojuegos:['gestos',2,'Despejate jugando un rato.'],series:['ocio',3,'Elegí algo para ver y desconectá un rato.'],
 redes:['salud',0,'Ponete al día con las publicaciones de tus amigos.'],psicologo:['salud',1,'Hablá sobre la presión de competir y cómo te sentís.'],kinesiologia:['salud',2,'Dedicá la sesión a tu recuperación física.'],clase:['salud',3],
 preparador:['gestos',0],nutricionista:['gestos',1,'Revisá tu alimentación con la nutricionista.'],analisisVideo:['video',null,'Mirá jugadas y estudiá cómo se construye cada punto.']
}
function ilustrada(d,f,old,ex){
 const [arte,q,texto]=laminas[sel.hobby||sel.tipo],paga=!!sel.costo
 const ejercicios=ex?.opciones.map((x,i)=>`<label><input type="${ex.maximo===1?'radio':'checkbox'}" name="ej" value="${i}" ${old.ejercicios?.includes(x.clave)?'checked':''}><b>${esc(x.nombre.replace(/^Físico: /,'').replace(/^./,s=>s.toUpperCase()))}</b></label>`).join('')
 const consigna=ex?.maximo===1?'Elegí un ejercicio':ex?.maximo===2?'Elegí uno o dos ejercicios':'Elegí entre '+ex?.minimo+' y '+ex?.maximo+' ejercicios'
 spread(`<div class="inkpad venue gym ${ex?'rutina':'simple'}">
 <div class="pista"><div class="lamina ${q==null?'':'cuarto'}" style="background-image:var(--${arte});background-position:${q%2?'right':'left'} ${q>1?'bottom':'top'}"></div></div>
 <div class="brush"><h2>${esc(sel.nombre)}</h2></div>
 <section><div class="gline"><button data-a="dia">${icon('back',18)} Mi semana</button><strong>${esc(d.nombre)} · ${esc(f.nombre)}</strong></div>
 ${levels(sel,old)}${ex?`<h3>${consigna}</h3><div class="ejercicios ${ex.opciones.length>2?'varios':''}">${ejercicios}</div><div class="consejo-ejercicio" role="status"></div>`:`<p class="relato">${texto}</p>`}
 <h3>Repetir en horarios libres</h3>${repeat(false)}
 <p class="costo"></p><p class="gasto-semanal" aria-live="polite"></p>${paga?'<p class="aviso">Si al simular la semana no alcanza la plata, el horario queda libre.</p>':''}
 <div class="tools"><button data-a="slot">Otra actividad</button>${f.actividad.tipo!=='libre'?'<button data-a="clear">Dejar libre</button>':''}${button('apply','Confirmar')}</div></section></div>`,'dia')
 const root=dlg.querySelector('.gym')
 function costo(){
 const n=root.querySelectorAll('[name=rep]:checked').length
 root.querySelector('.costo').innerHTML=paga?`<span>${n} ${n===1?'sesión':'sesiones'} con cargo</span><span>${sel.costo?esc(sel.costo.texto)+' por sesión · '+esc(dinero(sel.costo.valor*n))+' esta selección':''}</span>`:`<span>${n===1?'Solo el '+d.nombre.toLowerCase():n+' días seleccionados'}</span>`
 mostrarGasto(root);mostrarConsejo(root)
 const clear=root.querySelector('[data-a=clear]')
 if(clear)clear.disabled=n>1
 }
 root.onchange=costo;costo()
}

let repaso,playTimer,quieto
const diasES=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo']
const tramo=f=>({manana:'Mañana',tarde:'Tarde',noche:'Noche'})[f.franja]||f.franja
const variante=a=>a.hobby||a.tipo
const artePara=a=>a.tipo==='club'?['gestos',3]:laminas[variante(a)]
const formato=new Intl.NumberFormat('es-AR',{maximumFractionDigits:3,signDisplay:'exceptZero'})
async function presentar(antes){
 const [c,e]=await Promise.all([view('cronologiaDeLaSemana'),view('entrenamientoDeLaSemana')]).catch(()=>[null,null])
 const misma=c?.semana&&c.semana.anio===e?.semana?.anio&&c.semana.semana===e?.semana?.semana
 const franjas=(c?.franjas||[]).map((f,i)=>{
  const ses=misma?e.sesiones.find(s=>s.id===f.id):null
  const cambio=f.reemplazada&&!(f.previsto.tipo==='libre'&&f.motivos.every(m=>m.clave==='ajuste'))
  return {...f,i,ses,cambio,arte:antes.idClub==='tmr'?artePara(f.realizado):null}
 })
 const destacados=[]
 for(const f of franjas){
  if(f.ses||['libre','escuela','facultad','trabajo','curso'].includes(f.realizado.tipo))continue
  if(!destacados.some(x=>variante(x.realizado)===variante(f.realizado))&&destacados.length<3)destacados.push(f)
 }
 repaso={antes,franjas,destacados,sesiones:franjas.filter(f=>f.ses).length,disponible:!!c?.semana && misma,acumulado:misma?e.acumulado:null}

 quieto=matchMedia('(prefers-reduced-motion: reduce)').matches
 prepararRecorrido();if(recorrido.pasos.length)escenaRecorrido(0);else balance()
}
function resultado(f){
 const s=f.ses
 const valores=s?.ganancias.filter(g=>g.valor!==0)||[]
 return (f.cambio?'<p class="cambio">Previsto · '+esc(f.previsto.texto)+'<br>'+esc(f.motivos.map(m=>m.texto).join(' · '))+'</p>':'')+
 (s?'<div class="ritmo '+esc(s.estadoDia)+'">'+esc(s.estadoDiaTexto)+'</div><p>'+esc(s.ejercicios.map(e=>e.nombre).join(' · '))+'</p><div class="mejoras">'+(valores.length?valores.map(g=>'<span>'+esc(g.nombre)+' <b>'+formato.format(g.valor)+'</b></span>').join(''):'Sin mejoras de atributos registradas')+'</div>'+((s.limites||[]).some(x=>x.sinGananciaPorLimite)?'<p class="explica-limite">'+s.limites.filter(x=>x.sinGananciaPorLimite).map(x=>esc(x.nombre)+' '+esc(textoLimite(x))).join(' · ')+'</p>':''):'')+
 (f.gasto.valor?'<p>Gasto · '+esc(f.gasto.texto)+'</p>':'')+(f.ingreso.valor?'<p>Ingreso · '+esc(f.ingreso.texto)+'</p>':'')
}
function panel(t,html,parent=''){
 display(t,'<div class="relatoSemana">'+html+'</div>',parent)
 dlg.classList.add('recap')
}
function momento(i){
 const {destacados,antes}=repaso,f=destacados[i]
 if(!f)return balance()
 repaso.pos=i
 const [arte,q]=f.arte||[]
 const contexto=!f.ses&&!f.cambio?repaso.franjas.filter(x=>variante(x.realizado)===variante(f.realizado)).length:0
 const dibujo=arte?`<div class="pista"><div class="lamina ${q==null?'':'cuarto'}" style="background-image:var(--${arte});background-position:${q%2?'right':'left'} ${q>1?'bottom':'top'}"></div></div>`:`<div class="sinArte">${icon('cal',85)}</div>`
 panel('Momentos de la semana',`<div class="momento"><div class="foto">${dibujo}<div class="marco">${esc(antes.fecha)}</div></div>
 <div class="parte"><div class="pasos">${destacados.map((_,n)=>'<i class="'+(n<i?'pasado':n===i?'actual':'')+'"></i>').join('')}</div>
 <div class="etapa">${diasES[Math.floor(f.i/3)]} · ${esc(tramo(f))}<span>${i+1} / ${destacados.length}</span></div>
 <h2>${esc(f.realizado.texto)}</h2>${resultado(f)}${contexto?`<p>${contexto===1?'Una vez esta semana':contexto+' veces esta semana'}</p>`:''}
 <div class="mando"><button data-a="momento:${i-1}" ${i?'':'disabled'}>Anterior</button><button data-a="pausa">${quieto?'Reproducir':'Pausar'}</button><button class="goldbtn" data-a="momento:${i+1}">${i+1===destacados.length?'Resumen':'Siguiente'}</button></div>
 <button class="saltar" data-a="balance" ${i+1===destacados.length?'style="visibility:hidden"':''}>Ir al resumen semanal</button></div></div>`,'balance')
 programar()
}
function programar(){
 clearTimeout(playTimer)
 const m=$('.momento')
 if(!m)return
 m.classList.toggle('detenido',quieto)
 m.querySelector('[data-a=pausa]').textContent=quieto?'Reproducir':'Pausar'
 const barra=m.querySelector('.actual')
 barra.style.animation='none';void barra.offsetWidth;barra.style.animation=''
 if(!quieto)playTimer=setTimeout(()=>{if(dlg.open&&m.isConnected)momento(repaso.pos+1)},7000)
}
function pausa(){quieto=!quieto;programar()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dlg.open&&$('.momento:not(.recorrido)')){quieto=true;programar()}})
function listaAcumulada(gs){
 const valores=(gs||[]).filter(g=>g.valor!==0)
 return valores.length?'<div class="mejoras">'+valores.map(g=>'<span>'+esc(g.nombre)+' <b>'+formato.format(g.valor)+'</b></span>').join('')+'</div>':'<p>Sin mejoras visibles registradas.</p>'
}
let recorrido={pasos:[],indice:0,pausado:false,revelado:false}
let pulsoRaf=0,pulsoPuntos=[],pulsoInicio=0,pulsoTranscurrido=0
function prepararRecorrido(){
 const pasos=[]
 for(let j=0;j<7;j++){
  const grupo=repaso.franjas.slice(j*3,j*3+3)
  if(!grupo.length)continue
  const cambio=grupo.find(f=>f.cambio)
  const elegido=cambio||grupo.find(f=>f.ses)||grupo.find(f=>!['libre','escuela','facultad','trabajo','curso','descanso'].includes(f.realizado.tipo))||grupo.find(f=>f.realizado.tipo==='descanso')||grupo.find(f=>f.realizado.tipo!=='libre')||grupo[0]
  pasos.push({f:elegido,dia:j})
 }
 repaso.destacados=pasos.map(x=>x.f).filter(f=>!f.ses&&!['libre','escuela','facultad','trabajo','curso'].includes(f.realizado.tipo)).filter((f,i,a)=>a.findIndex(x=>variante(x.realizado)===variante(f.realizado))===i).slice(0,3)
 recorrido={pasos,indice:0,pausado:quieto,revelado:false}
}
function lineaSemanal(i){
 return '<div class="linea-semana" aria-label="Recorrido de la semana">'+diasES.map((d,j)=>'<span class="'+(j<i?'hecho':j===i?'hoy':'')+'">'+esc(d.slice(0,3))+'</span>').join('')+'</div>'
}
function escenaRecorrido(i){
 if(i<0)i=0
 if(i>=recorrido.pasos.length)return iniciarMejoras()
 clearTimeout(playTimer);cancelAnimationFrame(pulsoRaf)
 recorrido.indice=i;recorrido.revelado=false;pulsoTranscurrido=0
 const p=recorrido.pasos[i],f=p.f,ses=!!f.ses
 const [arte,q]=f.arte||[]
 const imagen=arte?`<div class="pista"><div class="lamina ${q==null?'':'cuarto'}" style="background-image:var(--${arte});background-position:${q%2?'right':'left'} ${q>1?'bottom':'top'}"></div></div>`:'<div class="sinArte">'+icon('cal',85)+'</div>'
 const valor=ses?f.ses.estadoDiaTexto:f.cambio?f.motivos.map(x=>x.texto).join(' · '):f.realizado.tipo==='libre'?'Tiempo libre':'Actividad realizada'
 const nombre=f.realizado.texto
 const goal=ses?({malo:44,normal:61,inspirado:79}[f.ses.estadoDia]??61):0
 const color=ses?({malo:'#ff9878',normal:'#ffca6c',inspirado:'#75e8bf'}[f.ses.estadoDia]||'#ffca6c'):'#75e8bf'
 const jitter=()=>Math.random()*5-2.5
 const rutas=[[[420,27],[880,19],[1400,55],[1950,36],[2550,76]],[[420,34],[960,22],[1500,62],[2070,45],[2620,75]],[[480,23],[960,17],[1540,51],[2110,39],[2690,77]]]
 const k=Math.floor(Math.random()*rutas.length)
 const final=f.ses?.estadoDia==='inspirado'?[[[3150,55],[3200,58],[3240,59]][k],[4050,goal]]:[[3200,goal+7+jitter()],[3500,goal+12+jitter()],[4300,goal]]
 if(f.ses?.estadoDia==='inspirado')final[0][1]+=jitter()
 pulsoPuntos=[[0,0],...rutas[k].map(([t,v])=>[t,v+jitter()]),...final]
 panel('Semana en marcha',`<div class="momento recorrido diario-vivo"><div class="foto">${imagen}<div class="marco">${esc(repaso.antes.fecha)}</div></div><div class="parte">
 ${lineaSemanal(i)}<div class="etapa">${diasES[i]} · ${esc(tramo(f))}</div>
 <h2>${esc(nombre)}</h2>${f.cambio?'<p class="rec-label">Previsto · '+esc(f.previsto.texto)+'</p>':''}
 ${ses?'<div class="etiquetas-pulso"><span>Malo</span><span>Normal</span><span>Inspirado</span></div><button data-a="mostrar" class="medidor-rec" aria-label="Mostrar resultado"><span class="pulso-fondo"><span class="medidor-tramo"></span><i></i><i></i></span></button>':''}
 <div class="rec-resultado" aria-live="polite" data-valor="${esc(valor)}" data-goal="${goal}" data-color="${color}">${ses?'':esc(valor)}</div>
 <div class="mando"><button data-a="pausarec">${recorrido.pausado?'Reproducir':'Pausar'}</button>${ses?'<button data-a="mostrar">Mostrar resultado</button>':''}<button class="goldbtn" data-a="recorrido:${i+1}">${i===6?'Balance':'Siguiente'}</button></div>
 <button class="saltar" data-a="balance">Ir al balance semanal</button></div></div>`,'balance')
 if(!ses){recorrido.revelado=true;if(!recorrido.pausado)playTimer=setTimeout(()=>escenaRecorrido(i+1),2400);return}
 if(recorrido.pausado){revelarRecorrido(false);return}
 pulsoInicio=performance.now();pulsoRaf=requestAnimationFrame(animarPulso)
}
function animarPulso(now){
 const root=dlg.querySelector('.diario-vivo'),barra=root?.querySelector('.medidor-tramo')
 if(!barra||recorrido.pausado||recorrido.revelado)return
 const t=now-pulsoInicio;pulsoTranscurrido=t
 if(t>=pulsoPuntos.at(-1)[0])return revelarRecorrido()
 let k=1;while(pulsoPuntos[k][0]<t)k++
 const [a,x]=pulsoPuntos[k-1],[z,y]=pulsoPuntos[k];let u=(t-a)/(z-a);u=u*u*(3-2*u)
 barra.style.width=Math.max(0,Math.min(100,x+(y-x)*u))+'%'
 pulsoRaf=requestAnimationFrame(animarPulso)
}
function revelarRecorrido(programar=true){
 const root=dlg.querySelector('.diario-vivo')
 if(!root||recorrido.revelado)return
 clearTimeout(playTimer);cancelAnimationFrame(pulsoRaf);recorrido.revelado=true
 const resultado=root.querySelector('.rec-resultado'),barra=root.querySelector('.medidor-tramo')
 if(barra){barra.style.width=resultado.dataset.goal+'%';barra.style.background=resultado.dataset.color}
 resultado.textContent=resultado.dataset.valor;resultado.style.color=resultado.dataset.color
 root.querySelectorAll('[data-a=mostrar]').forEach(b=>b.disabled=true)
 if(programar&&!recorrido.pausado)playTimer=setTimeout(()=>escenaRecorrido(recorrido.indice+1),1400)
}
function pausaRecorrido(){
 const root=dlg.querySelector('.diario-vivo');if(!root)return
 recorrido.pausado=!recorrido.pausado;clearTimeout(playTimer);cancelAnimationFrame(pulsoRaf)
 root.querySelector('[data-a=pausarec]').textContent=recorrido.pausado?'Reproducir':'Pausar'
 if(!recorrido.pausado){if(recorrido.revelado)playTimer=setTimeout(()=>escenaRecorrido(recorrido.indice+1),1400);else{pulsoInicio=performance.now()-pulsoTranscurrido;pulsoRaf=requestAnimationFrame(animarPulso)}}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dlg.querySelector('.diario-vivo')&&!recorrido.pausado)pausaRecorrido()})

let mejorasAnimadas
function iniciarMejoras(){
 const gs=(repaso.acumulado?.ganancias||[]).filter(g=>g.valor!==0).sort((a,b)=>b.valor-a.valor)
 if(!gs.length)return balance()
 const lista=gs.length>4?[...gs.slice(0,3),{nombre:'Otras mejoras',agrupadas:gs.slice(3)}]:gs
 mejorasAnimadas={lista,indice:0,revelado:false,pausado:recorrido.pausado}
 panel('Progreso semanal',`<div class="momento recorrido avance-balance"><div class="foto"><div class="pista"><div class="lamina cuarto avance-arte"></div></div><div class="marco">${esc(repaso.antes.fecha)}</div></div>
 <div class="parte"><div class="etapa">Balance de entrenamiento</div><h2>Progreso semanal</h2>
 <p class="rec-label avance-nombre"></p><div class="rec-resultado avance-valor" role="status" aria-live="polite"></div>
 <div class="mejoras avance-lista"></div>
 <div class="mando"><button data-a="pausarec">${mejorasAnimadas.pausado?'Reproducir':'Pausar'}</button><button data-a="mostrar">Mostrar resultado</button><button class="goldbtn" data-a="avancepaso">Siguiente</button></div>
 <button class="saltar" data-a="balance">Ir al balance semanal</button></div></div>`,'balance')
 mostrarMejora()
}
function mostrarMejora(){
 clearTimeout(playTimer)
 const m=mejorasAnimadas,root=dlg.querySelector('.avance-balance')
 if(!root||!m)return
 if(m.indice>=m.lista.length)return balance()
 m.revelado=false
 const g=m.lista[m.indice],mapa={derecha:0,saque:1,reves:2,lecturaTactica:3},q=mapa[g.atributo]
 const art=root.querySelector('.avance-arte')
 art.classList.remove('renovar-arte');void art.offsetWidth;art.classList.add('renovar-arte')
 art.style.backgroundImage=q===undefined?'var(--gestos)':'var(--golpes)'
 const pos=q===undefined?3:q
 art.style.backgroundPosition=(pos%2?'right':'left')+' '+(pos>1?'bottom':'top')
 root.querySelector('.avance-nombre').textContent=g.nombre+' · '+(m.indice+1)+' de '+m.lista.length
 root.querySelector('.avance-valor').textContent='…'
 root.querySelector('[data-a=mostrar]').disabled=false
 if(!m.pausado)playTimer=setTimeout(()=>revelarMejora(),750)
}
function revelarMejora(){
 const m=mejorasAnimadas,root=dlg.querySelector('.avance-balance')
 if(!root||!m||m.revelado)return
 clearTimeout(playTimer);m.revelado=true
 const g=m.lista[m.indice],valor=g.agrupadas?g.agrupadas.length+' mejoras':formato.format(g.valor)
 root.querySelector('.avance-valor').textContent=valor
 for(const x of (g.agrupadas||[g]))root.querySelector('.avance-lista').insertAdjacentHTML('beforeend','<span>'+esc(x.nombre)+' <b>'+esc(formato.format(x.valor))+'</b></span>')
 root.querySelector('[data-a=mostrar]').disabled=true
 if(!m.pausado)playTimer=setTimeout(siguienteMejora,g.agrupadas?4200:1400)
}
function siguienteMejora(){
 const m=mejorasAnimadas
 if(!m)return
 if(!m.revelado)return revelarMejora()
 m.indice++;mostrarMejora()
}
function pausaMejoras(){
 const m=mejorasAnimadas,root=dlg.querySelector('.avance-balance')
 if(!m||!root)return
 m.pausado=!m.pausado;clearTimeout(playTimer)
 root.querySelector('[data-a=pausarec]').textContent=m.pausado?'Reproducir':'Pausar'
 if(!m.pausado)playTimer=setTimeout(m.revelado?siguienteMejora:revelarMejora, m.revelado?(m.lista[m.indice]?.agrupadas?4200:1400):750)
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dlg.querySelector('.avance-balance')&&!mejorasAnimadas.pausado)pausaMejoras()})

function tablaGanancias(sesiones){
 const sumas=new Map()
 for(const s of sesiones)for(const g of s.ganancias||[]){
  if(!g.valor)continue
  const actual=sumas.get(g.atributo)||{nombre:g.nombre,milesimas:0}
  actual.milesimas+=Math.round(g.valor*1000);sumas.set(g.atributo,actual)
 }
 const entradas=[...sumas.values()].filter(g=>g.milesimas!==0)
 return entradas.length?'<div class="mejoras">'+entradas.map(g=>'<span>'+esc(g.nombre)+' <b>'+formato.format(g.milesimas/1000)+'</b></span>').join('')+'</div>':'<p>Sin mejoras de atributos registradas.</p>'
}
function balance(){
 const {antes,franjas,sesiones,destacados,disponible,acumulado}=repaso
 const cambios=franjas.filter(f=>f.cambio).length
 const grupos=new Map()
 for(const f of franjas.filter(f=>f.ses)){
  const s=f.ses
  if(!grupos.has(s.tipo))grupos.set(s.tipo,{nombre:s.tipoTexto,sesiones:[]})
  grupos.get(s.tipo).sesiones.push(s)
 }
 const todas=[...grupos.values()].flatMap(g=>g.sesiones)
 const resumen=[...grupos.values()].map(g=>{
  const dias=g.sesiones.reduce((a,x)=>(a[x.estadoDia]=(a[x.estadoDia]||0)+1,a),{})
  const estados=[['normal','normal','normales'],['malo','mala','malas'],['inspirado','inspirada','inspiradas']].filter(([k])=>dias[k]).map(([k,uno,varios])=>dias[k]+' '+(dias[k]===1?uno:varios)).join(' · ')
  const limites=g.sesiones.flatMap(x=>(x.limites||[]).filter(a=>a.sinGananciaPorLimite));const avisos=[...new Map(limites.map(x=>[x.atributo,x])).values()].filter(x=>!(acumulado?.porTipo?.find(a=>a.tipo===g.sesiones[0].tipo)?.ganancias||[]).some(a=>a.atributo===x.atributo&&a.valor>0))
  const ejercicios=[...new Set(g.sesiones.flatMap(x=>(x.ejercicios||[]).map(e=>e.nombre)))]
  return '<section class="grupo-entreno"><h3>'+esc(g.nombre)+'</h3><p>'+g.sesiones.length+(g.sesiones.length===1?' sesión realizada':' sesiones realizadas')+(estados?' · '+esc(estados):'')+'</p>'+listaAcumulada(acumulado?.porTipo?.find(x=>x.tipo===g.sesiones[0].tipo)?.ganancias)+(avisos.length?'<p class="explica-limite">Sin mejora visible por límite o margen mínimo en '+avisos.map(x=>esc(x.nombre)).join(', ')+'. Revisá cada día para más detalle.</p>':'')+(ejercicios.length?'<p class="ejercitados">'+esc(ejercicios.join(' · '))+'</p>':'')+'</section>'
 }).join('')
 const omitidas=franjas.filter(f=>f.cambio&&['club','fisico','preparador','porCuenta','clase','campamento'].includes(f.previsto.tipo))
 const stats=[['energia','Energía'],['animo','Ánimo'],['cansancio','Cansancio'],['estres','Estrés']]
 panel('Resumen semanal',`<div class="resumen-amplio"><div class="etapa">${esc(antes.fecha)}</div><h2>Balance semanal</h2>
 <h3>Entrenamiento</h3><p>${disponible?(sesiones+' '+(sesiones===1?'sesión realizada':'sesiones realizadas')):'Detalle de entrenamiento no disponible.'}</p>
 ${todas.length?'<h4>Progreso total</h4>'+listaAcumulada(acumulado?.ganancias)+'<p class="nota-suma">Acumulado semanal de entrenamiento.</p>'+resumen:disponible?'<p>No hay sesiones de entrenamiento registradas.</p>':''}
 ${omitidas.length?'<section class="grupo-entreno"><h3>Entrenamientos que cambiaron</h3>'+omitidas.map(f=>'<p>'+esc(diasES[Math.floor(f.i/3)])+' · '+esc(tramo(f))+' · '+esc(f.previsto.texto)+'<br>'+esc(f.motivos.map(x=>x.texto).join(' · '))+'</p>').join('')+'</section>':''}
 <h3>Otras actividades</h3>
 ${destacados.length?'<div class="otras">'+destacados.map(f=>'<article><strong>'+esc(f.realizado.texto)+'</strong><small>'+esc(diasES[Math.floor(f.i/3)])+' · '+esc(tramo(f))+'</small></article>').join('')+'</div>':franjas.length?'<p>Sin otras actividades destacadas esta semana.</p>':'<p>Detalle de actividades no disponible.</p>'}
 ${destacados.length?'<button class="repetir" data-a="momento:0">Ver las actividades</button>':''}
 <h3>Estado y economía</h3><div class="datos">${stats.map(([k,l])=>`<div>${icon(k,19)} ${l}<strong>${home.estado[k]}</strong><small>${formato.format(home.estado[k]-antes.estado[k])}</small></div>`).join('')}</div>
 ${line('Saldo',antes.saldo+' → '+home.saldo)}${line('Nivel',antes.nivel+' → '+home.nivel)}
 ${franjas.length?'<h3>Revisar por día</h3>'+diasBotones(-1):''}
 <button class="repetir" data-a="recorrido:0">Volver a ver la semana</button><button class="goldbtn" data-a="close">Volver al inicio</button></div>`)
}

function diasBotones(d){
 return '<div class="diasRep">'+diasES.map((nombre,i)=>`<button aria-label="${nombre}" aria-pressed="${i===d}" data-a="jornada:${i}">${nombre.slice(0,3)}</button>`).join('')+'</div>'
}
function jornada(i){
 const grupo=repaso.franjas.slice(i*3,i*3+3)
 panel('Detalle diario',`<div class="diario"><div class="etapa">${esc(repaso.antes.fecha)}</div><h2>${diasES[i]}</h2>${diasBotones(i)}
 ${grupo.map(f=>`<article><h3>${esc(tramo(f))}</h3><strong>${esc(f.realizado.texto)}</strong>${resultado(f)}</article>`).join('')}
 <button class="goldbtn" data-a="balance">Volver al resumen</button></div>`,'balance')
}
