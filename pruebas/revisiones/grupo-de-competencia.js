// Revisión del grupo de competencia y la cuota de los clubes (v0.120.0): ganarse el lugar y perderlo, con quién entrena, los avisos, lo que se sabe de un club antes de
// ir y lo que cuesta cada uno. Mira engine/carrera/grupoDeCompetencia.js y api/vistas/grupoDeCompetencia.js.
// Uso: node pruebas/revisiones/grupo-de-competencia.js [semilla]
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0". El cambio de aviso en dos años tiene que ser poco: no más de 6.

import { GRUPO_DE_COMPETENCIA as G } from '../../data/grupoDeCompetencia.js';
import { comoEstaConElGrupo, entrenarConElGrupo, estaAdentro, grupoDelClub } from '../../engine/carrera/grupoDeCompetencia.js';
import { tamanoDelClub } from '../../engine/carrera/dondeEmpieza.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { cuotaDeSocio } from '../../engine/club/caja.js';
import { cuotaDelClub } from '../../engine/economia/costos.js';
import { nivelGeneral } from '../../engine/jugador.js';
import { nivelGrupoClub } from '../../engine/mundo.js';
import { crearJuego } from '../../api/juego.js';
import { describirFreno } from '../../api/frenos.js';
import { vistaDelGrupo } from '../../api/vistas/grupoDeCompetencia.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const enElClub = (clubId, mas = {}) => { const p = crearPartida({ semilla, arranque: 'deAdolescente', zona: 'cabaNorte', familia: 'media', ...mas }); Object.assign(p.usuario, { clubId, profeId: null }); return p; };
/** Pone todos sus atributos en un valor: así su nivel es ese. */
const conNivel = (p, nivel) => { for (const k of Object.keys(p.usuario.atributos)) p.usuario.atributos[k] = nivel; return p; };

console.log('1. El lugar se gana y se pierde');
{
  const p = enElClub('river');
  const { corte, nivel } = grupoDelClub(p, 'river');
  const ir = (n) => { conNivel(p, n); return entrenarConElGrupo(p); };
  const lejos = ir(corte - 5);
  verificar(!estaAdentro(p.usuario) && !lejos.freno && lejos.nivelSparring === nivelGrupoClub(p.mundo, 'river'), 'lejos del corte entrena con todo el club, como antes, y no avisa nada');
  const entra = ir(corte + 0.5);
  verificar(estaAdentro(p.usuario) && entra.freno?.entra && entra.nivelSparring === nivel && nivel > nivelGrupoClub(p.mundo, 'river') + 5, `al alcanzar al último de los ${G.integrantes} entra, y entrena con ${nivel.toFixed(0)} de nivel en vez de ${nivelGrupoClub(p.mundo, 'river').toFixed(0)}`);
  verificar(!ir(corte - G.margenParaSalir + 0.5).freno && estaAdentro(p.usuario), 'una caída chica no lo saca');
  const sale = ir(corte - G.margenParaSalir - 0.5);
  verificar(!estaAdentro(p.usuario) && sale.freno?.entra === false, 'una grande sí, y avisa');
  ir(corte + 1); p.usuario.clubId = 'porteno';
  verificar(!estaAdentro(p.usuario), 'al cambiar de club, el lugar no lo sigue');
  const cortes = ['chico', 'mediano', 'grande'].map((tamano) => { const lista = p.mundo.clubes.filter((c) => tamanoDelClub(c) === tamano).map((c) => grupoDelClub(p, c.id)?.corte).filter(Boolean); return lista.reduce((a, b) => a + b, 0) / lista.length; });
  verificar(cortes[0] < cortes[1] && cortes[1] < cortes[2], `en promedio, cuanto más grande el club, más cuesta entrar: ${cortes.map((c) => c.toFixed(0)).join(', ')}`);
}

