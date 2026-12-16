// Campamentos del jugador (v0.55): una semana entera de entrenamiento intensivo (data/campamentos.js, engine/carrera/campamento.js).
// Qué mira: quién puede ir, la semana que arma, que rinda más y cueste más cansancio que entrenar lo mismo en el club, lo que cuesta
// (y que sin plata no se haga), que saque los torneos individuales, la espera entre uno y otro, la relación con el profe y la API.
// Uso: node pruebas/revisiones/campamento.js [semilla]   Qué tiene que dar: "errores 0".

import { crearPartida } from '../../engine/carrera/partida.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { simularSemana } from '../../engine/semana.js';
import { puedeIrDeCampamento, plantillaDeCampamento, costoDelCampamento, registrarCampamento } from '../../engine/carrera/campamento.js';
import { crearAzar } from '../../engine/azar.js';
import { DIAS, FRANJAS } from '../../data/actividades.js';
import { CAMPAMENTOS } from '../../data/campamentos.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 5);
const nueva = (familia = 'pudiente', edad = 14) => { const p = crearPartida({ semilla, arranque: 'deChico', familia }); p.usuario.edad = edad; return p; };

console.log('1. Quién puede ir');
const p = nueva();
verificar(puedeIrDeCampamento(p, 'tecnico').ok, 'un chico de 14 sano puede');
verificar(!puedeIrDeCampamento(p, 'inventado').ok, 'un tipo que no existe, no');
verificar(!puedeIrDeCampamento(nueva('pudiente', 11), 'tecnico').ok, 'antes de los 12, no');
const lesionado = nueva(); lesionado.usuario.estado.lesion = { zona: 'muneca', gravedad: 'leve', semanasRestantes: 2 };
verificar(!puedeIrDeCampamento(lesionado, 'tecnico').ok, 'lesionado, no');
const europa = nueva(); europa.usuario.residencia = { pais: 'portugal' };
verificar(!puedeIrDeCampamento(europa, 'tecnico').ok, 'viviendo en Europa, no');

console.log('2. La semana que arma');
const plantilla = plantillaDeCampamento('fisico');
const sesiones = DIAS.flatMap((d) => FRANJAS.map((f) => plantilla[d][f])).filter((a) => a.tipo === 'campamento').length;
verificar(sesiones === 10, `10 sesiones de lunes a viernes (${sesiones})`);
verificar(plantilla.sabado.manana.tipo === 'libre' && plantilla.lunes.noche.tipo === 'descanso', 'el fin de semana libre y las noches de descanso');

console.log('3. Rinde más que lo mismo en el club y cansa de más');
const corrida = (tipo) => {
  const q = nueva(); const j = q.usuario; j.estado.cansancio = 0;
  const pl = Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
  for (const d of DIAS.slice(0, 5)) for (const f of ['manana', 'tarde']) pl[d][f] = tipo === 'campamento' ? { tipo: 'campamento', campamento: 'fisico', intensidad: 'normal' } : { tipo: 'fisico', ejercicios: ['fisicoVelocidad'], intensidad: 'normal' };
  const r = simularSemana(j, pl, { azar: crearAzar(9) });
  return { mejora: Object.values(r.ganancias).reduce((s, g) => s + g, 0), cansancio: j.estado.cansancio, r };
};
const comun = corrida('fisico'); const camp = corrida('campamento');
verificar(camp.mejora > comun.mejora, `mejora más que 10 físicos comunes (${camp.mejora.toFixed(2)} contra ${comun.mejora.toFixed(2)})`);
const extra = CAMPAMENTOS.cansancioExtraPorSesion;
CAMPAMENTOS.cansancioExtraPorSesion = 0;
const sinExtra = corrida('campamento');
CAMPAMENTOS.cansancioExtraPorSesion = extra;
verificar(camp.cansancio > sinExtra.cansancio, `el viaje y la rutina rota cansan de más (${camp.cansancio.toFixed(1)} contra ${sinExtra.cansancio.toFixed(1)} sin eso)`);
verificar(camp.r.consumos.franjas.campamento === 10 && camp.r.campamento === 'fisico', 'cuenta las 10 sesiones y el tipo');

