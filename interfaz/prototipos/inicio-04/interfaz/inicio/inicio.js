import {crearServicio} from '../servicio.js'
import {ambientar} from './escena.js'
import {clubes} from './identidad.js'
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
let home,plan,ins,day=0,slot=0,busy=false,back='',locked=false,warn,timer,summary=[],sel,fr,prev
const ranura='habitacion-demo-04'
const display=(title,html,parent='',fixed=false,menu=false)=>{
 back=parent;locked=fixed;dlg.classList.toggle('menu',menu);$('#title').textContent=title;$('#content').innerHTML=html+'<p role="alert" id="error"></p>'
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
 const id=r.estado.persona?.clubId
 home.club=clubes.find(c=>c.id===id)?.nombre||home.club||'Sin club'
 await ambientar(id)
 draw()
}
function dayView(){
 let d=plan.dias[day]
 display(d.nombre,'<div class="eyebrow">'+esc(home.fecha)+'</div>'+d.franjas.map((f,i)=>f.fija?line(f.nombre,f.texto+' · Horario fijo'):row('slot:'+i,f.nombre,[f.texto,f.actividad.intensidad&&'Intensidad '+f.actividad.intensidad,...(f.actividad.ejercicios||[]).map(k=>plan.catalogo.find(a=>a.tipo===f.actividad.tipo)?.pideEjercicios?.opciones.find(x=>x.clave===k)?.nombre)].filter(Boolean).join(' · '),'edit')).join('')+primary('close','Volver al inicio'))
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
 day=0;await refresh()
 if(prev){
 let delta=(a,b)=>{let x=b-a;return (x>0?'+':'')+x}
 display('Resumen semanal','<div class="eyebrow">'+esc(prev.fecha)+'</div>'+[['energia','Energía'],['animo','Ánimo'],['cansancio','Cansancio'],['estres','Estrés']].map(([k,l])=>line(l,delta(prev.estado[k],home.estado[k]))).join('')+line('Saldo',prev.saldo+' → '+home.saldo)+line('Nivel',prev.nivel+' → '+home.nivel)+primary('close','Volver al inicio'));prev=null
 }else dlg.close()
}
async function act(action){
 let [a,index]=action.split(':'),i=Number(index),d=plan.dias[day]
 if(a==='close'){if(!locked)dlg.close();return}
 if(a==='back')return act(back)
 if(a==='menu')return menu()
 if(a==='fps'){$('#fps').hidden=!$('#fps').hidden;dlg.close();return}
 if(a==='dia'){if(index){day=i;draw()}return dayView()}
 if(a==='noticias')return news()
 if(a==='torneos')return tournaments()
 if(a==='tor'){
 let t=ins.torneos[i]
 return display('Inscripción','<h3>'+esc(t.nombre)+'</h3><p>'+esc(t.dia)+' · Saldo '+esc(home.saldo)+'</p>'+(t.inscripto?'':checks(t.categorias)+(t.tipo==='tmt'?'<p>Sin selección, se asigna la división correspondiente. Solo podés elegir un TMT por semana.</p>':''))+primary('signup:'+i,t.inscripto?'Cancelar inscripción':'Inscribirme'),'torneos')}
 if(a==='signup'){let t=ins.torneos[i];await send('inscribir',{clave:t.clave,anotado:!t.inscripto,categorias:selected(t.categorias)});await refresh();return tournaments()}
 if(a==='slot'){
 slot=i;let f=d.franjas[i]
 display(d.nombre+' · '+f.nombre,plan.catalogo.map((x,j)=>row('choose:'+j,x.nombre,'',x.tipo,x.tipo===f.actividad.tipo&&x.hobby===f.actividad.hobby?'Actual':'')).join(''),'dia');return}
 if(a==='choose'){
 sel=plan.catalogo[i];let f=d.franjas[slot],old=f.actividad.tipo===sel.tipo?f.actividad:{},ex=sel.pideEjercicios
 return display(sel.nombre,'<p>'+d.nombre+' · '+f.nombre+'</p>'+(sel.intensidades?'<h3>Intensidad</h3>'+sel.intensidades.map(l=>'<label><input type="radio" name="carga" value="'+l+'" '+(l===(old.intensidad||'normal')?'checked':'')+'>'+esc(l[0].toUpperCase()+l.slice(1))+'</label>').join(''):'')+(ex?'<h3>Elegí '+(ex.minimo===ex.maximo?ex.minimo:ex.minimo+' a '+ex.maximo)+' ejercicios</h3>'+checks(ex.opciones,old.ejercicios):'')+primary('apply','Guardar actividad'),'slot:'+slot)}
 if(a==='apply'){
 let actividad={tipo:sel.tipo,hobby:sel.hobby,intensidad:$('#content input[type=radio]:checked')?.value},ex=sel.pideEjercicios
 if(ex){actividad.ejercicios=selected(ex.opciones);if(actividad.ejercicios.length<ex.minimo||actividad.ejercicios.length>ex.maximo)throw Error('Revisá la cantidad de ejercicios.')}
 await send('poner',{dia:d.dia,franja:d.franjas[slot].franja,actividad});await refresh();return dayView()}
 if(a==='perfil'){let p=await view('fichaJugador');return display('Mi perfil',line(p.nombre,p.edad+' años · '+home.club)+line('Nivel',p.nivel)+p.grupos.map(g=>'<h3>'+esc(g.nombre)+'</h3>'+g.atributos.map(x=>line(x.nombre,x.valor)).join('')).join(''))}
 if(a==='plata'){let p=await view('economia');return display('Economía',line('Saldo',p.saldo)+line('Deuda',p.deuda)+'<h3>Última semana</h3>'+(p.semana.ingresos.map(x=>line(x.texto,'+ '+x.monto)).join('')+p.semana.gastos.map(x=>line(x.texto,'− '+x.monto)).join('')||'<p>Sin movimientos.</p>'))}
 if(a==='save'){return display('Partida','<p>La prueba inicia una partida de ejemplo cada vez que la abrís. Guardá para retomarla en este navegador. Volver a guardar reemplaza la copia de esta prueba.</p>'+row('store','Guardar partida','','save')+row('load','Cargar partida','','back'))}
 if(a==='store'){await send('guardar',{ranura});dlg.close();toast('Partida guardada');return}
 if(a==='load'){await send('cargar',{ranura});await refresh();dlg.close();toast('Partida cargada');return}
 if(a==='seguir')return display('¿Simular esta semana?','<p>'+esc(home.fecha)+'</p>'+line('Entrenamientos',plan.dias.flatMap(d=>d.franjas).filter(f=>plan.catalogo.some(x=>x.tipo===f.actividad.tipo&&x.categoria==='entrenamiento')).length)+line('Inscripciones',ins.anotados)+'<p>Los partidos se juegan automáticamente. Si tenés que decidir algo, la simulación se pausa.</p>'+primary('advance','Simular semana'))
 if(a==='advance'){prev=home;return finish(await send('continuar'))}
 if(a==='response')return finish(await send('responder',{freno:fr.id,clave:fr.opciones[i].clave}))
 if(a==='reload')location.reload()
}
dlg.oncancel=e=>{e.preventDefault();if(!busy&&!locked){if(back)act(back);else dlg.close()}}
let blockUntil=0
document.onclick=async e=>{
 let b=e.target.closest('[data-a]');if(!b||busy)return
 if(e.detail && performance.now() < blockUntil && /^response/.test(b.dataset.a))return
 $('#toast').textContent=''
 busy=true;document.body.classList.add('busy')
 try{
  await act(b.dataset.a)
  if(/^response/.test(b.dataset.a))blockUntil=performance.now()+240
 }catch(err){if(dlg.open)$('#error').textContent=err.message;else toast(err.message)}
 finally{busy=false;document.body.classList.remove('busy')}
}
async function init(){
 for(let x of all('[data-a="menu"]'))x.innerHTML=icon('menu',26)
 for(let id of ['close','back','save'])$('#'+id).innerHTML=icon(id)
 await send('nuevaPartida',{semilla:1,zona:'berazategui',estilo:'atacante',arranque:'deAdolescente',nombre:'Nico',familia:'media',sexo:'m'})
 await send('ajustes',{partidosEnVivo:'ninguno',autoguardar:false})
 for(let [dia,tipo] of [['lunes','club'],['martes','fisico'],['miércoles','club'],['jueves','descanso'],['viernes','club']]){
 await send('poner',{dia:dia.replace('é','e'),franja:'tarde',actividad:tipo==='descanso'?{tipo}:{tipo,intensidad:'normal',...(tipo==='fisico'?{ejercicios:['fisicoVelocidad']}:{})}})
 }
 await refresh();$('#load').textContent=''
}
init().catch(e=>$('#load').textContent=e.message)
