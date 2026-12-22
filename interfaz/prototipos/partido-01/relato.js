// Lo que pasó, en palabras y en números. Funciones puras sobre los puntos que entrega la API.

export const limpio = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const apellido = (nombre) => nombre.split(' ').slice(1).join(' ') || nombre;
const minuscula = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const EFECTO = { ninguno: 'sin efecto', cortado: 'cortada', topeado: 'topeada', lateral: 'con efecto lateral' };
const ERROR = { red: 'a la red', largo: 'larga', ancho: 'afuera por el costado' };
const HACIA = { derecha: 'derecha', reves: 'revés' };
/** Una zona es siempre del que recibe: "a tu revés" o "a su revés". */
export const aDonde = (zona, recibe) => (zona === 'medio' ? 'al medio' : `a ${recibe === 'usuario' ? 'tu' : 'su'} ${HACIA[zona]}`);

/** El golpe con el que se definió el punto: si fue ganadora, el anterior al que no llegó. */
export const golpeQueDefine = (punto) => punto.golpes.at(punto.motivo === 'ganador' && punto.golpes.length > 1 ? -2 : -1);

/** Los golpes que se vieron: en una ganadora, el último de la API es el que no llegó y no se muestra. */
export const golpesVisibles = (punto) => (punto.motivo === 'ganador' && punto.golpes.length > 1 ? punto.golpes.slice(0, -1) : punto.golpes);

/** @returns {{ titulo: string, texto: string }} cómo terminó el punto */
export function comoTermino(punto, rival) {
  const golpe = golpeQueDefine(punto);
  const titulo = punto.ganoElUsuario ? 'Punto tuyo' : `Punto de ${apellido(rival.nombre)}`;
  if (punto.motivo === 'ganador') return { titulo, texto: `${golpe.nombre} ${aDonde(golpe.zona, golpe.quien === 'usuario' ? 'rival' : 'usuario')}, ganadora` };
  const que = golpe.fase === 'saque' ? 'saque' : minuscula(golpe.nombre);
  return { titulo, texto: `Error ${punto.falla === 'usuario' ? 'tuyo' : `de ${apellido(rival.nombre)}`}: ${que}${golpe.tipoDeError ? `, ${ERROR[golpe.tipoDeError]}` : ''}` };
}

/** La pelota que le llega al usuario, y cómo está parado para jugarla. */
export function pelotaQueLlega(golpe, posicion) {
  const { pelota } = golpe;
  const rapidez = pelota.velocidad >= 0.7 ? 'rápida' : pelota.velocidad <= 0.3 ? 'lenta' : null;
  const rasgos = [EFECTO[pelota.efecto] + (pelota.efecto !== 'ninguno' && pelota.intensidad >= 0.8 ? ' con mucho efecto' : ''), rapidez, pelota.profundidad === 'media' ? null : pelota.profundidad, pelota.altura === 'alta' ? 'alta' : null].filter(Boolean);
  const donde = pelota.zonaFina === 'codo' ? 'al codo' : `${pelota.zonaFina.startsWith('angulo') ? 'abierta ' : ''}${aDonde(golpe.zona, 'usuario')}`;
  const cuerpo = posicion.equilibrio < 0.6 ? 'Llegás desacomodado.' : posicion.cercania === 'lejos' ? 'Estás lejos de la mesa.' : '';
  return { titulo: `${golpe.nombre} ${donde}`, texto: mayuscula(`${rasgos.join(', ')}.`), cuerpo };
}

/** Si el que viene es un punto de set o de partido, y de quién. */
export function pesoDelPunto({ marcador: [yo, el], sets: [mios, suyos], puntoClave }, mejorDe) {
  const gana = (a, b) => a >= 10 && a > b;
  const paraGanar = Math.ceil(mejorDe / 2);
  if (gana(yo, el)) return { texto: mios + 1 === paraGanar ? 'Punto de partido para vos' : 'Punto de set para vos', clave: 'favor' };
  if (gana(el, yo)) return { texto: suyos + 1 === paraGanar ? 'Punto de partido en contra' : 'Punto de set en contra', clave: 'contra' };
  return puntoClave ? { texto: 'Punto importante', clave: 'favor' } : null;
}

export const terminaElSet = ([a, b]) => Math.max(a, b) >= 11 && Math.abs(a - b) >= 2;

/** El resumen del partido: los números y sus golpes con más ganadoras y con más errores. */
export function resumenDe(puntos) {
  const cuenta = (f) => puntos.filter(f).length;
  const golpes = {};
  for (const p of puntos) {
    const g = golpeQueDefine(p);
    if (g.quien !== 'usuario') continue;
    const fila = (golpes[g.nombre] ??= { nombre: g.nombre, ganados: 0, errores: 0 });
    if (p.ganoElUsuario) fila.ganados += 1; else fila.errores += 1;
  }
  const filas = Object.values(golpes);
  const mayor = (k) => filas.filter((f) => f[k]).sort((a, b) => b[k] - a[k])[0] ?? null;
  return {
    numeros: [
      ['Ganadoras', cuenta((p) => p.motivo === 'ganador' && p.ganoElUsuario), cuenta((p) => p.motivo === 'ganador' && !p.ganoElUsuario)],
      ['Errores', cuenta((p) => p.motivo !== 'ganador' && p.falla === 'usuario'), cuenta((p) => p.motivo !== 'ganador' && p.falla === 'rival')],
      ['Ganados sacando', cuenta((p) => p.sacaElUsuario && p.ganoElUsuario), cuenta((p) => !p.sacaElUsuario && !p.ganoElUsuario)],
      ['Puntos', cuenta((p) => p.ganoElUsuario), cuenta((p) => !p.ganoElUsuario)],
    ],
    ganadoras: mayor('ganados'), errores: mayor('errores'),
    clave: puntos.filter((p) => terminaElSet(p.marcador)),
    largo: [...puntos].sort((a, b) => b.golpes.length - a.golpes.length)[0] ?? null,
  };
}

/** Lo que ya le descubrió al rival, en una frase. `nombres`: el de cada golpe por su clave. */
export const tendencia = (t, nombres) => `${t.tipo === 'saques' ? 'Saca' : 'Recibe con'} ${minuscula(nombres[t.golpe] ?? t.golpe)} ${aDonde(t.zona, 'usuario')}, ${t.porcentaje} %`;
