// Revisión del nivel de vida del entrenador (v0.100.0): engine/entrenador/nivelDeVida.js, engine/economia/bienes.js y api/vistas/nivelDeVida.js. Lo del jugador, en plata-del-jugador.js.
// Uso: node pruebas/revisiones/nivel-de-vida.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira de qué sale el estrés y la acción que se pierde si es alto, la compra y la venta de la casa y el
// auto, lo que cambian en los gastos y en los viajes, el patrimonio, la venta para no quebrar, las vacaciones, el guardado y los mensajes. Al final, dos años
// de principal con todo el tiempo gastado: con vacaciones casi nunca se pasa, y dejando una acción libre por semana no se pasa nunca.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { iniciarComoPrincipal } from '../../engine/entrenador/etapa.js';
import { jugarSemanaEntrenador } from '../../engine/entrenador/semanaDelEntrenador.js';
import { tiempoDeLaSemana } from '../../engine/entrenador/tiempoDeLaSemana.js';
import { propuestaDeLaSemana } from '../../engine/entrenador/propuestaDeLaSemana.js';
import { alumnosDelEntrenador } from '../../engine/entrenador/profeDelUsuario.js';
import { decisionesDelEntrenador } from '../../engine/entrenador/decisorAutomatico.js';
import { patrimonioDelUsuario } from '../../engine/carrera/retiro.js';
import { cerrarSemanaDeEstres, costoDeUnViaje } from '../../engine/entrenador/nivelDeVida.js';
import { comprarBien, venderBien, loQueAhorra, loQueHayQuePoner, precioDelBien, valorDelBien, viviendaDe } from '../../engine/economia/bienes.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { ESTRES_DEL_ENTRENADOR as E } from '../../data/nivelDeVida.js';
import { VIVIENDAS, AUTO } from '../../data/bienes.js';
import { ROLES } from '../../data/entrenador.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const cerca = (a, b, margen = 0.02) => Math.abs(a / b - 1) < margen;
const semilla = argumento(0, 8);
function principal(saldo = 3e8) {
  const p = crearPartida({ semilla, arranque: 'deGrande', edad: 30 });
  retirarse(p);
  iniciarComoPrincipal(p, p.ofertasPendientes.entrenador[0].clubId);
  jugarSemanaEntrenador(p, {});
  p.economia.saldo = saldo;
  p.usuario.estado.estres = 30;
  return p;
}
const base = ROLES.principal.accionesPorSemana;

console.log('1. El estrés');
{
  const p = principal();
  const tras = (semana, estres = 40) => { p.usuario.estado.estres = estres; const f = cerrarSemanaDeEstres(p, { usadas: 0, libre: 5, torneos: 0, clubEnApuros: false, vacaciones: false, ...semana }); return { v: p.usuario.estado.estres, f }; };
  verificar(tras({}).v < 40 && tras({ usadas: 5 }).v > 40, 'una semana tranquila lo baja y una llena lo sube');
  verificar(tras({ usadas: 5, torneos: 2 }).v > tras({ usadas: 5 }).v && tras({ clubEnApuros: true }).v > tras({}).v, 'las competencias y un club en apuros suman');
  p.economia.saldo = -1000;
  const rojo = tras({}).v;
  p.economia.saldo = 3e8;
  verificar(rojo > tras({}).v, 'la cuenta en rojo también');
  verificar(tras({ usadas: 5, torneos: 3 }, E.alto - 0.5).f[0]?.tipo === 'estresAlto' && !tras({ usadas: 5 }, 90).f.length, 'avisa cuando pasa el límite, una sola vez');
  p.usuario.estado.estres = 90;
  verificar(tiempoDeLaSemana(p).total === base - E.accionesDeMenos && propuestaDeLaSemana(p).tiempo.total === base - E.accionesDeMenos, `con estrés alto tiene ${base - E.accionesDeMenos} acciones en vez de ${base}, también en la propuesta`);
  const r = jugarSemanaEntrenador(p, { charlas: alumnosDelEntrenador(p.mundo, p.entrenador).map((a) => a.id) });
  verificar(r.acciones.charlas === base - E.accionesDeMenos, 'y el motor no le deja hacer más');
}

