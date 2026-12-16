// El jugador de prueba (v0.49): juega vidas enteras hablando solo con la API (api/juego.js), sin tocar el motor. Es la
// prueba de que con lo que la interfaz recibe alcanza para jugar de punta a punta: crear la partida, decidir, pasar semanas,
// contestar todo tipo de freno, retirarse y renacer. Decide como un jugador dedicado, parecido al decisor automático.

// Con más errores que esto la prueba se corta (algo está roto y seguir no aporta).
const TOPE_DE_ERRORES = 50;
const EDAD = { pasarAFetemba: 13, retirarseDeJugador: 40, aceptaEntrenar: 33 };

/**
 * @param {object} juego lo que devuelve crearJuego()
 * @param {object} [op]
 * @param {number} [op.vidas] cuántas vidas juega (por defecto 1)
 * @param {number} [op.semanas] tope de semanas jugadas en total (por defecto sin tope)
 * @param {number} [op.semilla]
 * @param {string} [op.partidosEnVivo] el modo de los partidos en vivo (`ninguno` por defecto: así la prueba larga no se frena; ver `ajustes`)
 * @param {boolean} [op.sinMaterial] no elige material (juega siempre con el básico; sirve para comparar)
 * @param {function} [op.alMandar] (mensaje, estado) antes de cada mensaje que puede tardar (continuar, responder, accion): sirve para dejar un rastro por si la prueba se cuelga dentro del motor
 * @param {function} [op.alTerminarSemana] ({ semana, estado, frenos }) para ir viendo cómo va
 * @returns {{ semanas: number, vidas: number, finesDeVida: Array<object>, frenos: object, errores: Array<string>, cortadaPorErrores: boolean, ultimoEstado: object }}
 *   finesDeVida: de cada vida terminada, cómo terminó (retiro, edad, patrimonio, puntaje) y la plata de sus últimos años (una foto cada 26 semanas)
 */
export function jugarConLaApi(juego, { vidas = 1, semanas: tope = Infinity, semilla = 7, alTerminarSemana = null, partidosEnVivo = 'ninguno', alMandar = null, sinMaterial = false } = {}) {
  const cuenta = { semanas: 0, frenos: {}, errores: [], finesDeVida: [] };
  let rastroDePlata = []; // las últimas fotos de la plata de la vida de hoy (para explicar cómo terminó)
  contadorDeRespuestas = 0;
  let estado = null;
  const mandar = (mensaje) => {
    if (alMandar && ['continuar', 'responder', 'accion'].includes(mensaje.tipo)) alMandar(mensaje, estado);
    const r = juego.enviar(mensaje);
    if (!r.ok) cuenta.errores.push(`${mensaje.tipo}: ${r.motivo}`);
    return r;
  };
  mandar({ tipo: 'ajustes', partidosEnVivo });
  estado = mandar({ tipo: 'nuevaPartida', semilla, arranque: 'deChico', familia: 'media' }).estado;
  let terminadas = 0;
  let guarda = 0;
  let accionesSeguidas = 0;
  let fechaDeLaAccion = null;
  let mismoFreno = { id: null, veces: 0 }; // un freno que se repite sin parar es una vida trabada

  while (cuenta.semanas < tope && guarda++ < 10_000_000) {
    if (estado.estado === 'frenoPendiente') {
      const f = estado.freno;
      mismoFreno = mismoFreno.id === f.id ? { id: f.id, veces: mismoFreno.veces + 1 } : { id: f.id, veces: 1 };
      if (mismoFreno.veces > 200) {
        cuenta.errores.push(`Freno trabado (se repite 200 veces): ${f.tipo} ${f.id} en ${estado.fechaEscrita}, ${estado.etapa}; opciones ${f.opciones.map((o) => o.clave).join('/')}`);
        break;
      }
      cuenta.frenos[f.tipo] = (cuenta.frenos[f.tipo] ?? 0) + 1;
      const r = mandar({ tipo: 'responder', freno: f.id, clave: elegir(estado, f) });
      estado = r.estado;
      // Si la opción elegida da error, el freno sigue ahí: se contesta con su valor por defecto para no quedar trabado (el error igual queda anotado).
      if (!r.ok && estado.estado === 'frenoPendiente' && estado.freno.id === f.id) estado = mandar({ tipo: 'responder', freno: f.id, clave: 'porDefecto' }).estado;
    } else if (estado.estado === 'finDeVida') {
      terminadas += 1;
      const vida = estado.vida ?? {};
      cuenta.finesDeVida.push({ numero: terminadas, fecha: estado.fechaEscrita, nombre: vida.nombre, desde: vida.desde, hasta: vida.hasta, anios: vida.anios, puntaje: vida.puntaje, retiro: vida.retiro ?? null, plata: rastroDePlata });
      rastroDePlata = [];
      if (terminadas >= vidas) break;
      const modo = terminadas % 2 === 1 ? 'heredero' : 'nuevo';
      estado = mandar({ tipo: 'accion', id: 'renacer', parametros: { modo, arranque: ['deChico', 'deAdolescente', 'deGrande'][(terminadas - 1) % 3] } }).estado;
    } else if (estado.estado === 'decidiendoSemana') {
      const hecha = accionDeLaCarrera(estado, mandar, sinMaterial);
      if (hecha) {
        // Una acción que se rechaza y se vuelve a intentar sin parar también es una vida trabada.
        accionesSeguidas = estado.fechaEscrita === fechaDeLaAccion ? accionesSeguidas + 1 : 1;
        fechaDeLaAccion = estado.fechaEscrita;
        if (accionesSeguidas > 20) { cuenta.errores.push(`Acción repetida sin avanzar (20 veces en ${estado.fechaEscrita}, ${estado.etapa})`); break; }
        estado = hecha;
        continue;
      }
      accionesSeguidas = 0;
      mandar({ tipo: 'decidir', automatico: true });
      const r = mandar({ tipo: 'continuar' });
      estado = r.estado;
      cuenta.semanas += 1;
      if (cuenta.semanas % 26 === 0) {
        const e = juego.enviar({ tipo: 'ver', pantalla: 'economia' }).datos;
        if (e) rastroDePlata = [...rastroDePlata, { fecha: estado.fechaEscrita, rol: estado.persona?.rol, edad: estado.persona?.edad, saldo: e.saldoNumero, deuda: e.deuda, enAjuste: e.enAjuste }].slice(-8);
      }
      alTerminarSemana?.({ semana: cuenta.semanas, estado, frenos: cuenta.frenos });
      if (!r.ok) break;
    } else {
      cuenta.errores.push(`Estado inesperado: ${estado.estado}`);
      break;
    }
    if (cuenta.errores.length > TOPE_DE_ERRORES) break;
  }
  return { semanas: cuenta.semanas, vidas: terminadas, finesDeVida: cuenta.finesDeVida, frenos: cuenta.frenos, errores: cuenta.errores, cortadaPorErrores: cuenta.errores.length > TOPE_DE_ERRORES, ultimoEstado: estado };
}

