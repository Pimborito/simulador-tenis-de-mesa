import { utiles } from './utiles.js';

export function crearVista(contexto) {
  const { ranking, ocupado } = contexto;
  const { e, boton, opcionesSelect } = utiles(ocupado);
function pantallaRanking(){
 if(!ranking)return '';const r=ranking;
 const lista=filas=>`<div class="tabla"><table><thead><tr><th>Puesto</th><th>Jugador</th><th>Puntos</th></tr></thead><tbody>${filas.map(f=>`<tr><td>${e(f.posicion)}</td><td>${e(f.nombre)}${f.esVos?' · Vos':''}</td><td>${e(f.puntos)}</td></tr>`).join('')}</tbody></table></div>`;
 return `<div class="fondo"><section class="dialogo ranking"><p class="etiqueta">Mi carrera · Competencias</p><h2>Mi ranking</h2><div class="bloque"><h3>Circuito TMT</h3>${r.tmt?`<p>Rating · <strong>${e(r.tmt.rating)}</strong><br>Torneos · <strong>${e(r.tmt.torneos)}</strong></p>`:'<p class="suave">Todavía no tenés rating TMT. El juego lo asigna cuando corresponde después de competir.</p>'}</div><div class="bloque"><h3>Federación · FeTeMBA</h3>${r.federado?`<p>División · <strong>${e(r.division)}</strong><br>Puntos · <strong>${e(r.puntos)}</strong><br>Tu puesto · <strong>${e(r.posicionEnLaDivision)} de ${e(r.deCuantos)}</strong></p><h4>Primeros de tu división</h4>${lista(r.primeros)}<h4>Alrededor de tu posición</h4>${lista(r.alrededor)}`:'<p class="suave">Todavía no competís en FeTeMBA. Podés consultar los requisitos en Mi carrera.</p>'}</div><p class="suave">El ranking mundial y el Ranking Nacional no están incluidos en esta pantalla.</p><div class="barra">${boton('Volver a la semana','cerrarRanking','principal')}</div></section></div>`
}
return { pantallaRanking };
}