console.log('2. La casa y el auto');
{
  const p = principal(1000);
  verificar(/alcanza/.test(comprarBien(p, 'departamento').motivo) && !comprarBien(p, 'barco').ok, 'sin plata no se compra, y solo lo que hay');
  p.economia.saldo = 3e8;
  jugarSemanaEntrenador(p, {});
  const vidaAlquilando = p.economia.semana.gastos.vida;
  const antes = p.economia.saldo, patrimonio = patrimonioDelUsuario(p).patrimonio;
  verificar(comprarBien(p, 'departamento').ok && cerca(antes - p.economia.saldo, precioDelBien(p.economia, 'departamento')) && viviendaDe(p.usuario) === 'departamento', `compra el departamento ($ ${Math.round(precioDelBien(p.economia, 'departamento') / 1e6)} millones)`);
  verificar(patrimonioDelUsuario(p).patrimonio > patrimonio - precioDelBien(p.economia, 'departamento') * 0.1, 'sigue contando en el patrimonio');
  jugarSemanaEntrenador(p, {});
  verificar(cerca(p.economia.semana.gastos.vida, vidaAlquilando * (1 - VIVIENDAS.parteDelAlquiler)) && p.economia.semana.gastos.gastosDeLaCasa > 0, 'deja de pagar el alquiler y paga los gastos de la casa');
  const entrega = valorDelBien(p.economia, 'departamento');
  verificar(cerca(loQueHayQuePoner(p, 'casa'), precioDelBien(p.economia, 'casa') - entrega) && comprarBien(p, 'casa').ok && viviendaDe(p.usuario) === 'casa', 'para pasar a la casa entrega el departamento');
  const viaje = costoDeUnViaje(p);
  p.economia.anual.gastos.viajesDeScouting = viaje * 6;
  verificar(cerca(loQueAhorra(p, 'auto'), (viaje * 6 + (p.economia.anual.gastos.viajes ?? 0) + (p.economia.anual.gastos.viajesDeCompetencia ?? 0)) / (p.mundo.semana - 1) * (1 - AUTO.viajes)), 'lo que ahorraría el auto sale del promedio de sus viajes del año');
  verificar(comprarBien(p, 'auto').ok && cerca(costoDeUnViaje(p), viaje * AUTO.viajes), 'con auto los viajes salen la mitad');
  const cargada = desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));
  verificar(JSON.stringify(cargada.usuario.bienes) === JSON.stringify(p.usuario.bienes), 'el guardado lo conserva');
  verificar(venderBien(p, 'casa').ok && viviendaDe(p.usuario) === 'alquiler' && !venderBien(p, 'casa').ok, 'se vende y vuelve a alquilar');
  comprarBien(p, 'departamento');
  p.economia.saldo = -8e6;
  const r = jugarSemanaEntrenador(p, {});
  const v = r.frenos.find((f) => f.tipo === 'bienesVendidos');
  verificar(v?.vendidos.length === 1 && v.vendidos[0].que === 'auto' && viviendaDe(p.usuario) === 'departamento' && !r.frenos.some((f) => f.tipo === 'quiebra'), 'con una deuda grande vende primero el auto, y si alcanza se queda con la casa');
  p.economia.saldo = -3e7;
  const r2 = jugarSemanaEntrenador(p, {});
  verificar(r2.frenos.some((f) => f.tipo === 'bienesVendidos' && f.vendidos[0].que === 'departamento') && !r2.frenos.some((f) => f.tipo === 'quiebra') && p.etapa === 'entrenador', 'y la casa antes de quebrar');
}

console.log('3. Las vacaciones');
{
  const p = principal();
  p.usuario.estado.estres = 70;
  const charlas = alumnosDelEntrenador(p.mundo, p.entrenador).slice(0, 2).map((a) => a.id);
  const t = tiempoDeLaSemana(p, { vacaciones: true, charlas });
  const r = jugarSemanaEntrenador(p, { vacaciones: true, charlas, presencia: 'todas' });
  verificar(t.quedan === 0 && t.usadas === p.ultimaSemana.acciones.tiempo.usadas && t.noEntran === 2 && r.acciones.charlas === 0 && r.acciones.presencia.eventos.length === 0, 'esa semana no hace nada más, y el contador lo dice');
  verificar(p.usuario.estado.estres < 42 && p.economia.semana.gastos.vacaciones > 0, `el estrés baja de 70 a ${Math.round(p.usuario.estado.estres)} y se pagan`);
  verificar(!jugarSemanaEntrenador(p, { vacaciones: true }).acciones.vacaciones, 'una vez por año');
}

