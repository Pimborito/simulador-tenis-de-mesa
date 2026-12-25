// Revisión de los torneos que vienen (v0.125.0): cuáles se muestran y a qué precio, si la cuenta de la plata acierta, el consejo de guardar y que el decisor automático
// guarde. Mira engine/carrera/torneosQueVienen.js, loQueLeQueda de engine/economia/semanaDelJugador.js, engine/carrera/consejos.js y api/vistas/torneosQueVienen.js.
// Uso: node pruebas/revisiones/torneos-que-vienen.js   (menos de un minuto)
// Qué tiene que dar: cada línea empieza con "ok" o "MAL" y al final dice "errores 0".

import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana } from '../../engine/carrera/decisorAutomatico.js';
import { consejosDeLaSemana, registrarSeguimiento } from '../../engine/carrera/consejos.js';
import { comoLlega, torneosQueVienen } from '../../engine/carrera/torneosQueVienen.js';
import { gastoEnFranjas, loQueLeQueda } from '../../engine/economia/semanaDelJugador.js';
import { CONSEJOS } from '../../data/consejos.js';
import { EVENTOS_CALENDARIO } from '../../data/calendario.js';
import { PRECIOS } from '../../data/economia.js';
import { TORNEOS_QUE_VIENEN } from '../../data/torneosQueVienen.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { crearJuego } from '../../api/juego.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const libre = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
const CLASE = { tipo: 'clase', profeId: null, ejercicios: ['multibolaDerecha'] };
/** Un jugador federado en una semana dada, con la semana libre salvo las clases por semana que se pidan. */
function jugador({ edad = 16, semana = 20, saldo = 60000, clases = 0, familia = 'apretada', arranque = 'deAdolescente', semilla = 4 } = {}) {
  const p = crearPartida({ semilla, arranque, familia, sexo: 'm', mundo: { cantidadJugadores: 200 } });
  p.usuario.edad = edad; p.mundo.semana = semana; p.economia.saldo = saldo;
  p.usuario.tmt.perfil = 'ritmo';
  p.usuario.plantilla = libre();
  for (const dia of ['lunes', 'miercoles', 'viernes'].slice(0, clases)) p.usuario.plantilla[dia].tarde = { ...CLASE };
  p.profesDeClases = ['propio'];
  return p;
}
const copia = (p) => desempaquetar(empaquetar(p));
const ver = (p) => crearJuego({ partida: p, autoguardar: false }).enviar({ tipo: 'ver', pantalla: 'torneosQueVienen' }).datos;

console.log('1. Cuáles y cuánto');
{
  const p = jugador();
  const { torneos } = torneosQueVienen(p);
  const esperados = EVENTOS_CALENDARIO.filter((e) => e.semana > 20 && e.semana <= 28 && ['superSerieTC', 'superSerieMenores', 'grandSlam', 'regionalAbierto', 'challenger', 'grandPrix', 'abiertoRepublica'].includes(e.tipo));
  verificar(torneos.length === esperados.length && torneos.length > 2 && torneos.every((t, i) => !i || t.semanas >= torneos[i - 1].semanas), `de la semana 21 a la 28, los ${torneos.length} que puede jugar y en orden: ${torneos.map((t) => t.tipo).join(', ')}`);
  verificar(torneos.every((t) => Math.abs(t.costo - PRECIOS.inscripcion[t.tipo] * p.economia.indice) <= 1), 'cada uno con lo que va a costar anotarse');
  verificar(!torneos.some((t) => ['superSerieMaxi', 'interescuelas', 'campeonatoArgentino'].includes(t.tipo)), 'sin los que no son para él ni el Argentino, que lo paga la afiliada');
  const fin = torneosQueVienen(jugador({ semana: 47 })).torneos;
  verificar(fin.every((t) => t.semanas >= 1 && t.semanas <= 8) && fin.some((t) => t.tipo === 'abiertoRepublica'), 'a fin de año también mira los que siguen');
  const deMenores = (edad) => torneosQueVienen(jugador({ edad, semana: 6 })).torneos.some((t) => t.tipo === 'superSerieMenores');
  verificar(deMenores(16) && !deMenores(40), 'mira la edad');
  const chico = jugador({ edad: 11 }); chico.usuario.tmt.perfil = 'arranque';
  verificar(torneosQueVienen(chico).torneos.every((t) => t.tipo === 'interescuelas'), 'al que todavía no está en FeTeMBA, solo los Interescuelas');
  const afuera = jugador(); afuera.usuario.residencia = { pais: 'portugal' };
  verificar(torneosQueVienen(afuera).torneos.length === 0 && torneosQueVienen(afuera).paraIrATodos.tope === null, 'viviendo en Europa, ninguno');
}

