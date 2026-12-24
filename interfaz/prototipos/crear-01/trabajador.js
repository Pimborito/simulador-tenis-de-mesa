// El trabajador de esta pantalla: el de las vidas guardadas y, además, `sortear`, que crea una vida cualquiera en otra partida solo para ver a quién inventa el juego. La de verdad no se toca.
import { crearJuego } from '../../../api/juego.js';
import { atender } from '../comun/vidas/atender.js';

atender({
  async sortear() {
    const { ok, motivo, estado } = await crearJuego().enviar({ tipo: 'nuevaPartida', semilla: Math.floor(Math.random() * 1e9), arranque: 'deAdolescente' });
    return ok ? { ok, persona: estado.persona } : { ok, motivo };
  },
});
