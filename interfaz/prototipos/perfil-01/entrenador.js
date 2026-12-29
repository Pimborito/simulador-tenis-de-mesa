// El perfil del entrenador: se abre tocándose a uno mismo en la oficina. Como el del jugador, con lo suyo en la ficha.
// Qué lee de la API y qué hace cada botón; el manejo del papel está en `comun/objetos/pantalla.js`.

import { crearPantalla } from '../comun/objetos/pantalla.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { perfilDeEntrenadorALaVista } from './datos-del-entrenador.js';
import { comoQueda } from './vistas/estudio.js';
import { PESTANAS } from './vistas/entrenador.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar, ver }) {
  const [[inicio, atributos, cursos, economia, vida], { estado }] = await Promise.all([Promise.all(['inicio', 'atributosDelEntrenador', 'cursos', 'economia', 'estudioYTrabajo'].map(ver)), enviar('estado')]);
  const { aspecto, sexo, mano, edad } = estado.persona;
  const como = { aspecto, sexo, mano, edad, ropa: await ropaDe(clubDeHoy(inicio)), entrenador: true };
  const [cara, entero] = await Promise.all([retratoDe(como, { encuadre: 'cara' }), retratoDe(como, { encuadre: 'entero' })]);
  // cada barba, puesta en su propia cara
  const barba = estado.acciones?.find((a) => a.id === 'cambiarBarba' && a.disponible);
  const barbas = await Promise.all((barba?.parametros.barba ?? []).map(async (b) => ({ ...b, foto: await retratoDe({ ...como, aspecto: { ...aspecto, barba: b.clave } }, { encuadre: 'cara' }) })));
  return perfilDeEntrenadorALaVista({ barbas, estado, inicio, atributos, cursos, economia, vida, cara, entero });
}

export const pantalla = crearPantalla({
  etapa: 'entrenador', lugar: { titulo: 'Mi perfil', nombre: 'La oficina, atrás' }, primero: 'quien',
  hojas: ['../comun/objetos/ficha', ...['perfil', 'carnet', 'nivel', 'barba', 'atributos', 'estudio', 'etapa', 'entrenador'].map((h) => `estilos/${h}`)].map((h) => aca(`${h}.css`)),
  leer, vista: () => '', objetos: PESTANAS,
  fotosDe: ({ figura, quien }) => [figura.foto, quien.retrato, ...quien.barbas.map((b) => b.foto)],
  alAbrir: () => ({ vidaElegida: {}, abierto: null, temas: [] }),
  acciones({ estado, dibujar, mandar }) {
    const accion = (id, parametros, texto) => mandar('accion', { id, parametros }, texto);
    return {
      barba: (cual) => accion('cambiarBarba', { barba: cual }, 'Listo: así quedaste.'),
      detalle(cual) { estado.abierto = estado.abierto === cual ? null : cual; dibujar(); },
      /** Los dos últimos que tocó: un tercero reemplaza al primero. */
      tema(cual) { estado.temas = estado.temas.includes(cual) ? estado.temas.filter((t) => t !== cual) : [...estado.temas, cual].slice(-estado.datos.pasantia.maximoDeTemas); dibujar(); },
      irse: () => mandar('pasantia', { temas: estado.temas }, 'Listo: te vas esta semana.'),
      quedarse: () => mandar('pasantia', { ir: false }, 'Listo: no vas.'),
      elegirVida(cual) { const [que, clave] = cual.split(':'); estado.vidaElegida = { ...estado.vidaElegida, [que]: clave }; dibujar(); },
      cambiarVida() { const { estudio, trabajo, carrera } = comoQueda(estado.datos.estudio, estado.vidaElegida); return accion('estudiarYTrabajar', { estudio, trabajo, ...(estudio !== 'nada' && { carrera }) }, 'Listo: ya cuenta para esta semana.'); },
    };
  },
});