console.log('\n2. La cuenta');
{
  verificar(comoLlega({ tiene: 50000, queda: 10000, gasta: 0 }, 3, 74000).clave === 'alcanza' && comoLlega({ tiene: 50000, queda: 10000, gasta: 8000 }, 3, 74000).clave === 'guardando' && comoLlega({ tiene: 0, queda: 10000, gasta: 0 }, 3, 74000).clave === 'noLlega', 'alcanza, guardando o no llega');
  verificar(comoLlega({ tiene: 50000, queda: 10000, gasta: 8000 }, 3, 74000).tope === 2000, 'y cuánto puede gastar por semana');
  // Lo que dice que le va a quedar tiene que ser lo que después cambia la cuenta, en distintas vidas.
  const casos = [
    ['chico que no gasta', jugador()], ['con clases', jugador({ clases: 2, saldo: 300000 })], ['con buena situación', jugador({ familia: 'pudiente', clases: 1, saldo: 200000 })],
    ['de grande, trabajando', (() => { const q = jugador({ arranque: 'deGrande', edad: 26, saldo: 200000, familia: 'media' }); q.usuario.vida = { estudio: 'nada', trabajo: 'completo', carrera: null, avances: {} }; return q; })()],
    ['con una marca y un préstamo', (() => { const q = jugador({ saldo: 200000 }); q.redes.contratos.push({ id: 'a', marca: 'Marca A', escalon: 'comercio', pagoSemanal: 25000, semanas: 52, publicaciones: 1, famaAlFirmar: 5, desde: { anio: 2027, semana: 1 }, semanasRestantes: 40, hechas: 1, semanaDelCiclo: 0, faltas: 0, cobradoReal: 0 }); q.economia.prestamos.push({ origen: 'familia', principal: 100000, restante: 80000, cuotaDeCapital: 5000, tasaAnual: 0 }); return q; })()],
  ];
  for (const [nombre, p] of casos) {
    p.mundo.semana = 32; // sin torneos esa semana ni la siguiente
    jugarSemana(p, {});
    const plantilla = p.usuario.plantilla;
    const espera = loQueLeQueda(p, plantilla) - gastoEnFranjas(p.economia, plantilla);
    const antes = p.economia.saldo;
    jugarSemana(p, {});
    const { ingresos, gastos } = p.economia.semana;
    const suelto = (ingresos.eventoDeVida ?? 0) - (gastos.eventoDeVida ?? 0) + (ingresos.ayudaDeLaFamilia ?? 0) + (ingresos.premios ?? 0) - (gastos.inscripciones ?? 0) - (gastos.torneosDeAfuera ?? 0);
    const paso = p.economia.saldo - antes - suelto;
    verificar(Math.abs(paso - espera) < 2500, `${nombre}: decía ${Math.round(espera)} por semana y fue ${Math.round(paso)}`);
  }
}

