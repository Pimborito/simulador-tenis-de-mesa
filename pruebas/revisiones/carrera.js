// Revisión de la carrera del usuario (v0.25): las piezas sueltas, sin jugar años. Mira la chance de que el profe escuche
// un pedido (por edad, relación, puesto en el club y carácter), que las sesiones del club las arme el profe según su
// estilo, la plantilla ajustada a la ocupación, las clases particulares (con su profe y con uno de afuera), el pase y
// las ofertas de club, la recategorización de un inactivo, y el cierre de la etapa de jugador por una lesión.
// Uso: node pruebas/revisiones/carrera.js [semilla]
// Qué tiene que dar: chances que suben con la edad (menos de 0,1 antes de los 15; más de 0,5 de adulto con buena
// relación), un profe defensor que pone corte casi siempre y uno atacante casi nunca, franjas fijas respetadas, el pase
// hecho, la recategorización con la división de su nivel y la etapa entrenador abierta con su perfil.

import { crearPartida, pedirClases, pedirPase, aceptarOfertaClub, profeDelUsuario, cerrarEtapaJugador } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { chanceDePedido, ejerciciosDeLaSesion } from '../../engine/carrera/profe.js';
import { ofertasAlUsuario } from '../../engine/carrera/pases.js';
import { ajustarPlantilla } from '../../engine/carrera/vida.js';
import { recategorizar, referenciaDeDivisiones, puedeRecategorizarse } from '../../engine/carrera/recategorizacion.js';
import { plantillaTipica } from '../../engine/semana.js';
import { argumento } from './comun.js';

const partida = crearPartida({ semilla: argumento(0, 5), arranque: 'deGrande', edad: 24, estilo: 'defensor' });
const { usuario, mundo, azar } = partida;

console.log('1. Chance de que el profe escuche un pedido (profe equilibrado):');
const profe = { caracter: 'equilibrado' };
for (const edad of [10, 13, 15, 17, 19, 25]) {
  const fila = [];
  for (const [relacion, puesto] of [[30, 0.3], [50, 0.5], [80, 0.9]]) {
    fila.push(`rel ${relacion}/puesto ${puesto}: ${chanceDePedido({ edad, relacionProfe: relacion }, profe, puesto).toFixed(2)}`);
  }
  console.log(`   ${edad} años  ${fila.join('  ')}`);
}
console.log('   adulto, rel 80, el mejor del club: exigente', chanceDePedido({ edad: 25, relacionProfe: 80 }, { caracter: 'exigente' }, 1).toFixed(2), 'contenedor', chanceDePedido({ edad: 25, relacionProfe: 80 }, { caracter: 'contenedor' }, 1).toFixed(2));

console.log('2. Sesiones del club para un defensor: con corte de lejos, de 200 sesiones');
for (const estiloQueForma of ['defensor', 'allround', 'atacante']) {
  let conCorte = 0;
  for (let i = 0; i < 200; i++) if (ejerciciosDeLaSesion({ estiloQueForma, especialidad: 'tecnica' }, { edad: 16, estilo: 'defensor' }, azar).includes('corteDesdeLejos')) conCorte += 1;
  console.log(`   profe que forma ${estiloQueForma}: ${conCorte}`);
}

console.log('3. Plantilla con facultad: franjas que se ajustan');
usuario.vida = { estudio: 'completo', trabajo: 'nada', carrera: 'otra', avances: {} };
const libre = plantillaTipica({ edad: 24, dedicacion: 6, estilo: 'defensor', azar });
libre.lunes.manana = { tipo: 'club' };
libre.martes.tarde = { tipo: 'clase', profeId: 'nadie', ejercicios: ['corteDesdeLejos'] };
const { ajustes } = ajustarPlantilla({ usuario, mundo }, libre, new Set());
console.log('  ', ajustes.map((a) => `${a.dia} ${a.franja}: ${a.motivo}`).join('; '));

console.log('4. Clases particulares');
console.log('   con su profe:', pedirClases(partida, null));
const otro = mundo.clubes.find((c) => c.id !== usuario.clubId).profes[0];
console.log('   con un profe de otro club:', pedirClases(partida, otro.id), `(${otro.nombre})`);
const d = decisionesDeLaSemana(partida);
d.plantilla.domingo.tarde = { tipo: 'clase', profeId: otro.id, ejercicios: ['corteDesdeLejos', 'bloqueoContraAtaque'] };
const semana = jugarSemana(partida, d);
console.log('   sesiones de la semana:', semana.entrenamiento.sesiones.map((s) => `${s.tipo}[${s.ejercicios.join(',')}]`).join(' '));
console.log('   pedido:', JSON.stringify(semana.pedido), '| relación con el profe', usuario.relacionProfe.toFixed(1));

console.log('5. Pase y ofertas');
mundo.semana = 1; // libro de pases abierto
const destino = mundo.clubes.find((c) => c.id !== usuario.clubId && c.nivel < 50);
pedirPase(partida, destino.id);
console.log('   pidió el pase a', destino.nombre, '→ club', usuario.clubId, '| profe', profeDelUsuario(partida)?.nombre, '| relación', usuario.relacionProfe, '| clubes', usuario.historial.clubes.join(' > '));
usuario.reputacion.valores.local = 60;
for (const k of Object.keys(usuario.atributos)) usuario.atributos[k] += 45; // un jugador de nivel, para que haya clubes mejores
const ofertas = ofertasAlUsuario(mundo, usuario, azar, { extra: 0.5 });
console.log('   ofertas con reputación alta:', JSON.stringify(ofertas));
if (ofertas.length) {
  partida.ofertasPendientes.clubes = ofertas;
  aceptarOfertaClub(partida, ofertas[0].clubId);
  console.log('   aceptó →', usuario.clubId, 'beca', JSON.stringify(usuario.beca));
}

console.log('6. Recategorización de un inactivo de muchos años');
const inactivo = mundo.jugadores.find((j) => !j.retirado && j.federacion.division === 'primera');
const referencia = referenciaDeDivisiones(mundo.jugadores);
console.log('   referencia:', referencia.map((r) => `${r.division} ${r.nivel.toFixed(0)} (${r.minimo}-${r.maximo})`).join(', '));
for (const k of Object.keys(inactivo.atributos)) inactivo.atributos[k] *= 0.6;
console.log('   antes', inactivo.federacion.division, inactivo.federacion.puntos, '→', JSON.stringify(recategorizar(inactivo, referencia, azar)));

inactivo.federacion.inactivo = true;
inactivo.federacion.fechasSinJugar = 100;
recategorizar(inactivo, referencia, azar);
if (puedeRecategorizarse(inactivo)) throw new Error('Después de recategorizarse no puede volver a pedirlo enseguida (v0.53.1)');
console.log('   después de recategorizarse ya no puede pedirlo de nuevo: ok');

console.log('7. Cierre por una lesión que termina la carrera');
cerrarEtapaJugador(partida, 'lesion');
console.log('   etapa', partida.etapa, '| cierre', JSON.stringify(partida.carrera.cierre));
console.log('   perfil de entrenador', JSON.stringify({ ...partida.entrenador, reputacion: undefined }));
console.log('   legado', JSON.stringify({ ...partida.legado, reputacion: undefined, rivales: partida.legado.rivales.length }));
