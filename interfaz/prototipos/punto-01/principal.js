// El punto de prueba: lleva el tiempo, frena para decidir y pasa a la repetición.
import * as T from './lib/three.module.min.js';
import { crearEscena } from './escena/escena.js';
import { prenderSonido, SONIDOS } from './escena/sonido.js';
import { armarJugada } from './punto/jugada.js';
import { COMIENZO, FINALES, ZONAS } from './punto/guion.js';
import { crearPantalla } from './pantalla.js';

const RITMO = 0.86;
const CAMARA_LENTA = 0.05;
const FRENO = 0.52; // en qué parte del último vuelo se frena para decidir
const ESPERA = 0.68; // hasta dónde llega como mucho mientras se piensa: siempre a la vista
const MODOS = ['paletas', 'rival'];

const lienzo = document.querySelector('#escena');
const parametros = new URLSearchParams(location.search);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let escena; let jugada; let momentoDeDecidir;
const juego = { vista: 'cargando', t: 0, ritmo: 0, tension: 0.85, lento: 0, golpe: null, eleccion: null, modo: MODOS.includes(parametros.get('jugadores')) ? parametros.get('jugadores') : 'rival' };

const pantalla = crearPantalla({
  alSeguir() { prenderSonido(); empezar(); },
  alRepetir() { juego.vista = 'repitiendo'; juego.t = Math.max(0, jugada.momentos.at(-3)?.t - 0.45 || 0); juego.desde = juego.t; juego.ritmo = 0.4; pantalla.repitiendo(); },
  alElegirGolpe(id) {
    if (juego.vista !== 'decidir') return;
    SONIDOS.elegir();
    juego.golpe = id;
    pantalla.golpeElegido(id);
    pantalla.ubicar(escena.zonas.letreros(escena.camara.camara));
    escena.zonas.mostrar(Object.fromEntries(Object.entries(ZONAS).map(([k, z]) => [k, z.tono])));
  },
  alElegirZona(zona) {
    if (juego.vista !== 'decidir' || !juego.golpe) return;
    juego.eleccion = `${juego.golpe} ${zona}`;
    jugada = armarJugada([...COMIENZO, ...FINALES[juego.eleccion].golpes], escena.jugadores, juego.t);
    juego.vista = 'jugando';
    escena.zonas.mostrar(null);
    SONIDOS.latir(false); SONIDOS.elegir();
    pantalla.jugando();
  },
  alCambiarJugadores(modo) { juego.modo = modo; pantalla.jugadores(modo); },
});

function empezar() {
  Object.assign(juego, { vista: 'jugando', t: 0, ritmo: RITMO, golpe: null, eleccion: null });
  jugada = armarJugada(COMIENZO, escena.jugadores);
  const ultimo = jugada.momentos.at(-1);
  const vuelo = jugada.tramos.find((x) => x.inicio >= ultimo.t);
  momentoDeDecidir = ultimo.t + vuelo.dura * FRENO;
  juego.tope = ultimo.t + vuelo.dura * ESPERA;
  pantalla.marcador(10, 10);
  pantalla.jugando();
}

function terminar() {
  const final = FINALES[juego.eleccion];
  const gano = final.gana === 'usuario';
  juego.vista = 'final';
  if (!juego.contado) SONIDOS.punto(gano);
  juego.contado = true;
  pantalla.marcador(gano ? 11 : 10, gano ? 10 : 11);
  pantalla.final({ gano, cuenta: final.cuenta });
}

