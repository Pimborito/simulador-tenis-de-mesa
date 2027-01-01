// La pizarra de la oficina, con tres hojas: los alumnos del entrenador, su escuelita y los chicos que se pueden ir a ver. En la primera se toca una foto y sale la
// ficha, con lo que se hace con él esta semana, cómo juega y cómo está. La segunda es el patio de la escuelita (lo suyo está en `escuelita-01/`). En la tercera se
// toca un chico y sale su informe, para ir a verlo o invitarlo al grupo.
// Qué lee de la API y qué hace cada botón; el manejo del papel está en `comun/objetos/pantalla.js`.

import { crearPantalla } from '../comun/objetos/pantalla.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { accionesDeLaEscuelita, alCerrarUnaFicha, alEscribirEnLaEscuelita } from '../escuelita-01/acciones.js';
import { escuelitaALaVista } from '../escuelita-01/datos.js';
import { dibujarElPatio, vistaDeAhora, VISTA_PARADA } from '../escuelita-01/dibujo.js';
import { FICHAS } from '../escuelita-01/vistas/fichas.js';
import { patio } from '../escuelita-01/vistas/patio.js';
import { chicosALaVista } from './datos-de-chicos.js';
import { pizarraALaVista } from './datos.js';
import { fichaDelAlumno } from './vistas/alumno.js';
import { fichaDelChico } from './vistas/chico.js';
import { chicos } from './vistas/chicos.js';
import { pizarra } from './vistas/pizarra.js';
import { solapas } from './vistas/solapas.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

/** Todos con la remera del club. */
const fotoDe = ({ aspecto, sexo, edad, mano }, ropa, encuadre) => retratoDe({ aspecto, sexo, edad, mano, ropa }, { encuadre });

/** La escuelita con las fotos de quienes salieron de ahí y su dibujo, que se arma recién cuando se la mira. */
async function laEscuelita(vista, { persona }, ropa) {
  const datos = escuelitaALaVista(vista);
  const { talento, pasaron } = datos;
  if (talento) [datos.talentoCara, datos.talentoEntero] = await Promise.all(['cara', 'entero'].map((encuadre) => fotoDe(talento, ropa, encuadre)));
  await Promise.all(pasaron.talentos.filter((t) => t.aspecto).map(async (t) => { t.cara = await fotoDe(t, ropa, 'cara'); }));
  const { aspecto, sexo, edad } = persona; const dibujos = {};
  datos.lienzo = () => (dibujos[vistaDeAhora()] ??= dibujarElPatio(datos.patio, vistaDeAhora(), { aspecto, sexo, edad, ropa }));
  return datos;
}

/** La cara de un chico con la remera de su club. */
const caraDelChico = async (chico) => fotoDe(chico, await ropaDe(chico.club), 'cara');

const HOJAS = { alumnos: pizarra, escuelita: (datos) => patio(datos.escuelita), chicos: (datos) => chicos(datos.chicos) };

async function leer({ enviar, ver }) {
  const [plantel, inicio, entrenamientos, economia, escuelita, scouting, { estado }] = await Promise.all([ver('plantel'), ver('inicio'), ver('entrenamientoDeAlumnos'), ver('economia'), ver('escuelita'), ver('scouting'), enviar('estado')]);
  const fichas = await Promise.all(plantel.alumnos.map(async ({ id }) => (await enviar('ver', { pantalla: 'ficha', id })).datos));
  const datos = pizarraALaVista({ plantel, fichas, entrenamientos, estado, economia, acciones: inicio.acciones });
  const ropa = await ropaDe(datos.club);
  await Promise.all(datos.alumnos.map(async (a) => { a.cara = await fotoDe(a, ropa, 'cara'); }));
  const suya = await laEscuelita(escuelita, estado, ropa);
  const deAfuera = chicosALaVista(scouting);
  return { ...datos, ropa, chicos: deAfuera, chico: deAfuera.porId, escuelita: suya, volante: suya, clases: suya, talento: suya, pasaron: suya }; // las fichas de la escuelita miran todas lo mismo
}

