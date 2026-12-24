// El catálogo de arte (v0.49): todo lo que el juego nombra y que la interfaz puede querer dibujar (íconos, ilustraciones,
// fondos), con el nombre fijo que le da el motor. Sale de los datos del juego (data/), así que no se desactualiza: si se suma
// un ejercicio o un evento de vida, aparece acá solo.
//
//   { grupos: { actividades: [{ id, nombre }], ejercicios: [...], ... }, convencion }
//
// La convención de archivos es una sugerencia: `arte/<grupo>/<id>.<ext>` (por ejemplo `arte/ejercicios/multibolaDerecha.png`).

import { ACTIVIDADES, HOBBIES } from '../data/actividades.js';
import { EJERCICIOS, INTENSIDADES } from '../data/ejercicios.js';
import { ATRIBUTOS, ESTILOS } from '../data/atributos.js';
import { FAMILIAS, FAMILIA_DE_GOLPE, SAQUES_DETALLADOS as SAQUES, RECEPCIONES_DETALLADAS as RECEPCIONES, TERCERAS_DETALLADAS as TERCERAS_BOLAS, PELOTEO_DETALLADO as GOLPES_PELOTEO, ZONAS, PLANES_TACTICOS } from '../data/golpes.js';
import { ZONAS_LESION, GRAVEDADES_LESION } from '../data/lesiones.js';
import { TIPOS_EVENTO } from '../data/calendario.js';
import { EVENTOS } from '../data/eventosDeVida.js';
import { METAS, LOGROS } from '../data/metas.js';
import { OCUPACIONES, CARRERAS } from '../data/estudioYTrabajo.js';
import { CLUBES } from '../data/clubes.js';
import { COLORES, DIBUJOS, FONDOS, FORMAS, INICIALES, PATRONES, SOLO_DE_DETALLE } from '../data/identidadDeClubes.js';
import { seConfunden } from '../engine/club/identidad.js';
import { CATEGORIAS } from '../data/categorias.js';
import { PARTIDO_EN_VIVO } from '../data/partidoEnVivo.js';
import { TIPOS_DE_FRENO } from './frenos.js';

const deObjeto = (objeto) => Object.entries(objeto).map(([id, v]) => ({ id, nombre: v.nombre ?? id }));
/** Un golpe del catálogo con la familia a la que pertenece (v0.62.3). */
const deGolpes = (objeto) => deObjeto(objeto).map((g) => ({ ...g, familia: FAMILIA_DE_GOLPE[g.id] }));
const deLista = (lista) => lista.map((x) => ({ id: x.id, nombre: x.nombre ?? x.titulo ?? x.id }));

const deNombres = (objeto) => Object.entries(objeto).map(([id, nombre]) => ({ id, nombre }));

/** Con qué se arman el escudo y la camiseta de un club que no es del catálogo, y qué colores no van juntos (v0.107.0). */
const piezasDeUnClub = () => ({
  formas: deNombres(FORMAS), fondos: deNombres(FONDOS), dibujos: deNombres(DIBUJOS), patrones: deNombres(PATRONES), maximoDeIniciales: INICIALES.maximo,
  colores: Object.entries(COLORES).map(([id, [nombre, codigo]]) => ({ id, nombre, codigo, soloDeDetalle: SOLO_DE_DETALLE.includes(id), seConfundeCon: Object.keys(COLORES).filter((otro) => otro !== id && seConfunden(id, otro)) })),
});

/** El catálogo completo. */
export function catalogoDeArte() {
  return {
    convencion: 'arte/<grupo>/<id>.<ext>',
    grupos: {
      actividades: deObjeto(ACTIVIDADES),
      pasatiempos: deObjeto(HOBBIES),
      ejercicios: deObjeto(EJERCICIOS),
      intensidades: deObjeto(INTENSIDADES),
      atributos: deObjeto(ATRIBUTOS),
      estilos: deObjeto(ESTILOS),
      saques: deGolpes(SAQUES),
      recepciones: deGolpes(RECEPCIONES),
      terceras: deGolpes(TERCERAS_BOLAS),
      golpesDelPeloteo: deGolpes(GOLPES_PELOTEO),
      familiasDeGolpe: deObjeto(FAMILIAS),
      zonasDeLaMesa: ZONAS.map((id) => ({ id, nombre: PARTIDO_EN_VIVO.zonas[id] })),
      planesTacticos: deObjeto(PLANES_TACTICOS),
      zonasDeLesion: deObjeto(ZONAS_LESION),
      gravedadesDeLesion: Object.keys(GRAVEDADES_LESION).map((id) => ({ id, nombre: id })),
      eventosDelCalendario: deObjeto(TIPOS_EVENTO),
      eventosDeVida: deLista(EVENTOS.lista),
      metas: deLista(METAS),
      logros: deLista(LOGROS),
      ocupaciones: Object.keys(OCUPACIONES).map((id) => ({ id, nombre: OCUPACIONES[id].nombre ?? id })),
      carreras: deObjeto(CARRERAS),
      categorias: deObjeto(CATEGORIAS),
      clubes: deLista(CLUBES),
      frenos: TIPOS_DE_FRENO.map((id) => ({ id, nombre: id })),
    },
    identidadDeClubes: piezasDeUnClub(),
  };
}