console.log('\n2. La cuota');
{
  const p = enElClub('river');
  const club = (nivel) => ({ id: 'x', nivel });
  const cuotas = [40, 69, 85].map((n) => Math.round(cuotaDelClub(p.economia, club(n), { beca: null, edad: 20 })));
  verificar(cuotas[0] > 5500 && cuotas[0] < 6300 && cuotas[1] > 12500 && cuotas[1] < 13700 && cuotas[2] > 19500 && cuotas[2] < 20600, `un club chico sale $ ${cuotas[0]}, uno mediano $ ${cuotas[1]} y uno grande $ ${cuotas[2]} por semana`);
  verificar(cuotaDeSocio(p.economia, club(69), 1) === 4000 + 110 * 69, 'lo que cobra el club propio no cambió');
}

console.log('\n3. Los mensajes');
{
  const p = conNivel(enElClub('river'), 45);
  p.mundo.semana = 2; // libro de pases abierto
  const juego = crearJuego({ partida: p, autoguardar: false });
  const pase = juego.enviar({ tipo: 'estado' }).estado.acciones.find((a) => a.id === 'pedirPase');
  verificar(pase.disponible && pase.parametros.clubId.every((c) => c.tamano.texto && c.cuota.texto && c.grupoDeCompetencia?.texto && !/undefined|NaN|\{/.test(c.grupoDeCompetencia.texto)), `cada club del pase dice el tamaño, la cuota y el grupo: ${pase.parametros?.clubId[0].cuota.texto}, "${pase.parametros?.clubId[0].grupoDeCompetencia.texto}"`);
  const inicio = juego.enviar({ tipo: 'ver', pantalla: 'inicioJugador' }).datos.grupoDeCompetencia;
  const ficha = juego.enviar({ tipo: 'ver', pantalla: 'fichaJugador' }).datos.grupoDeCompetencia;
  verificar(inicio.clave === 'afuera' && inicio.faltan === Math.ceil(comoEstaConElGrupo(p).faltan) && JSON.stringify(inicio) === JSON.stringify(ficha), `en la suya: "${inicio.texto}"`);
  const oferta = describirFreno(p, { tipo: 'ofertaClub', ofertas: [{ clubId: 'fenix', beca: true }, { clubId: 'porteno', beca: false }] }).publico.datos.ofertas;
  verificar(oferta[0].cuota.valor === 0 && oferta[1].cuota.valor > 0 && oferta.every((o) => o.grupoDeCompetencia && o.tamano), 'una oferta de pase también, y con beca la cuota es 0');
  const avisos = [true, false].map((entra) => describirFreno(p, { tipo: 'grupoDeCompetencia', entra, clubId: 'river' }).publico);
  verificar(avisos.every((a) => a.opciones.length === 1 && !/\{|undefined/.test(a.texto)), `los avisos: "${avisos[0].texto}" "${avisos[1].texto}"`);
  p.usuario.residencia = { liga: 'x' };
  verificar(vistaDelGrupo(p) === null, 'viviendo afuera no hay grupo');
  delete p.usuario.residencia;
  conNivel(p, 90); entrenarConElGrupo(p);
  verificar(vistaDelGrupo(p).clave === 'adentro' && estaAdentro(desempaquetar(empaquetar(p)).usuario), 'adentro lo dice, y se guarda');
}

console.log('\n4. Jugando dos años en el club donde es más fácil entrar');
{
  const p = enElClub('porteno');
  Object.assign(p.usuario, { clubId: p.mundo.clubes.filter((c) => grupoDelClub(p, c.id)).sort((a, b) => grupoDelClub(p, a.id).corte - grupoDelClub(p, b.id).corte)[0].id, profeId: null });
  let avisos = 0;
  let adentro = 0;
  for (let i = 0; i < 104 && p.etapa === 'jugador'; i++) {
    const r = jugarSemana(p, decisionesDeLaSemana(p));
    avisos += r.frenos.filter((f) => f.tipo === 'grupoDeCompetencia').length;
    adentro += estaAdentro(p.usuario) ? 1 : 0;
    responderFrenos(p, r.frenos.filter((f) => f.tipo !== 'ofertaClub'));
  }
  verificar(avisos <= 6 && adentro > 0, `${avisos} avisos y ${adentro} semanas adentro (nivel ${nivelGeneral(p.usuario).toFixed(1)})`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
