import { utiles } from './utiles.js';

export function crearVista(contexto) {
  const { perfil, ocupado } = contexto;
  const { e, boton, opcionesSelect } = utiles(ocupado);
function pantallaPerfil(){
 if(!perfil)return '';const d=perfil,estilos={atacante:'Atacante',allround:'All-round',defensor:'Defensor'},mano={diestra:'Derecha',zurda:'Izquierda'};
 const items=(pares)=>pares.map(([a,b])=>`<div class="dato"><small>${e(a)}</small><strong>${e(b??'—')}</strong></div>`).join('');
 return `<div class="fondo"><section class="dialogo perfil"><p class="etiqueta">Mi carrera · Jugador</p><h2>${e(d.nombre)}</h2><p class="suave">${e(d.edad)} años · ${e(estilos[d.estilo]??d.estilo)} · Mano ${e(mano[d.mano]??d.mano)} · Nivel ${e(d.nivel)}</p><div class="bloque"><h3>Mis atributos</h3>${d.grupos.map(gr=>`<h4>${e(gr.nombre)}</h4><ul class="eco-lista">${gr.atributos.map(a=>`<li><span>${e(a.nombre)}</span><strong>${e(a.valor)}</strong></li>`).join('')}</ul>`).join('')}</div><div class="bloque"><h3>Mi estado</h3><div class="resumen">${items([['Energía',d.estado.energia],['Ánimo',d.estado.animo],['Cansancio',d.estado.cansancio],['Estrés',d.estado.estres],['Ritmo',d.estado.ritmo]])}</div>${d.estado.lesion?`<p class="aviso">Lesión en ${e(d.estado.lesion.zona)} · ${e(d.estado.lesion.gravedad)} · ${e(d.estado.lesion.semanasRestantes)} semanas restantes</p>`:'<p class="suave">Sin lesión activa.</p>'}${d.estado.volviendo?`<p class="suave">Vuelta gradual · ${e(d.estado.volviendo.semanasRestantes)} semanas restantes.</p>`:''}</div><div class="bloque"><h3>Mi carrera</h3><div class="resumen">${items([['Partidos jugados',d.partidos.jugados],['Partidos ganados',d.partidos.ganados],['Lesiones',d.lesiones],['Títulos nacionales',d.titulosNacionales]])}</div><p class="suave">Esta vista muestra los datos de carrera disponibles en la API. No incluye todavía el historial completo de resultados.</p></div><div class="bloque"><h3>Reputación y seguidores</h3><div class="resumen">${items([['Local',d.reputacion.local],['Nacional',d.reputacion.nacional],['Internacional',d.reputacion.internacional],['Seguidores',d.seguidores]])}</div></div><div class="barra">${boton('Volver a la semana','cerrarPerfil','principal')}</div></section></div>`
}
return { pantallaPerfil };
}
