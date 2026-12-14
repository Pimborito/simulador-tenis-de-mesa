// Inicio del entrenador (v0.46): "Tu semana", lo que requiere atención y lo que se puede hacer. Solo dibuja los datos de
// ui/vistas/inicio.js.

import { kick, titulo, datos, barrita, enlace, fila, bloque } from '../../kit/kit.js';

export function dibujarInicio(d) {
  const izquierda = [
    kick(`Entrenador · ${d.rol} · ${d.club}`),
    titulo(['Tu', 'semana']),
    datos([['Acciones', `${d.acciones.quedan} de ${d.acciones.total}`], ['Alumnos', `${d.alumnos.tiene} de ${d.alumnos.cupo}`]]),
    datos([['Prestigio', d.prestigio], ['Sueldo semanal', d.sueldo]]),
    barrita('Relación con tus alumnos', d.relacionMedia),
    enlace('Continuar', { mensaje: { tipo: 'continuar' } }, { clase: 'cd grande' }),
  ].join('');
  const atencion = d.avisos.length
    ? bloque(`Requiere atención · ${d.avisos.length}`, d.avisos.map((a) => fila({ ...a, destino: a.destino && { ir: a.destino.id ? `ficha/${a.destino.id}` : a.destino.pantalla } })).join(''))
    : bloque('Requiere atención', '<p class="par">Todo en orden esta semana.</p>');
  const haceres = bloque('Esta semana podés', `<div class="lista-de-enlaces">${d.haceres.map((h) => enlace(h.texto, h.destino && { ir: h.destino.pantalla }, { clase: 'cd' })).join('')}</div>`);
  return `<div class="columna media">${izquierda}</div><div class="columna ancha">${atencion}${haceres}</div>`;
}