console.log('4. La semana completa: cuesta, saca los torneos y anota que fue');
const q = nueva(); q.economia.saldo = 5000000;
const saldoAntes = q.economia.saldo;
const costo = costoDelCampamento(q.economia, 'tecnico');
const relAntes = q.usuario.relacionProfe;
const sem = jugarSemana(q, { campamento: 'tecnico', inscripciones: { superSerieMenores: { categorias: ['sub15'] } } });
verificar(q.usuario.ultimoCampamento?.tipo === 'tecnico', 'queda anotado');
verificar(sem.entrenamiento.consumos.franjas.campamento === 10, 'jugó 10 sesiones de campamento');
verificar(q.economia.saldo < saldoAntes - costo * 0.9, 'la cuenta pagó el campamento');
verificar(!sem.frenos.some((f) => f.tipo === 'sinPlata'), 'sin frenos de plata teniendo plata');
verificar(q.usuario.relacionProfe > relAntes - 0.5, 'la relación con el profe no cae por no ir al club');
const otra = jugarSemana(q, { campamento: 'tecnico' });
verificar(otra.entrenamiento.consumos.franjas.campamento === undefined, 'a la semana siguiente no vuelve (hay que esperar)');
verificar(!puedeIrDeCampamento(q, 'fisico').ok && /hacen falta/.test(puedeIrDeCampamento(q, 'fisico').motivo), 'y dice por qué');
for (let i = 0; i < CAMPAMENTOS.semanasEntreCampamentos; i++) jugarSemana(q, {});
verificar(puedeIrDeCampamento(q, 'fisico').ok, `pasadas ${CAMPAMENTOS.semanasEntreCampamentos} semanas, puede de nuevo`);

console.log('5. Sin plata no hay campamento');
const pobre = nueva('apretada'); pobre.economia.saldo = 1000;
const sinPlata = jugarSemana(pobre, { campamento: 'competitivo' });
verificar(sinPlata.entrenamiento.consumos.franjas.campamento === undefined && !pobre.usuario.ultimoCampamento, 'no va');
verificar(sinPlata.frenos.some((f) => f.tipo === 'sinPlata' && f.bloqueos.some((b) => b.concepto === 'campamento')), 'avisa que no le alcanzó');

console.log('5b. La rutina que el campamento reemplaza no se cobra ni se avisa (v0.58.2)');
const rutinaLibre = () => Object.fromEntries(DIAS.map((d) => [d, Object.fromEntries(FRANJAS.map((f) => [f, { tipo: 'libre' }]))]));
const justa = nueva();
justa.usuario.plantilla = rutinaLibre();
justa.usuario.plantilla.lunes.tarde = { tipo: 'preparador' };
justa.usuario.plantilla.lunes.noche = { tipo: 'nutricionista' };
justa.usuario.plantilla.martes.noche = { tipo: 'psicologo' };
justa.economia.saldo = Math.round(costoDelCampamento(justa.economia, 'tecnico') * 1.02);
const semJusta = jugarSemana(justa, { campamento: 'tecnico' });
verificar(semJusta.entrenamiento.consumos.franjas.campamento === 10, 'el campamento se hizo con el saldo justo');
verificar(!semJusta.frenos.some((f) => f.tipo === 'sinPlata'), 'sin aviso de preparador, nutricionista ni psicólogo que el campamento reemplazó');
const sinCamp = nueva('apretada');
sinCamp.usuario.plantilla = rutinaLibre();
sinCamp.usuario.plantilla.lunes.tarde = { tipo: 'preparador' };
sinCamp.economia.saldo = 1000;
const semSin = jugarSemana(sinCamp, { campamento: 'tecnico' });
verificar(semSin.frenos.some((f) => f.tipo === 'sinPlata' && f.bloqueos.some((b) => b.concepto === 'campamento')), 'si no le alcanza para el campamento, sigue el aviso de siempre');

console.log('6. La API');
const j = crearJuego();
j.enviar({ tipo: 'nuevaPartida', semilla, arranque: 'deAdolescente', familia: 'pudiente' });
for (let i = 0; i < 3; i++) { j.enviar({ tipo: 'decidir', automatico: true }); const r = j.enviar({ tipo: 'continuar' }); if (r.estado.estado === 'frenoPendiente') j.enviar({ tipo: 'responderTodos' }); }
const vista = j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.campamento;
verificar(vista?.tipos?.length === 3 && vista.tipos.every((t) => t.costo > 0 && t.texto), 'la plantilla trae los 3 tipos con su costo');
verificar(!j.enviar({ tipo: 'poner', dia: 'lunes', franja: 'tarde', actividad: { tipo: 'campamento' } }).ok, 'no se pone franja por franja');
const elegido = j.enviar({ tipo: 'campamento', tipoDeCampamento: 'fisico' });
verificar(elegido.ok && j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.campamento.elegido === 'fisico', 'se elige y la pantalla lo ve');
verificar(j.enviar({ tipo: 'campamento', tipoDeCampamento: null }).ok && j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.campamento.elegido === null, 'se saca con null');
verificar(!j.enviar({ tipo: 'campamento', tipoDeCampamento: 'inventado' }).ok, 'un tipo inventado da error');
j.enviar({ tipo: 'campamento', tipoDeCampamento: 'fisico' });
const antes = j._partida().economia.saldo;
j.enviar({ tipo: 'continuar' });
verificar(j._partida().usuario.ultimoCampamento?.tipo === 'fisico' && j._partida().economia.saldo < antes, 'continuar juega el campamento y lo cobra');
verificar(j.enviar({ tipo: 'ver', pantalla: 'plantilla' }).datos.campamento.elegido === null, 'la elección no se arrastra a la semana siguiente');

console.log(`== campamento errores ${errores}`);
process.exitCode = errores ? 1 : 0;