/** La lista de una decisión con ese chico puesto o sacado: la API la reemplaza entera. */
const cambiarEnLaLista = (lista, id) => (lista.includes(id) ? lista.filter((otro) => otro !== id) : [...lista, id]);
const aQuien = ({ objeto }) => objeto.split(':')[1];
const LISTO = { charlas: 'una charla', psicologo: 'el psicólogo', videos: 'un video', kinesiologia: 'kinesiología' };

export const pantalla = crearPantalla({
  lugar: { titulo: 'La pizarra', nombre: 'La pizarra' }, etapa: 'entrenador',
  hojas: ['../comun/objetos/ficha', '../perfil-01/estilos/atributos', '../perfil-01/estilos/estado', ...['pizarra', 'alumno', 'chicos'].map((h) => `estilos/${h}`), '../escuelita-01/estilos/escuelita'].map((h) => aca(`${h}.css`)),
  leer, vista: (datos, s) => `${solapas(s.hoja, datos.escuelita.avisa)}${HOJAS[s.hoja](datos)}`,
  objetos: { alumno: { vista: fichaDelAlumno }, chico: { vista: fichaDelChico }, ...FICHAS },
  fotosDe: ({ alumnos }) => alumnos.map((a) => a.cara),
  async antesDeAbrir(cual, estado) {
    const [que, id] = cual.split(':'); if (que !== 'alumno' && que !== 'chico') return;
    const quien = estado.datos[que][id];
    estado.entero = await fotoDe(quien, que === 'chico' ? await ropaDe(quien.club) : estado.datos.ropa, 'entero'); await bajarFotos([estado.entero]); estado.pestana = 'semana';
  },
  alEmpezar: (parte) => ({ hoja: Object.hasOwn(HOJAS, parte ?? '') ? parte : 'alumnos' }), // desde la planilla se llega directo a «Ver chicos»
  alAbrir: () => ({ eligiendo: null, planAbierto: null, ...alCerrarUnaFicha() }),
  alDibujar(escena, { escuelita, chico }) {
    for (const img of escena.querySelectorAll('img[data-chico]')) caraDelChico(chico[img.dataset.chico]).then((cara) => { img.src = cara; });
    const donde = escena.querySelector('.patio-de-la-escuelita'); if (!donde) return;
    escuelita.lienzo().then((lienzo) => { if (donde.isConnected) donde.prepend(lienzo); });
  },
  alEscribir: alEscribirEnLaEscuelita,
  // al girar el aparato cambia la forma del patio: se vuelve a dibujar
  alMontar(senal, { dibujar }) { VISTA_PARADA.addEventListener('change', () => dibujar(), { signal: senal }); },
  acciones({ estado, dibujar, mandar, decir }) {
    const elAlumno = () => estado.datos.alumno[aQuien(estado)];
    return {
      ...accionesDeLaEscuelita({ estado, dibujar, mandar }),
      async hoja(cual) {
        decir('');
        if (cual === 'escuelita') await estado.datos.escuelita.lienzo();
        if (cual === 'chicos') await Promise.all(Object.values(estado.datos.chico).map(caraDelChico)); // pintadas antes de mostrarlos
        estado.hoja = cual; dibujar({ arriba: true });
      },
      mirar(id) { const { puestas, porId } = estado.datos.chicos; return mandar('decidir', { decision: { scouting: cambiarEnLaLista(puestas.scouting, id) } }, porId[id].mirar.hecho ? 'Ya no vas a ir a verlo.' : `Anotado: esta semana vas a ver a ${porId[id].nombre}.`); },
      invitar(id) { const { puestas, porId } = estado.datos.chicos; return mandar('decidir', { decision: { reclutar: cambiarEnLaLista(puestas.reclutar, id) } }, porId[id].invitar.hecho ? 'Sacaste la invitación.' : `Anotado: vas a invitar a ${porId[id].nombre}.`); },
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
