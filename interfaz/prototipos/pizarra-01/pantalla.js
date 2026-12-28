// La pizarra de la oficina: los alumnos del entrenador. Se toca una foto y sale su ficha, con lo que se hace con él esta semana, cómo juega y cómo está.
// Qué lee de la API y qué hace cada botón; el manejo del papel está en `comun/objetos/pantalla.js`.

import { crearPantalla } from '../comun/objetos/pantalla.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { pizarraALaVista } from './datos.js';
import { fichaDelAlumno } from './vistas/alumno.js';
import { pizarra } from './vistas/pizarra.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

/** Todos con la remera del club. */
const fotoDe = ({ aspecto, sexo, edad, mano }, ropa, encuadre) => retratoDe({ aspecto, sexo, edad, mano, ropa }, { encuadre });

async function leer({ enviar, ver }) {
  const [plantel, inicio, entrenamientos, economia, { estado }] = await Promise.all([ver('plantel'), ver('inicio'), ver('entrenamientoDeAlumnos'), ver('economia'), enviar('estado')]);
  const fichas = await Promise.all(plantel.alumnos.map(async ({ id }) => (await enviar('ver', { pantalla: 'ficha', id })).datos));
  const datos = pizarraALaVista({ plantel, fichas, entrenamientos, estado, economia, acciones: inicio.acciones });
  const ropa = await ropaDe(datos.club);
  await Promise.all(datos.alumnos.map(async (a) => { a.cara = await fotoDe(a, ropa, 'cara'); }));
  return { ...datos, ropa };
}

const aQuien = ({ objeto }) => objeto.split(':')[1];
const LISTO = { charlas: 'una charla', psicologo: 'el psicólogo', videos: 'un video', kinesiologia: 'kinesiología' };

export const pantalla = crearPantalla({
  lugar: { titulo: 'La pizarra', nombre: 'La pizarra' }, vuelve: { pantalla: 'oficina', lugar: 'Oficina' },
  hojas: ['../comun/objetos/ficha', '../perfil-01/estilos/atributos', '../perfil-01/estilos/estado', ...['pizarra', 'alumno'].map((h) => `estilos/${h}`)].map((h) => aca(`${h}.css`)),
  leer, vista: pizarra, objetos: { alumno: { vista: fichaDelAlumno } },
  fotosDe: ({ alumnos }) => alumnos.map((a) => a.cara),
  async antesDeAbrir(cual, estado) { const a = estado.datos.alumno[cual.split(':')[1]]; estado.entero = await fotoDe(a, estado.datos.ropa, 'entero'); await bajarFotos([estado.entero]); estado.pestana = 'semana'; },
  alAbrir: () => ({ eligiendo: null, planAbierto: null }),
  acciones({ estado, dibujar, mandar, decir }) {
    const elAlumno = () => estado.datos.alumno[aQuien(estado)];
    return {
      pestana(cual) { Object.assign(estado, { pestana: cual, eligiendo: null, planAbierto: null }); decir(''); dibujar({ arriba: true }); },
      todos: () => mandar('aceptarTodos', {}, estado.datos.todosAceptados ? 'Quedaron sin aceptar.' : 'Listo: les dijiste que sí a todos.'),
      alternar(clave) {
        const a = elAlumno(); const id = a.id;
        if (clave === 'aceptarPedidos') return mandar('alternar', { clave, id }, a.pedido.aceptado ? 'Quedó sin aceptar.' : `Listo: esta semana ${a.nombre} trabaja lo que te pidió.`);
        const { hecho } = a.haceres.find((h) => h.clave === clave); return mandar('alternar', { clave, id }, hecho ? `Sacaste ${LISTO[clave]}.` : `Anotado para esta semana: ${LISTO[clave]}.`);
      },
      armar() { estado.eligiendo = estado.eligiendo ? null : elAlumno().sesion.ejercicios.map((e) => e.clave); dibujar(); document.querySelector('[data-parte=sesion]').scrollIntoView({ block: 'start' }); },
      ejercicio(clave) { const puestos = estado.eligiendo; estado.eligiendo = puestos.includes(clave) ? puestos.filter((e) => e !== clave) : [...puestos, clave]; dibujar(); },
      guardarSesion: () => mandar('sesionDelAlumno', { id: elAlumno().id, ejercicios: estado.eligiendo }, `Listo: ${elAlumno().nombre} tiene su propia sesión.`),
      conElGrupo: () => mandar('sesionDelAlumno', { id: elAlumno().id, ejercicios: null }, `${elAlumno().nombre} vuelve con el grupo.`),
      verPlan(cuando) { estado.planAbierto = estado.planAbierto === cuando ? null : cuando; dibujar(); },
      async plan(que) { const [cuando, plan] = que.split(':'); await mandar('plan', { id: elAlumno().id, cuando, plan }, 'Cambiaste cómo sale a jugar.'); },
    };
  },
});
