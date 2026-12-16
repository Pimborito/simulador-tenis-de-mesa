import { utiles } from './utiles.js';

export function crearVista(contexto) {
  const { estado, accionElegida, error, respuestaCarrera, ocupado } = contexto;
  const { e, boton, opcionesSelect } = utiles(ocupado);
function pantallaCarrera(){
 const acciones=estado?.acciones??[];
 const elegida=acciones.find(x=>x.id===accionElegida);
 const sinOpciones=elegida?.id==='material' && !elegida.parametros?.calidad?.some(o=>o.puede);
 const info={pedirPase:'El pase cambia tu club en el momento. Al cambiar se dejan las clases particulares con el profesor del club y se pierden las ofertas pendientes.',pedirClases:'El profesor puede aceptar o rechazar la solicitud. Si acepta, podrás elegir clases particulares en la planificación.',dejarClases:'Dejarás de tener clases con tu profesor actual.',pasarAFetemba:'Elegí si también querés seguir jugando el circuito TMT.',pedirRecategorizacion:'Se solicitará la recategorización según las reglas del juego.',material:'Elegí el material que usás. El costo es semanal y las opciones tienen distintos efectos en partido y recuperación.',retirarse:'Esta decisión termina tu etapa como jugador. La interfaz de entrenador todavía no está implementada.'};
 let contenido=elegida?`<p class="etiqueta">Confirmar decisión</p><h2>${e(elegida.texto)}</h2><p>${e(info[elegida.id]??'')}</p><form id="accionCarrera">${Object.entries(elegida.parametros??{}).map(([clave,lista])=>Array.isArray(lista)?`<label>${clave==='clubId'?'Club de destino':clave==='sigueEnTmt'?'Circuito TMT':e(clave)}<select name="${e(clave)}">${lista.map(o=>`<option value="${e(o.clave)}" ${o.puede===false?'disabled':''}>${e(o.texto)}${o.motivo?' · '+e(o.motivo):''}</option>`).join('')}</select></label>`:'').join('')}${sinOpciones?'<p class="suave">Por ahora no hay otra calidad disponible. Revisá los motivos en la lista.</p>':''}${error?`<p class="error" role="alert">${e(error)}</p>`:''}<div class="barra"><button class="principal" ${sinOpciones?'disabled':''}>Confirmar</button>${boton('Volver','cancelarAccion')}</div></form>`:`<p class="etiqueta">Jugador · Carrera</p><h2>Mi carrera</h2><p class="suave">Estas acciones se aplican en el momento. Algunas dependen de la edad, el calendario o tus resultados.</p>${respuestaCarrera?`<p class="aviso">${e(respuestaCarrera)}</p>`:''}${error?`<p class="error" role="alert">${e(error)}</p>`:''}<div class="opciones">${acciones.map(a=>`<div class="accion-carrera">${boton(a.texto,`accionCarrera:${encodeURIComponent(a.id)}`,a.disponible?'':'no-disponible')}${a.disponible?'':`<small>${e(a.motivo??'No disponible')}</small>`}</div>`).join('')}</div><div class="barra">${boton('Volver a la semana','cerrarCarrera','principal')}</div>`;
 return `<div class="fondo"><section class="dialogo carrera">${contenido}</section></div>`
}
return { pantallaCarrera };
}
