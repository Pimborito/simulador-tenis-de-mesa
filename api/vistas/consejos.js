// Los consejos del profe (v0.58): lo que le dice el profe del club al jugador esta semana y cómo viene siguiéndolos. Los calcula
// engine/carrera/consejos.js a partir del estado (la misma semana da siempre lo mismo); acá solo se arman los datos de la pantalla.

import { CARACTERES_PROFE, ESPECIALIDADES_PROFE } from '../../data/clubes.js';
import { personaDelProfe } from '../../engine/carrera/aspecto.js';
import { relacionActual } from '../../engine/carrera/profe.js';
import { consejosDeLaSemana } from '../../engine/carrera/consejos.js';
import { redondear } from './comun.js';

/** Un consejo como lo ve la interfaz: sin lo interno del motor (`cumple` y `real`). */
export const consejoPublico = (c) => ({ tema: c.tema, titulo: c.titulo, texto: c.texto, motivo: c.motivo, seguridad: c.seguridad, accion: c.accion });

/**
 * Pantalla `consejos` (jugador): el profe (en Mirandela, el cuerpo técnico del centro), sus consejos de la semana y el seguimiento.
 * `seguridad` (0 a 1) es qué tan seguro lo dice: con poca, el texto ya viene con un "creo que". `accion` dice qué mensaje de la API lo hace
 * (`poner`, `pedirEjercicio` o `campamento`) y con qué datos; `null` si no hay nada para hacer.
 */
export function vistaDeConsejos(partida) {
  const { usuario } = partida;
  const { profe, consejos } = consejosDeLaSemana(partida);
  const seguimiento = usuario.consejos ?? { dados: 0, seguidos: 0, ignorados: 0 };
  return {
    profe: profe ? {
      nombre: profe.nombre,
      ...personaDelProfe(profe, partida.semilla),
      caracter: { clave: profe.caracter, nombre: CARACTERES_PROFE[profe.caracter]?.nombre ?? profe.caracter },
      especialidad: { clave: profe.especialidad, nombre: ESPECIALIDADES_PROFE[profe.especialidad]?.nombre ?? profe.especialidad },
      relacion: redondear(relacionActual(usuario)),
    } : null,
    consejos: consejos.map(consejoPublico),
    seguimiento: { dados: seguimiento.dados, seguidos: seguimiento.seguidos, ignorados: seguimiento.ignorados },
    sinProfe: profe ? null : 'No hay profe que te aconseje: tu club no tiene.',
  };
}
