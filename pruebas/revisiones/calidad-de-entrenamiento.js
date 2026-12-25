// Revisión de la calidad del entrenamiento (v0.119.0): cómo se anota, cuánto mueve el techo, que lo ganado no se pierde, que los jugadores del mundo no cambian y a qué
// nivel llega la misma persona según los clubes por los que pasa. Mira engine/calidadDeEntrenamiento.js y data/calidadDeEntrenamiento.js.
// Uso: node pruebas/revisiones/calidad-de-entrenamiento.js [personas]   (1 o 2 minutos con 8; con menos, el promedio baila)
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0". La tabla compara con el techo quieto (como antes de la v0.119.0): el club
// mediano da casi lo mismo, el chico entre 1 y 2 puntos menos y el grande entre 0,3 y 1,5 más; y el que llega al grande a los 18 iguala al que siempre estuvo ahí.

import { CALIDAD_DE_ENTRENAMIENTO as C } from '../../data/calidadDeEntrenamiento.js';
import { crearAzar } from '../../engine/azar.js';
import { anotarCalidad, comoVieneEntrenando, factorDeEntrenamiento } from '../../engine/calidadDeEntrenamiento.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { profeDelJugador } from '../../engine/carrera/profe.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { nivelGeneral, techoAlcanzable } from '../../engine/jugador.js';
import { nivelGrupoClub } from '../../engine/mundo.js';
import { aplicarSesion } from '../../engine/progresion.js';
import { plantillaTipica, simularSemana } from '../../engine/semana.js';
import { crearJuego } from '../../api/juego.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const personas = argumento(0, 8);
const persona = (semilla, mas = {}) => crearPartida({ semilla, arranque: 'deChico', zona: 'caba', familia: 'media', sexo: 'm', estilo: 'allround', ...mas });

console.log('1. Cómo se anota');
{
  const p = persona(1, { mundo: { cantidadJugadores: 200 } });
  const u = p.usuario;
  verificar(factorDeEntrenamiento(u) === 1 && comoVieneEntrenando(u).clave === 'normal', 'una vida nueva (y una partida vieja) empieza en lo normal');
  jugarSemana(p, decisionesDeLaSemana(p));
  verificar(u.calidadDeEntrenamiento > 0.6 && p.mundo.jugadores.every((j) => j.calidadDeEntrenamiento === undefined), 'jugando se anota la suya, y la de los jugadores del mundo no');
  const antes = u.calidadDeEntrenamiento;
  aplicarSesion(u, { ejercicios: ['fisicoFondo'], profe: null, nivelSparring: null }, p.azar);
  verificar(u.calidadDeEntrenamiento === antes, 'lo que hace solo no cuenta');
  u.edad = 28; u.precocidad = 0;
  const con = (calidad, sesiones = 6000) => { delete u.calidadDeEntrenamiento; for (let i = 0; i < sesiones; i++) anotarCalidad(u, calidad); return factorDeEntrenamiento(u); };
  const [malo, bueno, ideal] = [con(0.7), con(1.15), con(1.6)];
  verificar(malo === C.techo[0][1] && bueno > 1.01 && ideal === C.techo.at(-1)[1], `el techo va de ${malo} a ${ideal} veces el suyo`);
  verificar(comoVieneEntrenando(u).clave === 'bueno' && con(1.6, 208) < 1.03, 'y lleva años: un año entrenando muy bien no alcanza para todo');
  const techo = techoAlcanzable(u, 'derecha');
  u.atributos.derecha = techo;
  con(0.7);
  aplicarSesion(u, { ejercicios: ['multibolaDerecha'], profe: null, nivelSparring: 50 }, p.azar);
  verificar(techoAlcanzable(u, 'derecha') < techo && u.atributos.derecha === techo, 'si después entrena peor, lo ganado no se pierde');
  const v = desempaquetar(empaquetar(p));
  verificar(v.usuario.calidadDeEntrenamiento === u.calidadDeEntrenamiento, 'se guarda');
  const { datos } = crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'fichaJugador' });
  verificar(datos.entrenamiento.clave === 'flojo' && datos.entrenamiento.texto && !/\d/.test(datos.entrenamiento.texto), `la ficha lo cuenta sin números: "${datos.entrenamiento.texto}"`);
}

console.log(`\n2. La misma persona en distintos clubes (${personas} personas, 4 sesiones por semana, de los 10 a los 28)`);
{
  const CAMINOS = { chico: () => 'porteno', mediano: () => 'fenix', grande: () => 'river', escalera: (edad) => (edad < 13 ? 'porteno' : edad < 18 ? 'fenix' : 'river') };
  const llega = (camino, semilla) => {
    const { usuario: u, mundo } = persona(semilla);
    const azar = crearAzar(semilla * 31);
    const plantilla = plantillaTipica({ edad: 15, dedicacion: 4, estilo: u.estilo, azar: crearAzar(4) });
    for (let semana = 0; semana < 52 * 18; semana++) {
      const id = camino(u.edad);
      if (u.clubId !== id) Object.assign(u, { clubId: id, profeId: null });
      const club = mundo.clubes.find((c) => c.id === id);
      simularSemana(u, plantilla, { azar, club, profe: profeDelJugador(club, u), nivelSparring: nivelGrupoClub(mundo, id) });
      u.estado.lesion = null;
      if (semana % 52 === 51) u.edad += 1;
    }
    return nivelGeneral(u);
  };
  const promedio = (camino) => { let s = 0; for (let i = 1; i <= personas; i++) s += llega(camino, i); return s / personas; };
  const curva = C.techo;
  const cambio = {};
  const nivel = {};
  for (const [nombre, camino] of Object.entries(CAMINOS)) {
    nivel[nombre] = promedio(camino);
    C.techo = [[0, 1]];
    cambio[nombre] = nivel[nombre] - promedio(camino);
    C.techo = curva;
    console.log(`      ${nombre.padEnd(9)} ${nivel[nombre].toFixed(1)} (${cambio[nombre] >= 0 ? '+' : ''}${cambio[nombre].toFixed(1)} contra el techo quieto)`);
  }
  verificar(Math.abs(cambio.mediano) < 0.8, 'el club mediano queda como antes');
  verificar(cambio.chico < -0.4 && cambio.chico > -2.5 && cambio.grande > 0.3 && cambio.grande < 2.5, 'en el chico se llega un poco menos lejos y en el grande un poco más');
  verificar(Math.abs(nivel.escalera - nivel.grande) < 0.7, 'y subiendo de club de a poco se llega a lo mismo que empezando en el grande');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
