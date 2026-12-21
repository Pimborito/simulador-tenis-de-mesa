// Revisión de los límites de atributos (v0.76.0): `estadoDeLimite` (conMargen, gananciaMinima, limiteTemporal, limiteDefinitivo), el catálogo de `ver plantilla`
// (estado de cada atributo por ejercicio y `conMargen`), `entrenamientoDeLaSemana` (límites de cada sesión y `sinGananciaPorLimite`) y que nada revele el techo.
// Uso: node pruebas/revisiones/limites-de-atributos.js [semilla]
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0".
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { estadoDeLimite } from '../../engine/progresion.js';
import { techoAlcanzable } from '../../engine/jugador.js';
import { crearJuego } from '../../api/juego.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 1);
const nueva = (edad) => { const p = crearPartida({ semilla, arranque: 'deAdolescente', familia: 'media' }); p.usuario.edad = edad; p.economia.saldo = 5e7; return p; };
const libre = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));

console.log('1. Los cuatro estados');
{
  const p = nueva(16);
  const u = p.usuario;
  u.atributos.piernas = 5;
  verificar(estadoDeLimite(u, 'piernas') === 'conMargen', 'lejos del límite: con margen');
  u.atributos.piernas = techoAlcanzable(u, 'piernas') - 0.001;
  verificar(estadoDeLimite(u, 'piernas') === 'gananciaMinima', 'a una milésima del límite: ganancia mínima');
  u.atributos.piernas = techoAlcanzable(u, 'piernas');
  verificar(estadoDeLimite(u, 'piernas') === 'limiteTemporal', 'en el límite de hoy con la madurez a medias: temporal');
  u.edad = 40; u.atributos.piernas = u.techos.piernas;
  verificar(estadoDeLimite(u, 'piernas') === 'limiteDefinitivo', 'en el techo con la madurez completa: definitivo');
}

console.log('\n2. `ver plantilla`');
{
  const p = nueva(16);
  p.usuario.atributos.piernas = techoAlcanzable(p.usuario, 'piernas');
  const j = crearJuego({ partida: p });
  const v = j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos;
  const fisico = v.catalogo.find((a) => a.tipo === 'fisico').pideEjercicios.opciones;
  const vel = fisico.find((o) => o.clave === 'fisicoVelocidad');
  verificar(vel.atributos.some((a) => a.atributo === 'piernas' && a.estado === 'limiteTemporal'), 'fisicoVelocidad trae Piernas en el límite temporal');
  verificar(vel.conMargen === false, 'y dice que no le queda margen');
  verificar(fisico.find((o) => o.clave === 'fisicoFondo').conMargen === true, 'otro ejercicio con margen lo dice');
  verificar(!/techo/i.test(JSON.stringify(v.catalogo)), 'el catálogo no nombra ningún techo');
  const antes = JSON.stringify(p.usuario.atributos);
  j.enviar({ tipo: 'ver', pantalla: 'plantilla' });
  verificar(JSON.stringify(p.usuario.atributos) === antes, 'mirarlo no cambia nada');
}

console.log('\n3. `entrenamientoDeLaSemana`');
{
  const p = nueva(16);
  p.usuario.atributos.piernas = techoAlcanzable(p.usuario, 'piernas');
  const pl = libre();
  pl.martes.tarde = { tipo: 'fisico', ejercicios: ['fisicoVelocidad'] };
  pl.jueves.tarde = { tipo: 'fisico', ejercicios: ['fisicoFondo'] };
  jugarSemana(p, { plantilla: pl });
  const j = crearJuego({ partida: p });
  const e = j.enviar({ tipo: 'ver', pantalla: 'entrenamientoDeLaSemana' }).datos;
  const vel = e.sesiones.find((s) => s.ejercicios.some((x) => x.id === 'fisicoVelocidad'));
  const lp = vel?.limites.find((l) => l.atributo === 'piernas');
  verificar(lp && lp.estado === 'limiteTemporal' && lp.sinGananciaPorLimite === true, 'la sesión sin ganancia dice que fue por el límite temporal');
  const fondo = e.sesiones.find((s) => s.ejercicios.some((x) => x.id === 'fisicoFondo'));
  verificar(fondo && fondo.limites.every((l) => l.sinGananciaPorLimite === false), 'la sesión con ganancia no dice que fue por el límite');
  verificar(!/techo/i.test(JSON.stringify(e)), 'la pantalla no nombra ningún techo');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
