// El centro de alto rendimiento del club propio (v0.129.0): qué pide y quién lo paga; ya abierto, quiénes entrenan, cuánto aprovechó cada uno, quiénes pueden entrar y los que
// pasaron. Solo lee; las reglas están en engine/club/altoRendimiento.js.

import { ALTO_RENDIMIENTO as A } from '../../data/altoRendimiento.js';
import { cuentaDelClub } from '../../engine/club/caja.js';
import { centroDe, costoSemanalDelCentro, motivoDeNoAbrirElCentro, motivoDeNoEntrar, quienPagaElCentro, recuperoDelCentro, requisitosDelCentro } from '../../engine/club/altoRendimiento.js';
import { parteAprovechada } from '../../engine/club/entrenarEnAltoRendimiento.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { informeDe } from '../../engine/entrenador/scouting.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { fechaDeLaSemana, partirNombre, pesosEnPantalla } from './comun.js';

const monto = (valor) => ({ valor: Math.round(valor), texto: pesosEnPantalla(valor) });

/** Lo que gana un alumno, para contarlo antes de abrirlo. */
const QUE_DA = [
  'Entrena todas las tardes, con mejores sparrings y mejor cuerpo técnico',
  `En dos años puede llegar un ${Math.round(A.techo.extra * 100)} % más lejos, y eso le queda aunque se vaya`,
  'Se cansa más y se lesiona un poco más: ayudan el kinesiólogo y el preparador físico',
];

const quien = (partida, j) => {
  const informe = informeDe(partida.entrenador, j);
  return {
    id: j.id, ...partirNombre(j.nombre), edad: j.edad, sexo: j.sexo, estilo: j.estilo, nivel: Math.round(nivelGeneral(j)), potencial: informe && { desde: informe.potencial[0], hasta: informe.potencial[1] },
    aprovecho: Math.round(parteAprovechada(j) * 100), cansancio: Math.round(j.estado.cansancio), lesionado: Boolean(j.estado.lesion),
  };
};

export function vistaDeAltoRendimiento(partida) {
  const { mundo, club: propio, economia, entrenador } = partida;
  const club = propio && mundo.clubes.find((c) => c.id === propio.clubId);
  const centro = centroDe(partida);
  const porSemana = costoSemanalDelCentro(economia);
  const cuenta = propio && cuentaDelClub(partida);
  const alumnos = alumnosDelEntrenador(mundo, entrenador);
  const pago = propio && !centro && quienPagaElCentro(partida);
  const motivo = motivoDeNoAbrirElCentro(partida);
  return {
    abierto: Boolean(centro), queDa: QUE_DA, lugares: A.lugares, edades: { desde: A.edades[0], hasta: A.edades[1] }, costoPorSemana: monto(porSemana),
    // Si el club lo mantiene con lo que entra regularmente (`sobra` ya descuenta el centro si está abierto).
    elClubLoMantiene: Boolean(cuenta && (centro ? cuenta.sobra >= 0 : cuenta.sobra >= porSemana)),
    abrir: centro ? null : {
      puede: !motivo, motivo, costo: monto(pago ? pago.costo : economia.indice * A.apertura), poneLaCaja: monto(pago ? pago.caja : 0), ponesVos: monto(pago ? pago.dueño : economia.indice * A.apertura),
      requisitos: requisitosDelCentro(partida).map(({ clave, motivo: texto, pide, tiene, cumple }) => ({ clave, texto, pide, tiene, cumple })),
    },
    centro: centro && {
      desde: fechaDeLaSemana(centro.desde), semanas: centro.semanas, libres: A.lugares - centro.alumnos.length, recuperoAlCerrar: monto(recuperoDelCentro(economia, club)),
      sinPagar: centro.sinPagar > 0, cierraEnSemanas: centro.sinPagar > 0 ? A.semanasSinPagarParaCerrar - centro.sinPagar : null,
      alumnos: centro.alumnos.map((a) => ({ ...quien(partida, alumnos.find((j) => j.id === a.id) ?? mundo.jugadores.find((j) => j.id === a.id)), desde: fechaDeLaSemana(a.desde), completo: Boolean(a.completo) })),
      pasaron: [...centro.pasaron].reverse().map((a) => {
        const j = mundo.jugadores.find((x) => x.id === a.id) ?? null;
        return { id: a.id, nombre: a.nombre, desde: fechaDeLaSemana(a.desde), hasta: fechaDeLaSemana(a.hasta), sigueJugando: Boolean(j && !j.retirado), nivel: j && !j.retirado ? Math.round(nivelGeneral(j)) : null };
      }),
    },
    candidatos: alumnos.filter((j) => !centro?.alumnos.some((a) => a.id === j.id) && j.edad >= A.edades[0] && j.edad <= A.edades[1])
      .map((j) => { const no = motivoDeNoEntrar(partida, j); return { ...quien(partida, j), puedeEntrar: !no, motivo: no }; })
      .sort((a, b) => b.puedeEntrar - a.puedeEntrar || b.nivel - a.nivel),
  };
}
