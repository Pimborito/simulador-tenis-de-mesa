import { utiles } from './utiles.js';

const trazos = {
 semana:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18M8 16h3',
 perfil:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21a8 7 0 0 1 16 0',
 torneos:'M6 3h12v5a6 6 0 0 1-12 0zM6 5H2q0 7 6 7M18 5h4q0 7-6 7M12 14v6m-5 1h10',
 carrera:'M3 20V4m0 16h18M6 15l5-6 4 3 6-8m-6 0h6v6',
 mas:'M4 6h16M4 12h16M4 18h16',
 guardar:'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
 flecha:'M4 12h16m-6-6 6 6-6 6', masDia:'M5 12h14M12 5v14',
 candado:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
 lapiz:'M4 15 16 3l5 5L9 20l-6 1zM13 6l5 5',
 manana:'M3 18h18M7 15a5 5 0 0 1 10 0M12 3v3M4 7l2 2m14-2-2 2M6 21h12',
 tarde:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M3 12H1m22 0h-2M12 1v2m0 18v2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 noche:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11zM17 3v6m-3-3h6',
};
const icono = id => `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${trazos[id]}"/></svg>`;
const marca = '<div class="sello"><i></i><span>UNA VIDA<br>DE MESA</span></div>';
export function crearVista(c) {
 const { opciones, ocupado, inicio:h, plantilla, diaElegido, resultado, modo, torneos, mensaje, mensajeConsejo, seccion } = c;
 const { e, boton, opcionesSelect } = utiles(ocupado);
 const bloquear = ocupado ? 'disabled' : '';
 const ir = (texto,accion,clase='')=>`<button class="${clase}" data-accion="${accion}" ${bloquear}>${texto}</button>`;
 function menu(){
  if (!opciones) return '<p>Preparando la partida…</p>';
  const selector=(nombre,label,lista,azar=false)=>`<label>${label}<select name="${nombre}">${opcionesSelect(lista,azar)}</select></label>`;
  return `<div class="portada"><section class="poster">
   <div class="titulo"><i></i><h1>UNA VIDA<br>DE <em>MESA</em></h1>
   <p>Una carrera de tenis de mesa en Argentina</p></div></section>
   <form id="crear"><small class="kicker">Nueva partida</small><h2>Creá tu jugador</h2>
    <div class="campos"><label class="ancho">Nombre<input name="nombre" placeholder="Al azar si lo dejás en blanco"></label>
    ${selector('arranque','Comienzo',opciones.arranques)}${selector('sexo','Rama',opciones.sexos,true)}
    ${selector('zona','Zona',opciones.zonas,true)}${selector('familia','Familia',opciones.familias)}
    <div class="ancho">${selector('estilo','Estilo de juego',opciones.estilos,true)}</div></div>
    <button class="principal" ${bloquear}>${ocupado?'Preparando…':'Comenzar carrera'} ${icono('flecha')}</button>
    ${ir('Cargar partida guardada','cargar','texto')}</form></div>`;
 }
 function navegacion(){
  const nav=[['semana','Semana'],['torneos','Torneos'],['perfil','Perfil'],['carrera','Carrera'],['mas','Más']];
  return `<nav class="riel" aria-label="Juego">${marca}${nav.map(([id,t])=>ir(icono(id)+t,['perfil','carrera'].includes(id)?id:'seccion:'+id,seccion===id?'activa':'')).join('')}
  </nav>`;
 }
 function franja(f,i){
  const a=f.actividad, datos=plantilla.catalogo.find(x=>x.tipo===a.tipo);
  const nombres=(a.ejercicios||[]).map(k=>datos?.pideEjercicios?.opciones.find(x=>x.clave===k)?.nombre||k);
  if(a.intensidad)nombres.push('Intensidad '+a.intensidad);
  return `<button class="turno ${f.fija?'fijo':''}" data-accion="franja:${i}" ${f.fija?'disabled':bloquear}>
    ${icono(f.franja)}<span>${e(f.nombre)}</span><div><b>${e(f.texto)}</b>
    ${nombres.length?`<small>${e(nombres.join(' · '))}</small>`:''}</div>
    ${icono(f.fija?'candado':a.tipo==='libre'?'masDia':'lapiz')}</button>`;
 }
 function semana(){
  const dia=plantilla.dias[diaElegido];
  const eventos=[...h.competenciasDeLaSemana,...h.avisos];
  return `<div class="cancha"><section class="agenda"><h2>Tu semana</h2>
   <div class="dias">${plantilla.dias.map((x,i)=>`<button aria-label="${e(x.nombre)}" aria-pressed="${i===diaElegido}" data-accion="dia:${i}" ${bloquear}>${e(x.nombre.slice(0,3))}</button>`).join('')}</div>
   <h3>${e(dia.nombre)}</h3>${dia.franjas.map(franja).join('')}
   <div class="acciones">${boton(plantilla.campamento?.elegido?'Campamento · '+plantilla.campamento.elegido:'Campamentos','campamento','texto')}${boton('Descartar cambios','descartar','texto')}</div>
   ${plantilla.campamento?.elegido?'<p class="aviso">El campamento reemplaza la agenda y no permite torneos individuales.</p>':''}
   </section><aside class="notas"><h3>En el calendario</h3>
   ${eventos.map(x=>`<article><small class="kicker">${e(x.dia||'Aviso')}</small><b>${e(x.nombre||x.titulo)}</b>${e(x.detalle)}</article>`).join('')||'<p>Sin eventos esta semana.</p>'}
   ${ir('Ver torneos '+icono('flecha'),'seccion:torneos','texto')}
   <h3>Tu profe</h3>${h.consejosDelProfe?.map((x,i)=>`<article><b>${e(x.titulo)}</b>${e(x.texto)}<p>${e(x.accion?.texto)}</p>
   ${x.accion?.mensaje==='pedirEjercicio'?boton('Pedir ejercicio','consejoEjercicio:'+i):x.accion?.mensaje==='campamento'?boton('Ver campamentos','campamento'):''}</article>`).join('')||'<p>Sin consejos por ahora.</p>'}
   ${mensajeConsejo?`<p role="status">${e(mensajeConsejo)}</p>`:''}</aside></div>
   ${resultado.length?`<h3>Últimos partidos en vivo</h3>${resultado.map(p=>`<p>${e(p.rival?.nombre||p.rival)} · ${p.ganoElUsuario?'Victoria':'Derrota'} · ${e((p.sets||[]).map(x=>x.join('-')).join(' / '))}</p>`).join('')}`:''}`;
 }
 function competencias(){
  return `<h2>Torneos de la semana</h2><div class="barra">${boton('Mi ranking','ranking')}${boton('Historial de torneos','historial')}</div>
    ${torneos?.torneos?.map((t,i)=>`<article class="inscripcion"><div><b>${e(t.nombre)}</b>${e(t.dia)} · ${t.inscripto?'Inscripto':'Sin inscribir'} ${e([...(t.eleccion?.divisiones||[]),...(t.eleccion?.categorias||[])].join(', '))}</div>${boton(t.inscripto?'Cancelar inscripción':'Ver inscripción','torneo:'+i)}</article>`).join('')||'<p>Sin inscripciones disponibles esta semana.</p>'}
    <p>La inscripción puede tener costo y se procesa al avanzar.</p>`;
 }
 function mas(){
  return `<h2>Más opciones</h2><div class="barra">${boton('Economía','economia')}${boton('Seguimiento de pruebas','pruebas')}${boton('Guardar partida','guardar')}</div>
   <label>Jugar en vivo<select id="modo" ${bloquear}>${[['importantes','Partidos importantes'],['todos','Todos los disponibles'],['ninguno','Simular todos']].map(([v,t])=>`<option value="${v}" ${modo===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
 }
 function jugador(){
  if(!h||!plantilla)return '<p>Preparando la semana…</p>';
  const s=h.estado;
  return `<div class="partida">${navegacion()}<div class="central">
   <div class="fecha">${marca}<b>${e(h.fecha)}</b>${ir(icono('guardar')+' Guardar','guardar','texto')}</div>
   <div class="escena"><div><small>NIVEL ${e(h.nivel)}　/　${e(h.persona.edad)} AÑOS</small>
   <h1>${e(h.persona.completo||h.persona.nombre)}</h1><span>${e(h.club||'Sin club')} · ${e(h.ocupacion)}</span></div>
   ${ir('Avanzar semana '+icono('flecha'),'continuar','principal')}</div>
   <div class="forma">${[['Energía','energia'],['Ánimo','animo'],['Cansancio','cansancio'],['Estrés','estres']].map(([label,k])=>`<div>${label}<b>${e(s[k])}</b><div class="medidor"><i style="width:${Math.min(100,Math.max(0,Number(s[k])))}%"></i></div></div>`).join('')}
   ${ir('Saldo <b>'+e(h.saldo)+'</b>','economia','saldo')}</div>
   ${s.lesion?`<p class="aviso">Lesión · ${e(s.lesion.zona)}</p>`:''}
   ${s.proteccion?.kine||s.proteccion?.nutri?`<p>Protección · Kinesiología ${e(s.proteccion.kine)} sem. · Nutricionista ${e(s.proteccion.nutri)} sem.</p>`:''}
   ${mensaje?`<p class="aviso" role="status">${e(mensaje)}</p>`:''}
   ${seccion==='torneos'?competencias():seccion==='mas'?mas():semana()}
   </div></div>`;
 }
 return { menu, jugador };
}
