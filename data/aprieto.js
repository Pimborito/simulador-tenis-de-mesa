// La presión que se junta en un punto (v0.143.0; la lógica, en engine/partido/aprieto.js). Solo en el motor detallado, el de los partidos del usuario, e igual para los dos.
//
// El aprieto de un jugador va de 0 (tranquilo) a `tope`. Sube con cada pelota exigida que devuelve, y una cómoda o devolver seguro se lo saca. Con aprieto encima se falla más, sobre
// todo si se arriesga: así, exigirlo dos o tres veces seguidas termina ganando el punto, y darle una fácil lo rearma. Lo demás de este archivo hace que se note cada pelota: la fácil
// se falla menos, la difícil más y la floja se castiga. Los números están equilibrados entre ellos (`pruebas/revisiones/aprieto.js`): mover uno solo mueve cuánto gana el mejor, si
// atacar siempre domina y si el defensor se sostiene.

export const APRIETO = {
  /** Qué tan exigida es una pelota, de 0 a 1: su calidad más lo que hay que correr de costado de más (`porCorrer`, por media mesa). Hasta `desde` no exige; en `hasta`, del todo. */
  exigencia: { desde: 0.45, hasta: 0.8, porCorrer: 0.7 },

  /** Cómo se junta: con una pelota cómoda queda esta parte del que traía, y con una exigida del todo, la otra; después se suma la exigencia de esa pelota. */
  queda: { conUnaComoda: 0.25, conUnaExigida: 0.9 },
  tope: 2,
  /** Devolver seguro se lo saca de encima: con un golpe sin riesgo se va esta parte, y desde `riesgo` no se va nada. */
  alivio: { parte: 0.8, riesgo: 0.5 },

  /**
   * Cuánto más se falla con aprieto encima (en el `ajuste` del golpe). `peso` por punto de aprieto con una pelota exigida del todo y `enUnaComoda` la parte que pesa si no exige; se
   * multiplica por `sinRiesgo` + `porRiesgo` × el riesgo del golpe. El defensor vive de aguantar: con un golpe sin riesgo le pesa solo esa parte (`porEstilo`), y cuanto más sale a pegar, más se parece a los demás.
   */
  peso: 0.28, enUnaComoda: 0.2, sinRiesgo: 0.2, porRiesgo: 1.8,
  porEstilo: { atacante: 1, allround: 1, defensor: 0.1 },

  /** La pelota que deja el que viene apretado sale más floja (v0.155.0): `peso` por punto de aprieto, con lo que arriesga y lo que aguanta cada estilo, como en el error. `base` compensa el promedio. */
  enLaPelota: { peso: 0.08, base: 0.004 },

  /** Cada pelota se nota más: la difícil cuesta más y la fácil menos (desde `centro`), y también arriesgar, para que atacar siempre no sea lo mejor: más al que pega mal y menos al
   * que pega bien (`porHabilidad`, por punto desde `parejo.centro`; v0.155.0). `base` compensa el promedio. */
  dificultad: { peso: 0.5, centro: 0.5 }, riesgo: { peso: 0.45, centro: 0.45, porHabilidad: 0.028 }, base: 0.065,
  /** La pelota floja se castiga: cuánto mejor sale el golpe por lo que le falta a la que llega para `centro`. */
  castigo: { peso: 0.1, centro: 0.46 },
  /** Como ahora cada golpe pesa más, el mejor ganaría de más: la diferencia de habilidad (desde `centro`) cuenta un poco menos en el error y en la pelota que deja. */
  parejo: { enElError: 0.002, enLaPelota: 0.0025, centro: 60 },
};
