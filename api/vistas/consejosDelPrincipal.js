// Los consejos del principal del club a su ayudante (v0.83): los calcula engine/entrenador/consejosDelPrincipal.js y acá se escriben para la pantalla,
// cada uno con el mensaje de la API que lo hace y si ya está decidido esta semana.

import { CARACTERES_PROFE, ESPECIALIDADES_PROFE } from '../../data/clubes.js';
import { consejosDelPrincipal, seguimientoDelPrincipal } from '../../engine/entrenador/consejosDelPrincipal.js';
import { semanasMinimasParaPrincipal } from '../../engine/entrenador/ofertas.js';
import { CONSEJOS_DEL_PRINCIPAL, PUESTO_DEL_PRINCIPAL } from '../../data/consejosDelPrincipal.js';
import { llenar } from '../../engine/textos.js';
import { cantidad } from '../formato.js';
import { accionParaHacerlo } from './accionesDeAlumnos.js';
import { redondear } from './comun.js';

/** Los consejos de la semana como los ve la interfaz. */
export function consejosDelPrincipalPublicos(partida, decisiones = {}) {
  return consejosDelPrincipal(partida).consejos.map(({ tema, alumnoId, titulo, texto, seguridad, que }) => ({ tema, alumnoId, titulo, texto, seguridad, ...accionParaHacerlo(partida, decisiones, que) }));
}

/** Cómo viene para que le deje su puesto: por la relación, y lo que le falta de ayudante para que se lo pueda ofrecer. */
function puestoDelPrincipal(entrenador, relacion) {
  const { seNota, textos, faltaTiempo } = PUESTO_DEL_PRINCIPAL;
  const diferencia = relacion - CONSEJOS_DEL_PRINCIPAL.relacionInicial;
  const clave = diferencia >= seNota ? 'cerca' : diferencia <= -seNota ? 'lejos' : 'posible';
  const semanasQueFaltan = Math.max(0, semanasMinimasParaPrincipal(entrenador) - entrenador.semanasEnElRol);
  const espera = semanasQueFaltan ? ` ${llenar(faltaTiempo, { semanas: cantidad(semanasQueFaltan, 'semana') })}` : '';
  return { clave, texto: textos[clave] + espera, semanasQueFaltan };
}

/**
 * Pantalla `consejosDelPrincipal` (entrenador): quién es el principal, qué aconseja esta semana, cómo viene el ayudante siguiéndolo y si le dejaría su puesto. Pedirla no cambia
 * nada. Con `disponible: false`, el `motivo` dice por qué (ya es principal o no tiene club).
 */
export function vistaDeConsejosDelPrincipal(partida, decisiones = {}) {
  const { principal } = consejosDelPrincipal(partida);
  if (!principal) {
    const motivo = partida.entrenador.rol === 'principal' ? 'Ahora el principal sos vos.' : partida.entrenador.rol ? 'El club no tiene un entrenador principal.' : 'Todavía no trabajás en un club.';
    return { disponible: false, motivo, principal: null, puesto: null, consejos: [], seguimiento: { dados: 0, seguidos: 0, ignorados: 0 } };
  }
  const { relacion, dados, seguidos, ignorados } = seguimientoDelPrincipal(partida.entrenador, principal);
  return {
    disponible: true, motivo: null,
    principal: {
      nombre: principal.nombre, relacion: redondear(relacion),
      caracter: { clave: principal.caracter, nombre: CARACTERES_PROFE[principal.caracter]?.nombre ?? principal.caracter },
      especialidad: { clave: principal.especialidad, nombre: ESPECIALIDADES_PROFE[principal.especialidad]?.nombre ?? principal.especialidad },
    },
    puesto: puestoDelPrincipal(partida.entrenador, relacion),
    consejos: consejosDelPrincipalPublicos(partida, decisiones),
    seguimiento: { dados, seguidos, ignorados },
  };
}