// Un jugador de prueba que juega los partidos en vivo: reparte las respuestas con un paso fijo (sin azar propio) y cada tanto simula el resto.
let contadorDeRespuestas = 0;
function elegirEnVivo(f, claves) {
  contadorDeRespuestas += 1;
  const sinSimular = claves.filter((c) => c !== 'simular');
  if (contadorDeRespuestas % 45 === 0 && claves.includes('simular')) return 'simular';
  return sinSimular[(contadorDeRespuestas * 7) % sinSimular.length];
}

/** Cómo contesta cada freno: lo que haría un jugador dedicado. */
function elegir(estado, f) {
  const claves = f.opciones.map((o) => o.clave);
  if (f.tipo === 'partidoEnVivo') return elegirEnVivo(f, claves);
  if (f.tipo === 'ofertaSponsor' || f.tipo === 'ofertaAuspicio') return claves.find((c) => c.startsWith('aceptar:')) ?? 'rechazar';
  if (f.tipo === 'elegirOcupacion') return claves.includes('dedicacion') && estado.persona.edad < 24 ? 'dedicacion' : f.porDefecto;
  if (f.tipo === 'ofertaEntrenador' && estado.etapa === 'jugador') return estado.persona.edad >= EDAD.aceptaEntrenar ? claves.find((c) => c.startsWith('aceptar:')) : 'rechazar';
  if (f.tipo === 'ofertaEntrenador') {
    const principal = f.opciones.find((o) => o.texto.startsWith('Principal'));
    return principal?.clave ?? f.porDefecto;
  }
  if (f.tipo === 'retiroDisponible') return estado.persona.edad >= 62 ? claves.find((c) => c !== 'seguir') : f.porDefecto;
  if (f.tipo === 'cursoDisponible') return 'anotarme';
  return f.porDefecto;
}

/** Las acciones de la carrera que toma por su cuenta. @returns {object|null} el estado nuevo si hizo una */
function accionDeLaCarrera(estado, mandar, sinMaterial = false) {
  const hay = (id) => estado.acciones.find((a) => a.id === id && a.disponible);
  if (estado.etapa === 'jugador') {
    if (hay('pasarAFetemba') && estado.persona.edad >= EDAD.pasarAFetemba) return mandar({ tipo: 'accion', id: 'pasarAFetemba', parametros: { sigueEnTmt: 'no' } }).estado;
    // Material: el mejor que puede sostener (si ya usa el mejor que puede, no cambia).
    const material = sinMaterial ? null : hay('material')?.parametros.calidad;
    const mejor = material && ['profesional', 'bueno'].map((c) => material.find((m) => m.clave === c)).find((m) => m?.puede || m?.actual);
    if (mejor && mejor.puede) return mandar({ tipo: 'accion', id: 'material', parametros: { calidad: mejor.clave } }).estado;
    if (hay('pedirRecategorizacion')) return mandar({ tipo: 'accion', id: 'pedirRecategorizacion' }).estado;
    if (hay('retirarse') && estado.persona.edad >= EDAD.retirarseDeJugador && estado.fecha.semana === 1) return mandar({ tipo: 'accion', id: 'retirarse' }).estado;
  }
  return null;
}
