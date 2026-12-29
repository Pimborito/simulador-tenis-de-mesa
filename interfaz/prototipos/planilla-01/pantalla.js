// La planilla del entrenador: la semana se arma acá, con una fila por alumno y una columna por cosa. En la otra hoja, los torneos a los que acompaña.
// Qué lee de la API y qué hace cada botón; el manejo del papel está en `comun/objetos/pantalla.js`.

import { crearPantalla } from '../comun/objetos/pantalla.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { planillaALaVista } from './datos.js';
import { crearAvance } from './avance.js';
import { planilla } from './vistas/planilla.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const LEIDAS = ['plantel', 'inicio', 'entrenamientoDeAlumnos', 'economia', 'presencia', 'torneos', 'consejosDelPrincipal', 'propuestaDeLaSemana', 'redes', 'cursos', 'nivelDeVida'];

async function leer({ enviar, ver }) {
  const [leido, { estado }] = await Promise.all([Promise.all(LEIDAS.map(ver)), enviar('estado')]);
  const vistas = Object.fromEntries(LEIDAS.map((clave, i) => [clave, leido[i]]));
  const fichas = await Promise.all(vistas.plantel.alumnos.map(async ({ id }) => (await enviar('ver', { pantalla: 'ficha', id })).datos));
  const datos = planillaALaVista({ ...vistas, fichas, estado });
  const ropa = await ropaDe(datos.club);
  await Promise.all(datos.alumnos.map(async ({ aspecto, sexo, edad, mano, ...a }, i) => { datos.alumnos[i].cara = await retratoDe({ aspecto, sexo, edad, mano, ropa }, { encuadre: 'cara' }); }));
  return datos;
}

const LISTO = { charlas: 'una charla', psicologo: 'el psicólogo', videos: 'un video', kinesiologia: 'kinesiología' };

export const pantalla = crearPantalla({
  lugar: { titulo: 'La planilla', nombre: 'La planilla de la semana' }, etapa: 'entrenador',
  hojas: [aca('../comun/avisos/avisos.css'), aca('../comun/frenos/papel.css'), aca('estilos/planilla.css'), aca('estilos/balance.css')],
  leer, vista: planilla, objetos: {},
  alEmpezar: () => ({ hoja: 'semana', balance: null, pasando: null }),
  fotosDe: ({ alumnos }) => alumnos.map((a) => a.cara),
  acciones({ estado, dibujar, mandar, decir, releer, enviar, apuntes, apuntar, vidas }) {
    const alumno = (id) => estado.datos.alumnos.find((a) => a.id === id);
    return {
      ...crearAvance({ estado, dibujar, decir, releer, enviar, apuntes, apuntar, alTerminar: () => vidas.pasoLaSemana() }),
      hoja(cual) { estado.hoja = cual; decir(''); dibujar(); document.querySelector('.hoja-blanca').scrollTop = 0; },
      /** `clave|id`: un casillero de la grilla. */
      casillero(que) {
        const [clave, id] = que.split('|'); const a = alumno(id); const c = a.casilleros[clave];
        if (!c.marcado && !c.disponible) return decir(c.porQueNo, true);
        const texto = clave === 'aceptarPedidos' ? (c.marcado ? 'Quedó sin aceptar.' : `Esta semana ${a.nombre} trabaja ${c.ejercicio}.`) : c.marcado ? `Sacaste ${LISTO[clave]} de ${a.nombre}.` : `${a.nombre}: anotado ${LISTO[clave]}.`;
        return mandar('alternar', { clave, id }, texto);
      },
      redes(cuanto) { return mandar('decidir', { decision: { publicar: estado.datos.redes.veces + Number(cuanto) } }, 'Anotado.'); },
      vacaciones() { const v = estado.datos.vacaciones; if (!v.marcado && v.porQueNo) return decir(v.porQueNo, true); return mandar('vacaciones', { ir: !v.marcado }, v.marcado ? 'Te quedás esta semana.' : 'Esta semana te vas de vacaciones.'); },
      curso() { const c = estado.datos.curso; if (!c.marcado && c.porQueNo) return decir(c.porQueNo, true); return mandar('decidir', { decision: { [c.clave]: !c.marcado } }, c.marcado ? 'Sacaste el curso.' : 'Anotado.'); },
      voy(clave) { const t = estado.datos.torneos.find((x) => x.clave === clave); if (!t.vas && t.porQueNo) return decir(t.porQueNo, true); return mandar('presencia', { clave }, t.vas ? 'No vas.' : 'Anotado: vas con ellos.'); },
      /** El número de la cosa en la nota del principal: se manda el mensaje que trae la API. */
      async consejo(i) { const { mensaje, texto: _, ...resto } = estado.datos.nota.cosas[i].accion; await mandar(mensaje, resto, 'Anotado.'); },
      propuesta: () => mandar(estado.datos.nota.enUso ? 'descartarPropuesta' : 'usarPropuesta', {}, estado.datos.nota.enUso ? 'Borraste la propuesta.' : 'Pasaste en limpio tu propuesta.'),
    };
  },
});
