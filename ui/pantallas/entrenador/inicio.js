// Inicio del entrenador (v0.46): "Tu semana", lo que requiere atención, las competencias de los alumnos y lo que se puede
// hacer con su costo. Solo dibuja los datos de ui/vistas/inicio.js. En celular el boceto es más corto: no lleva prestigio,
// sueldo, competencias ni costos, y las acciones van en dos columnas.

import { kick, titulo, datos, enlace, fila, bloque, esc } from '../../kit/kit.js';

export function dibujarInicio(d) {
  const izquierda = [
    kick(`Entrenador · ${d.rol} · ${d.club}`),
    titulo(['Tu', 'semana']),
    datos([['Acciones', `${d.acciones.quedan} de ${d.acciones.total}`], ['Alumnos', `${d.alumnos.tiene} de ${d.alumnos.cupo}`]]),
    datos([['Prestigio', d.prestigio], ['Sueldo semanal', d.sueldo]], 'solo-pc'),
    enlace('Continuar', { mensaje: { tipo: 'continuar' } }, { clase: 'cd grande' }),
  ].join('');
  const atencion = d.avisos.length
    ? bloque(`Requiere atención · ${d.avisos.length}`, d.avisos.map((a) => fila({ ...a, destino: a.destino && { ir: a.destino.id ? `ficha/${a.destino.id}` : a.destino.pantalla } })).join(''), 'ancho')
    : bloque('Requiere atención', '<p class="par">Todo en orden esta semana.</p>');
  const competencias = bloque('Competencias de tus alumnos', (d.competencias.length
    ? d.competencias.map((c) => `<div class="competencia"><span>${esc(c.texto)}</span><span class="aparte">${esc([c.dia, c.enVivo ? 'en vivo' : ''].filter(Boolean).join(' · '))}</span></div>`).join('')
    : '<p class="par">Esta semana no juegan.</p>') + enlace('A dónde vas', { ir: 'presencia' }), 'ancho solo-pc');
  const haceres = bloque('Esta semana podés', `<div class="haceres">${d.haceres.map((h) => `<div class="hacer">${enlace(h.texto, h.destino && { ir: h.destino.pantalla })}<span class="aparte solo-pc">${esc(h.costo)}</span></div>`).join('')}</div>`, 'ancho');
  return `<div class="columna media">${izquierda}</div><div class="columna ancha">${atencion}${competencias}</div><div class="columna estrecha">${haceres}</div>`;
}
