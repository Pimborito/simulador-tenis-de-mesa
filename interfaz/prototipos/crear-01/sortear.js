// El mensaje propio de crear: arma una vida cualquiera en otra partida, solo para ver a quién inventa el juego. La de verdad no se toca. Corre en el trabajador.
import { crearJuego } from '../../../api/juego.js';

export async function sortear() {
  const otro = crearJuego(); const { estado: { opciones } } = await otro.enviar({ tipo: 'estado' }); // con una vida abierta, la de verdad ya no trae las opciones
  const { ok, motivo, estado } = await otro.enviar({ tipo: 'nuevaPartida', semilla: Math.floor(Math.random() * 1e9), arranque: 'deAdolescente' });
  return ok ? { ok, persona: estado.persona, opciones } : { ok, motivo };
}