console.log('4. Los mensajes');
{
  const juego = crearJuego({ partida: principal(), autoguardar: false });
  const ver = () => juego.enviar({ tipo: 'ver', pantalla: 'nivelDeVida' }).datos;
  const v = ver();
  verificar(v.vivienda.actual === 'alquiler' && v.vivienda.opciones.length === 2 && v.vivienda.opciones.every((o) => o.puedeComprarlo && o.efecto) && v.estres.texto && v.estres.ultimaSemana.causas.every((c) => c.texto), `la pantalla trae la casa, el auto y el estrés con sus causas (${v.estres.ultimaSemana.causas.map((c) => c.texto).join(', ')})`);
  verificar(juego.enviar({ tipo: 'comprarBien', que: 'auto' }).ok && ver().auto.esTuyo && !juego.enviar({ tipo: 'comprarBien', que: 'auto' }).ok && juego.enviar({ tipo: 'venderBien', que: 'auto' }).ok && !ver().auto.esTuyo, 'comprar y vender');
  verificar(juego.enviar({ tipo: 'vacaciones' }).ok && ver().vacaciones.elegidas && juego.enviar({ tipo: 'ver', pantalla: 'inicio' }).datos.acciones.detalle[0].texto === 'Las vacaciones' && juego.enviar({ tipo: 'vacaciones', ir: false }).ok && !ver().vacaciones.elegidas, 'las vacaciones se eligen y se sacan');
  juego._partida().mundo.semana = EVENTOS_CALENDARIO.find((e) => e.tipo === 'capacitacion').semana;
  juego.enviar({ tipo: 'decidir', decision: { capacitacion: true } });
  verificar(/curso/.test(juego.enviar({ tipo: 'vacaciones' }).motivo), 'con un curso esa semana, no');
  verificar(juego.enviar({ tipo: 'ver', pantalla: 'inicio' }).datos.estres.estado === 'normal', 'el inicio trae el estrés');
}

console.log('5. El decisor');
{
  const queCompra = (saldo) => { const p = principal(saldo); for (let i = 0; i < 6; i++) decisionesDelEntrenador(p); return { ...p.usuario.bienes, saldo: p.economia.saldo }; };
  const poco = queCompra(AUTO.precio * 0.9), algo = queCompra(3e7), bastante = queCompra(7e7), mucho = queCompra(1.6e8);
  verificar(!poco.auto && algo.auto && !algo.vivienda && bastante.vivienda === 'departamento' && mucho.vivienda === 'casa' && mucho.auto, 'compra el auto, el departamento y la casa a medida que le alcanza');
  verificar([algo, bastante, mucho].every((x) => x.saldo > 4e6), 'y siempre se guarda unos meses de gastos');
}

console.log('6. Dos años de principal con el tiempo siempre lleno');
{
  const correr = ({ vacaciones, libres = 0 }) => {
    const p = principal();
    let pasado = 0, suma = 0;
    for (let s = 0; s < 104; s++) {
      p.economia.saldo = 4e6;
      const d = { ...decisionesDelEntrenador(p), beca: null, giras: [] };
      if (!vacaciones) delete d.vacaciones;
      if (libres) { // deja sin gastar algunas acciones: solo charlas hasta ahí
        for (const clave of Object.keys(d)) if (!['aceptarPedidos', 'charlas'].includes(clave)) delete d[clave];
        d.presencia = [];
        d.charlas = alumnosDelEntrenador(p.mundo, p.entrenador).slice(0, base - libres).map((a) => a.id);
      }
      jugarSemanaEntrenador(p, d);
      pasado += p.usuario.estado.estres >= E.alto; suma += p.usuario.estado.estres;
    }
    return { pasado, medio: Math.round(suma / 104) };
  };
  const con = correr({ vacaciones: true }), sin = correr({ vacaciones: false }), suave = correr({ vacaciones: false, libres: 1 });
  console.log(`   con vacaciones: estrés medio ${con.medio}, ${con.pasado} semanas pasado; sin vacaciones: ${sin.medio} y ${sin.pasado}; dejando una acción libre: ${suave.medio} y ${suave.pasado}`);
  verificar(con.pasado <= 20 && con.pasado < sin.pasado, 'con vacaciones casi nunca pasa el límite; sin ellas, bastante más');
  verificar(suave.pasado === 0, 'y con una acción libre por semana, nunca');
}

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