function avanzarElTiempo(dt) {
  const { vista } = juego;
  const decidiendo = vista === 'decidir';
  // Al decidir la pelota casi se detiene y nunca llega a picar, tarde lo que tarde.
  const meta = decidiendo ? CAMARA_LENTA * Math.max(0, Math.min(1, (juego.tope - juego.t) * 12)) : vista === 'repitiendo' ? 0.42 : vista === 'final' ? 0.35 : RITMO;
  juego.ritmo += (meta - juego.ritmo) * (1 - Math.exp(-dt * (decidiendo ? 14 : 7)));
  juego.lento += ((decidiendo ? 1 : 0) - juego.lento) * (1 - Math.exp(-dt * 6));
  if (vista === 'inicio') return 0;
  const antes = juego.t;
  juego.t = Math.min(juego.t + dt * juego.ritmo, decidiendo ? juego.tope : jugada.dura);
  for (const x of jugada.tramos) {
    if (!x.suena || x.fin <= antes || x.fin > juego.t) continue;
    SONIDOS[x.suena](x.fuerza);
    if (x.suena === 'golpe' && !quieto) escena.camara.sacudir((x.fuerza ?? 0.4) ** 2);
  }
  if (vista === 'jugando' && !juego.eleccion && juego.t >= momentoDeDecidir) {
    juego.vista = 'decidir'; juego.contado = false;
    SONIDOS.latir(true);
    pantalla.decidir();
  }
  if (juego.t >= jugada.dura && (vista === 'jugando' || vista === 'repitiendo')) terminar();
  return juego.t - antes;
}

/** Cuánto de la pantalla ocupa el panel de abajo mientras se decide, en el celular: la imagen se corre hacia arriba. */
const tapado = () => (juego.vista === 'decidir' && innerWidth / innerHeight < 0.9 ? 0.3 : 0);
function ajustar() { escena.ajustar(innerWidth, innerHeight); }

// Si el dispositivo no llega, baja la definición sola.
const marcha = { cuadros: 0, desde: 0, calidad: 1 };
function medir(ahora) {
  marcha.cuadros++;
  if (ahora - marcha.desde < 1000) return;
  const fps = (marcha.cuadros * 1000) / (ahora - marcha.desde);
  pantalla.fluidez(`${Math.round(fps)} cuadros por segundo · ${escena.tamano()}`);
  if (marcha.desde && fps < 45 && marcha.calidad > 0.5 && !parametros.has('fija')) { marcha.calidad = Math.max(0.5, marcha.calidad * 0.84); escena.cambiarCalidad(marcha.calidad); }
  marcha.cuadros = 0; marcha.desde = ahora;
}

let anterior = 0;
function cuadro(ahora) {
  const dtReal = Math.min(0.05, (ahora - anterior) / 1000 || 0.016);
  anterior = ahora;
  const dt = avanzarElTiempo(dtReal);
  const repite = juego.vista === 'repitiendo';
  // Durante el punto ves tu brazo y tu paleta, como con tus ojos; en la repetición, desde afuera, a los dos.
  escena.verJugadores({ rival: juego.modo === 'rival', usuario: repite && juego.modo === 'rival', tuBrazo: !repite || juego.modo === 'rival' });
  escena.mover({ jugada, t: juego.t, dt, dtReal, tiempo: quieto ? 0 : ahora / 1000, lento: juego.lento, tension: juego.tension, tapado: tapado(), repeticion: repite ? (juego.t - juego.desde) / (jugada.dura - juego.desde) : null });
  escena.dibujar();
  if (juego.vista === 'decidir' && juego.golpe) pantalla.ubicar(escena.zonas.letreros(escena.camara.camara));
}

async function arrancar() {
  escena = await crearEscena(lienzo);
  jugada = armarJugada(COMIENZO, escena.jugadores);
  pantalla.jugadores(juego.modo);
  ajustar();
  addEventListener('resize', ajustar);
  lienzo.addEventListener('pointerdown', (e) => {
    const zona = juego.golpe && escena.zonas.en(new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), escena.camara.camara);
    if (zona) document.querySelector(`#letreros [data-id=${zona}]`)?.click();
  });
  lienzo.addEventListener('webglcontextlost', () => pantalla.error('Se cortó el dibujo en 3D. Recargá la página.'));
  juego.vista = 'inicio';
  pantalla.marcador(10, 10);
  pantalla.inicio();
  // Las pruebas manejan el reloj a mano con ?prueba.
  if (parametros.has('prueba')) { window.prueba = { juego, cuadro, get jugada() { return jugada; }, escena }; return; }
  const seguir = (ahora) => { if (!document.hidden) { cuadro(ahora); medir(ahora); } requestAnimationFrame(seguir); };
  requestAnimationFrame(seguir);
}

arrancar().catch((e) => { console.error(e); pantalla.error(`No se pudo armar la escena en 3D. ${e.message}`); });
