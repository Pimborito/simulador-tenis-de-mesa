// Junta todo lo que se ve: el salón, los dos jugadores, la pelota, las zonas, la cámara y el acabado. No sabe de reglas ni de elecciones.
import * as T from '../lib/three.module.min.js';
import { leerMallas } from './mallas.js';
import { crearSombras } from './sombras.js';
import { crearSalon } from './salon.js';
import { crearJugador } from './jugador.js';
import { crearPelota } from './pelota.js';
import { crearZonas } from './zonas.js';
import { crearCamara } from './camara.js';
import { crearAcabado } from './acabado.js';

const RIVAL = { piel: '#d98854', camiseta: '#2f6f8f', contraste: '#173a4d', pelo: 4, contextura: 1.06 };
const USUARIO = { piel: '#e89a60', camiseta: '#8c2536', contraste: '#4d1420', pelo: 0 };
const PIXELES = 2300000; // lo máximo que dibuja, aunque la pantalla tenga más

export async function crearEscena(lienzo) {
  const [club, gente] = await Promise.all([leerMallas(new URL('../recursos/salon.gz', import.meta.url)), leerMallas(new URL('../recursos/jugador.gz', import.meta.url))]);
  const renderer = new T.WebGLRenderer({ canvas: lienzo, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = T.LinearSRGBColorSpace; // los materiales ya entregan el color de pantalla
  renderer.autoClear = false;
  T.ColorManagement.enabled = false;
  renderer.setClearColor(0x050d14, 1);

  const sombras = crearSombras(renderer);
  const comunes = { ...sombras.uniformes, tension: { value: 0 } };
  const salon = crearSalon(club, comunes);
  const jugadores = { usuario: crearJugador(gente, comunes, USUARIO, 180), rival: crearJugador(gente, comunes, RIVAL, 0) };
  const pelota = crearPelota(comunes);
  const zonas = crearZonas();
  const camara = crearCamara();
  const acabado = crearAcabado(renderer);

  const escena = new T.Scene();
  escena.add(salon.grupo, jugadores.usuario.grupo, jugadores.rival.grupo, zonas.grupo, pelota.grupo);
  const enSombra = new T.Scene(); // lo que tapa la luz
  enSombra.add(salon.sombra);

  let calidad = 1; let medida = [1, 1]; let acabadoDeHoy;
  function ajustar(ancho, alto) {
    medida = [ancho, alto];
    const densidad = Math.min(window.devicePixelRatio, 2.25, Math.sqrt(PIXELES / (ancho * alto))) * calidad;
    renderer.setPixelRatio(densidad);
    renderer.setSize(ancho, alto, false);
    acabado.ajustar(lienzo.width, lienzo.height);
    camara.ajustar(ancho, alto);
  }

  return {
    jugadores, zonas, camara,
    ajustar,
    tamano: () => `${lienzo.width} × ${lienzo.height}`,
    /** Baja o sube la definición sin tocar el tamaño en pantalla. */
    cambiarCalidad(k) { calidad = k; ajustar(...medida); },
    /**
     * @param {{ rival: boolean, usuario: boolean, tuBrazo: boolean }} que quién se ve de cuerpo entero, y si el usuario muestra al menos el brazo
     */
    verJugadores({ rival, usuario, tuBrazo }) { jugadores.rival.ver(rival); jugadores.usuario.ver(usuario, tuBrazo); },
    /** Acomoda todo como está en el momento `t` de la jugada. */
    mover({ jugada, t, dt, dtReal, tiempo, lento, tension, tapado, repeticion }) {
      comunes.tension.value = tension;
      const pies = {};
      for (const quien of ['usuario', 'rival']) {
        const { x, y } = jugada.pies(quien, t);
        pies[quien] = new T.Vector3(x, y, 0);
        jugadores[quien].poner(jugada.accion(quien, t), pies[quien], tiempo + (quien === 'rival' ? 0.3 : 0));
      }
      const donde = (cuando) => {
        const { x, y, z, tramo } = jugada.pelota(cuando);
        return { lugar: new T.Vector3(x, y, z), efecto: tramo.efecto, giro: tramo.giro, sentido: tramo.sentido, visible: true };
      };
      const lugar = donde(t).lugar;
      const distancia = camara.seguir(dtReal, { pelota: lugar, usuario: pies.usuario, lento, tapado, repeticion, tiempo });
      pelota.poner(donde, t, dt, camara.camara);
      zonas.avanzar(dtReal, tiempo);
      const repite = repeticion !== null;
      acabadoDeHoy = { foco: distancia + (repite ? 0 : 0.6), rango: repite ? 1.5 : 1.35 - 0.35 * lento, tension, lento };
    },
    dibujar() {
      for (const j of Object.values(jugadores)) { j.enSombra(true); enSombra.add(j.grupo); }
      sombras.dibujar(enSombra);
      for (const j of Object.values(jugadores)) { j.enSombra(false); escena.add(j.grupo); }

      acabado.dibujar(() => renderer.render(escena, camara.camara), camara.camara, acabadoDeHoy);
    },
  };
}
