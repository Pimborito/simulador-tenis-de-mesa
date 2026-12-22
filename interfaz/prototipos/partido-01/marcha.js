// Cómo va el partido: junta lo que entrega cada respuesta de la API y lo convierte en una cola de cosas para mostrar, sin repetir ninguna.

import { golpesVisibles, terminaElSet } from './relato.js';

export function crearMarcha() {
  let partido = null; // el de la API, sin los puntos
  let puntos = [];
  let marcador = [0, 0];
  let sets = [0, 0];
  let parciales = [];
  let vistos = 0; // golpes ya mostrados del punto en curso
  let decidido = false; // si el usuario eligió algo en el punto en curso

  const empezar = (nuevo) => { partido = nuevo; puntos = []; marcador = [0, 0]; sets = [0, 0]; parciales = []; vistos = 0; decidido = false; };

  function anotar(punto) {
    puntos.push(punto);
    marcador = punto.marcador;
    vistos = 0;
    decidido = false;
    if (!terminaElSet(marcador)) return null;
    sets = sets.map((n, i) => n + Number(marcador[i] > marcador[1 - i]));
    parciales.push(marcador);
    const cerrado = { numero: parciales.length, marcador };
    marcador = [0, 0];
    return cerrado;
  }

  return {
    get partido() { return partido; }, get puntos() { return puntos; }, get marcador() { return marcador; }, get sets() { return sets; }, get parciales() { return parciales; },
    /** El usuario contestó algo del punto en curso. */
    decidio() { decidido = true; },
    /** Pone al día sin mostrar nada (al abrir un partido empezado). */
    ponerAlDia(nuevo, anteriores, enCurso) { empezar(nuevo); anteriores.forEach(anotar); vistos = enCurso?.length ?? 0; },

    /**
     * Las novedades de una respuesta, en orden: `golpe`, `punto`, `set` y `fin`. Los puntos en los que no decidió nada vienen con `rapido`.
     * Se anotan recién al avanzar, así el marcador cambia cuando se ve.
     */
    * novedades(respuesta) {
      const { partidoTerminado: fin } = respuesta;
      const freno = respuesta.estado.freno?.tipo === 'partidoEnVivo' ? respuesta.estado.freno : null;
      const actual = freno?.datos.partido;
      const mismo = actual && actual.numero === partido?.numero;
      for (const punto of [...(mismo ? actual.puntosNuevos : []), ...(fin?.puntosNuevos ?? [])]) {
        const rapido = !decidido;
        const golpes = golpesVisibles(punto);
        if (!rapido) for (let i = vistos; i < golpes.length; i++) yield { tipo: 'golpe', golpes, i, punto };
        const cerrado = anotar(punto);
        yield { tipo: 'punto', punto, rapido };
        if (cerrado) yield { tipo: 'set', ...cerrado };
      }
      if (fin) yield { tipo: 'fin', resultado: fin };
      if (mismo) {
        const enCurso = freno.datos.decision.situacion.puntoEnCurso ?? [];
        for (let i = vistos; i < enCurso.length; i++) yield { tipo: 'golpe', golpes: enCurso, i, situacion: freno.datos.decision.situacion };
        vistos = enCurso.length;
      } else if (actual) empezar(actual);
    },
  };
}