console.log('\n3. La pantalla');
{
  const p = jugador({ semana: 13, clases: 1, saldo: 90000 }); // Regional en la 15
  const datos = ver(p);
  verificar(datos.torneos.every((t) => t.clave && t.nombre && t.costo.texto && t.llega.texto && t.cuando) && !/undefined|NaN|\{/.test(datos.torneos.map((t) => t.llega.texto).join() + datos.paraIrATodos?.texto), `todo escrito: ${datos.torneos.map((t) => `${t.nombre} ${t.cuando}, ${t.costo.texto}: ${t.llega.texto}`).slice(0, 2).join(' | ')}`);
  verificar(new Set(datos.torneos.map((t) => t.clave)).size === datos.torneos.length, 'cada uno con su clave');
  verificar(datos.paraIrATodos && datos.paraIrATodos.topePorSemana.valor <= Math.min(...datos.torneos.filter((t) => t.llega.topePorSemana).map((t) => t.llega.topePorSemana.valor)), `y para ir a todos: "${datos.paraIrATodos.texto}"`);
  const tenia = datos.plata.tiene.valor;
  const conInscripcion = torneosQueVienen(p, { decisiones: { inscripciones: { superSerieTC: { categorias: [] } } } }).plata.tiene;
  verificar(conInscripcion < tenia, 'lo que ya decidió pagar esta semana se descuenta');
  const foto = JSON.stringify([p.usuario, p.economia, p.azar.obtenerEstado()]);
  ver(p); torneosQueVienen(p);
  verificar(foto === JSON.stringify([p.usuario, p.economia, p.azar.obtenerEstado()]), 'mirarla no cambia nada');
}

console.log('\n4. El consejo del profe');
{
  const consejo = (p) => consejosDeLaSemana(p).consejos.find((c) => c.tema === 'guardarPlata');
  const tranquilo = (p) => { Object.assign(p.usuario.estado, { cansancio: 5, estres: 5, ritmo: 80 }); return p; };
  const caso = (op) => tranquilo(jugador({ semana: 13, familia: 'apretada', ...op }));
  const necesita = caso({ clases: 2, saldo: 70000 });
  const dado = consejo(necesita);
  verificar(Boolean(dado) && !/\{|undefined/.test(dado.texto), `al que gasta y no llega se lo dice: "${dado?.texto}"`);
  verificar(!consejo(caso({ clases: 0, saldo: 70000 })), 'al que no gasta en nada, no');
  verificar(!consejo(caso({ clases: 2, saldo: 3e6 })) && !consejo(caso({ clases: 2, saldo: -300000 })), 'ni al que le sobra, ni al que no llega de ninguna forma');
  const semanasAntes = Array.from({ length: 52 }, (_, i) => caso({ semana: i + 1, clases: 2, saldo: 70000 })).map((p) => consejo(p) && torneosQueVienen(p).torneos.find((t) => consejo(p).motivo.startsWith(`${t.nombre} `)).semanas).filter(Boolean);
  verificar(semanasAntes.length > 5 && semanasAntes.length < 45 && Math.max(...semanasAntes) <= TORNEOS_QUE_VIENEN.avisaElProfe, `gastando así siempre, lo diría en ${semanasAntes.length} de las 52 semanas, nunca con más de ${TORNEOS_QUE_VIENEN.avisaElProfe} de anticipación`);
  const relacion = necesita.usuario.relacionProfe;
  const seguimiento = Array.from({ length: 6 }, () => registrarSeguimiento(necesita, [dado], { plantilla: libre(), pico: 1, pedido: null, campamento: null, sesionesDeClub: 2 }));
  verificar(seguimiento.every((x) => x.length === 0) && necesita.usuario.relacionProfe === relacion, 'es solo un aviso: no hacerle caso no baja la relación');
  // Si le hace caso, llega.
  const meta = torneosQueVienen(necesita).torneos.find((t) => t.llega.clave === 'guardando' && (CONSEJOS.torneos[t.tipo] ?? 0) >= 2);
  const juegaHasta = (p, hacerCaso) => { for (let i = 0; i < meta.semanas; i++) { if (hacerCaso) p.usuario.plantilla = libre(); jugarSemana(p, {}); } return p.economia.saldo; };
  const [obediente, gastador] = [juegaHasta(copia(necesita), true), juegaHasta(copia(necesita), false)];
  verificar(obediente >= meta.costo && gastador < meta.costo, `en ${meta.semanas} semanas, guardando tiene ${Math.round(obediente)} para un ${meta.nombre} de ${Math.round(meta.costo)}; sin guardar, ${Math.round(gastador)}`);
}

console.log('\n5. El decisor automático guarda');
{
  const p = jugador({ semana: 13, saldo: 60000, familia: 'apretada' });
  const conPoca = gastoEnFranjas(p.economia, decisionesDeLaSemana(p).plantilla, { sinSalud: true });
  p.economia.saldo = 3e6;
  const conMucha = gastoEnFranjas(p.economia, decisionesDeLaSemana(p).plantilla, { sinSalud: true });
  verificar(conPoca < conMucha && conMucha > 0, `con poca plata gasta ${conPoca} por semana y con mucha ${conMucha}`);
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
