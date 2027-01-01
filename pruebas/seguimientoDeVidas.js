// Lo que mira la prueba de vidas seguidas (pruebas/vidasSeguidas.js) además de que nada falle: la plata, el jugador (qué estudia y trabaja, cuánto le rinde el título, las
// deudas, la cuota, el grupo de competencia, cómo viene entrenando y si vivió en Europa), los años de ayudante y cómo llegó a principal, la familia y la casa, el entrenador con todo lo que puede tener
// (club, equipo, casa, escuelita, becas, reclutados), los clubes del mundo, la Selección y de qué sale el puntaje. Solo lee la partida: no cambia nada ni gasta azar.
//
// Imprime un renglón de cada cosa cada tantos años y un resumen al terminar cada vida y al final. Lo que se sale de lo esperado va en una línea "OJO": no es un
// error de la prueba, es algo para mirar. Todos los montos van en pesos de 2026.

import { faltaLugar, lugaresEnCasa } from '../engine/economia/bienes.js';
import { licenciaDeLaJugadora } from '../engine/carrera/hogar.js';
import { premiosDelCircuito } from '../engine/economia/costos.js';
import { topeDeMejoras } from '../engine/club/local.js';
import { mejorasEnObra } from '../engine/club/obras.js';
import { nivelDeEntrenador } from '../engine/entrenador/profeDelUsuario.js';
import { atributoDelEntrenador, tipoDelEntrenador, tipoNatural, topeDelAtributo } from '../engine/entrenador/atributosDelEntrenador.js';
import { sociosDelClub, cupoDeSocios } from '../engine/club/lugar.js';
import { cuotaQueAceptan } from '../engine/club/cuota.js';
import { cuentaDelClub } from '../engine/club/caja.js';
import { centroDe } from '../engine/club/altoRendimiento.js';
import { ALTO_RENDIMIENTO } from '../data/altoRendimiento.js';
import { alumnosDelEntrenador } from '../engine/entrenador/profeDelUsuario.js';
import { principalDelAyudante, seguimientoDelPrincipal } from '../engine/entrenador/relacionConElPrincipal.js';
import { tamanoDelClub } from '../engine/entrenador/ofertas.js';
import { puntajeDeLegado } from '../engine/carrera/legado.js';
import { nivelGeneral } from '../engine/jugador.js';
import { loQueHace, ocupacionEscrita, titulosDe } from '../engine/carrera/estudioYTrabajo.js';
import { estaAdentro } from '../engine/carrera/grupoDeCompetencia.js';
import { factorDeEntrenamiento } from '../engine/calidadDeEntrenamiento.js';
import { CARRERAS } from '../data/estudioYTrabajo.js';
import { ESTRES_DEL_ENTRENADOR } from '../data/nivelDeVida.js';
import { EQUIPO_PERSONAL } from '../data/equipoPersonal.js';
import { EVENTOS } from '../data/eventosDeVida.js';

/** Desde cuándo algo es para mirar. */
const OJO = {
  ocupacionDeUnClub: 1.5, // socios sobre lugares en un club del mundo
  sociosDeMasEnElPropio: 6,
  parteConPrestigioAlTope: 0.4, // de las semanas de principal
  parteConEstresAlto: 0.1,
  parteDeTorneosConAprobacionAlTope: 0.5, // aprobación de 94 o más como técnico de la Selección
  saldoDelEntrenador: 100e6,
  parteSinCubrir: 0.25, // de las semanas del club propio
  condicionDelLocal: 0.3, // las mesas o una mejora gastadas hasta acá: el dueño no las renueva
  megasDeGuardado: 12,
  parteDelJugadorEnRojo: 0.25, // de sus semanas de jugador
  aniosDeAyudante: 10,
  parteApretado: 0.5, // de sus semanas con hijos sin lugar para todos
  separaciones: 2, // en una vida
};

const millones = (n) => `${(n / 1e6).toFixed(1)}M`;
const miles = (n) => `${Math.round(n / 1000)}k`;
const porciento = (n) => `${Math.round(n * 100)} %`;
const media = (lista) => (lista.length ? lista.reduce((a, b) => a + b, 0) / lista.length : 0);
const anios = (semanas) => (semanas / 52).toFixed(1);
const contar = (mapa, clave, n = 1) => { mapa[clave] = (mapa[clave] ?? 0) + n; };

/** Los puntos de prestigio que importan: desde 50 cuesta más, desde 70 lo buscan las marcas globales y 90 es una meta. */
const ESCALONES_DE_PRESTIGIO = [50, 70, 90];
const EVENTOS_CON_EL_PRINCIPAL = new Set(EVENTOS.lista.filter((e) => e.cuando?.ayudante).map((e) => e.id));
const FRENOS_QUE_IMPORTAN = ['ofertaEuropa', 'renovarEnEuropa', 'volvioDeEuropa', 'equipoSinEl', 'salirDeLaDeuda', 'grupoDeCompetencia', 'sinPlata', 'deuda', 'semanaDeAjuste', 'quiebra', 'bienesVendidos', 'equipoSeVa', 'equipoPersonalSeVa', 'estresAlto', 'communityManagerSeVa', 'escuelitaSinClases', 'escuelitaCierra', 'centroSinPagar', 'centroCierra', 'clubNoCubre', 'vendedorReclama', 'vendedorSeQuedaConElClub', 'clubEnApuros',
  'clubVendioActivos', 'clubEnQuiebra', 'seleccionAviso', 'seleccionDespido', 'alumnoSeVa'];

const nuevoClub = () => ({
  semanas: 0, saldoMinimo: Infinity, saldo: 0, mesas: 0, mejoras: 0, socios: 0, sociosMaximos: 0, deMas: 0, profesMaximos: 0, despedidos: 0, contratados: 0, sinCubrir: 0, cuotas: [], aceptan: [], condicionMesas: 1,
  condicionMejoras: 1, renovaciones: 0, obras: 0, enObra: 0, enElTope: 0, mejorasMaximas: 0, enCurso: new Set(), guardado: 0, sueldo: 0, retiros: 0, aportes: 0, anterior: null,
});
const nuevoJugador = () => ({ premiosDelCircuito: 0, semanas: 0, desde: null, niveles: {}, clubes: {}, hizo: {}, cuota: 0, enRojo: 0, enAjuste: 0, enElGrupo: 0, factores: [], sinPagar: {}, enEuropa: 0, tuvo: {}, compro: {}, saldoMaximo: 0, quiebra: null, beca: { semanas: 0, viajes: 0, usados: 0 }, lesiones: { antes: { semanas: 0, lesiones: 0, lesionado: 0 }, conTitulo: { semanas: 0, lesiones: 0, lesionado: 0 } }, lesionado: false });
/** Lo que entró y salió de la cuenta en una etapa, por concepto, y cuántos años cerró. */
const nuevasCuentas = () => ({ anios: 0, ingresos: {}, gastos: {} });
const nuevaFamilia = () => ({ semanas: 0, convive: null, nacimientos: [], eventos: {}, conPareja: 0, relaciones: [], conHijos: 0, licencia: 0, apretado: 0, lugares: 0, arreglos: 0, pagados: 0, sinPagar: 0, antes: { hijos: 0, ampliada: false, pendiente: false } });
/** Lo que la casa le cobra a quien tiene familia. */
const GASTOS_DE_LA_FAMILIA = ['gastosDeLosHijos', 'ampliacionDeLaCasa', 'arregloDeLaCasa'];
const nuevaVida = () => ({
  familia: nuevaFamilia(),
  centro: { semanas: 0, sinPagar: 0, adentro: 0, anotados: 0, abierto: false, aperturas: [], fijos: new Set(), clinica: new Set() },
  jugador: nuevoJugador(), titulos: {}, rindio: {}, alumnosPorSemana: 0, lesionesDeAlumnos: 0,
  ayudante: { semanas: 0, sinClub: 0, relaciones: [], ofertas: 0, club: null, llego: null }, prestigio: { maximo: 0, llego: {} }, conGlobal: { jugador: 0, entrenador: 0 },
  cuentas: { jugador: nuevasCuentas(), entrenador: nuevasCuentas() },
  frenos: {}, principal: 0, entrenador: 0, prestigioAlTope: 0, estresAlto: 0, alumnos: [], nivelDeAlumnos: [], reclutados: 0, giras: 0, becas: 0, vacaciones: 0, semanasCon: {}, saldos: [],
  aprobaciones: [], cargos: 0, talentos: 0, sumados: 0, clubes: 0, estudios: { capacitaciones: {} }, atributos: null,
});

export function crearSeguimiento(partida) {
  let vida = nuevaVida();
  let club = null;
  let clubesDeLaVida = [];
  const mundo = { cerraron: 0, abrieron: 0, ocupacionMaxima: 0, pasados: 0, oros: { menores: 0, mayores: 0 } };
  const avisos = [];
  const ojo = (texto) => { avisos.push(texto); console.log(`   OJO ${texto}`); };
  const real = (monto) => monto / partida.economia.indice;
  const delClub = () => partida.mundo.clubes.find((c) => c.id === partida.club.clubId);

  /** Cuánto lo tuvo, cuándo lo abrió, quiénes pasaron y hasta dónde llegaron los fijos que siguen jugando de grandes, contra los de su edad. */
  function loDelCentro() {
    const { semanas, sinPagar, adentro, anotados, aperturas, fijos, clinica } = vida.centro;
    const { jugadores } = partida.mundo;
    const grandes = jugadores.filter((j) => !j.retirado && j.edad >= 19);
    const susGrandes = grandes.filter((j) => fijos.has(j.id));
    const edades = susGrandes.map((j) => j.edad);
    const deSuEdad = grandes.filter((j) => !fijos.has(j.id) && j.edad <= Math.max(...edades));
    const los40 = new Set(grandes.sort((a, b) => nivelGeneral(b) - nivelGeneral(a)).slice(0, 40).map((j) => j.id));
    return `${anios(semanas)} años abierto (lo abrió a los ${aperturas.join(', ')}; ${sinPagar} semanas sin pagar) | pasaron ${fijos.size} fijos (${(adentro / semanas).toFixed(1)} a la vez) y ${clinica.size} de la clínica (${(anotados / semanas).toFixed(1)} anotados)`
      + (susGrandes.length ? ` | ${susGrandes.length} fijos siguen jugando de grandes, de nivel ${media(susGrandes.map(nivelGeneral)).toFixed(1)} (los demás de hasta esa edad, ${media(deSuEdad.map(nivelGeneral)).toFixed(1)}), ${susGrandes.filter((j) => los40.has(j.id)).length} entre los 40 mejores` : '');
  }

  function semanaDelClub(r) {
    const propio = partida.club;
    const c = delClub();
    club ??= nuevoClub();
    const socios = sociosDelClub(partida.mundo, c.id).length;
    const profes = c.profes.filter((p) => !p.usuario).length;
    const mejoras = Object.values(c.condicion?.mejoras ?? {});
    Object.assign(club, {
      semanas: club.semanas + 1, saldo: real(propio.caja.saldo), saldoMinimo: Math.min(club.saldoMinimo, real(propio.caja.saldo)), mesas: c.mesas, mejoras: c.mejoras.length, socios,
      sociosMaximos: Math.max(club.sociosMaximos, socios), deMas: Math.max(club.deMas, socios - cupoDeSocios(c)), profes, profesMaximos: Math.max(club.profesMaximos, profes), nivel: c.nivel,
      condicionMesas: Math.min(club.condicionMesas, c.condicion?.mesas ?? 1), condicionMejoras: Math.min(club.condicionMejoras, ...mejoras),
    });
    const enObra = mejorasEnObra(c);
    for (const id of enObra) if (!club.enCurso.has(id)) club.obras += 1;
    club.enCurso = new Set(enObra);
    if (c.obras) club.enObra += 1;
    club.mejorasMaximas = Math.max(club.mejorasMaximas, c.mejoras.length);
    if (c.mejoras.length + enObra.length >= topeDeMejoras(c)) club.enElTope += 1;
    if (!cuentaDelClub(partida).alcanza) club.sinCubrir += 1;
    club.guardado += real(propio.sueldoGuardado ?? 0);
    club.sueldo += real(propio.caja.semana.gastos.sueldoDelDueño ?? 0);
    club.cuotas.push(propio.cuotaFactor);
    club.aceptan.push(cuotaQueAceptan(partida));
    for (const hecho of r.acciones?.club?.hechos ?? []) if (hecho === 'despido') club.despedidos += 1; else if (hecho === 'contrato') club.contratados += 1; else if (hecho === 'camisetas') club.camisetas = (club.camisetas ?? 0) + 1;
    club.retiros += real(propio.retiros - (club.anterior?.retiros ?? 0));
    club.aportes += real(propio.aportes - (club.anterior?.aportes ?? 0));
    if (club.anterior) {
      if ((c.condicion?.mesas ?? 1) - club.anterior.mesas > 0.1) club.renovaciones += 1;
      for (const [id, x] of Object.entries(c.condicion?.mejoras ?? {})) if (x - (club.anterior.mejoras[id] ?? x) > 0.1) club.renovaciones += 1;
    }
    club.anterior = { mesas: c.condicion?.mesas ?? 1, mejoras: { ...c.condicion?.mejoras }, retiros: propio.retiros, aportes: propio.aportes };
  }

  function cerrarElClub(motivo) {
    if (!club) return;
    const k = club;
    clubesDeLaVida.push(`   club propio (${motivo}): ${k.semanas} semanas | mesas ${k.mesas}, mejoras ${k.mejoras}, nivel ${Math.round(k.nivel)} | socios ${k.socios}, hasta ${k.sociosMaximos} | cuota de ${Math.min(...k.cuotas).toFixed(1)} a ${Math.max(...k.cuotas).toFixed(1)}, aceptaban en promedio ${media(k.aceptan).toFixed(2)} | profes hasta ${k.profesMaximos}, contratados ${k.contratados}, despedidos ${k.despedidos}\n`
      + `     caja mínima ${miles(k.saldoMinimo)} y final ${miles(k.saldo)} | el dueño cobró ${millones(k.sueldo)} de sueldo, retiró ${millones(k.retiros)} y puso ${millones(k.aportes)}, dejó de cobrar ${millones(k.guardado)} para la reserva | sin cubrir los gastos ${porciento(k.sinCubrir / k.semanas)} de las semanas | condición mínima: mesas ${porciento(k.condicionMesas)}, mejoras ${porciento(k.condicionMejoras)}, renovaciones ${k.renovaciones} | camisetas encargadas ${k.camisetas ?? 0}\n`
      + `     obras de mejoras ${k.obras}, ${porciento(k.enObra / k.semanas)} de las semanas con alguna obra | mejoras hasta ${k.mejorasMaximas}, con el local al tope de mejoras el ${porciento(k.enElTope / k.semanas)} de las semanas`);
    if (k.sinCubrir / k.semanas > OJO.parteSinCubrir) ojo(`el club propio no cubría sus gastos el ${porciento(k.sinCubrir / k.semanas)} de las semanas`);
    if (k.deMas > OJO.sociosDeMasEnElPropio) ojo(`el club propio llegó a tener ${k.deMas} socios más que lugares`);
    if (Math.min(k.condicionMesas, k.condicionMejoras) < OJO.condicionDelLocal) ojo(`el local del club propio se gastó sin renovarse (mesas ${porciento(k.condicionMesas)}, mejoras ${porciento(k.condicionMejoras)})`);
    club = null;
  }

  /** Lo que le dejó esta semana cada título, en plata: lo que ganó o ahorró de más por tenerlo. */
  function loQueRindioElTitulo() {
    const { economia, usuario, club: propio, etapa } = partida;
    const { ingresos, gastos } = economia.semana;
    const caja = propio?.caja.semana ?? { ingresos: {}, gastos: {} };
    for (const id of titulosDe(usuario.formacion)) {
      const e = CARRERAS[id].efectos;
      const deMas = (monto, factor) => (factor ? (monto ?? 0) * (1 - 1 / factor) : 0); // con un factor menor que 1 da negativo: es lo que ahorró
      const trabajo = etapa === 'entrenador' ? (e.trabajoDeEntrenador ? ingresos.trabajo ?? 0 : 0) : deMas(ingresos.trabajo, e.trabajo);
      const ahorro = -deMas((gastos.curso ?? 0) + (gastos.cursos ?? 0), e.cursos) - deMas((caja.gastos.alquiler ?? 0) + (caja.gastos.mantenimiento ?? 0), e.gastosDelClub);
      const monto = trabajo + deMas(ingresos.darClases, e.darClases) + deMas(caja.ingresos.sponsors, e.auspicios) + ahorro;
      const donde = (vida.rindio[id] ??= { jugador: 0, entrenador: 0 });
      donde[etapa] += real(monto);
    }
  }

  const tieneUnaGlobal = () => partida.redes.contratos.some((c) => c.escalon === 'marcaGlobal');

  function semanaDelJugador(r) {
    const { usuario: u, economia } = partida;
    const j = vida.jugador;
    j.semanas += 1;
    j.desde ??= u.edad;
    contar(j.clubes, u.clubId);
    contar(j.hizo, ocupacionEscrita(u));
    j.cuota += real(economia.semana.gastos.cuotaDelClub ?? 0);
    if (economia.saldo < 0) j.enRojo += 1;
    if (u.residencia) j.enEuropa += 1;
    if (u.becaDeProyeccion) { // la beca de proyección: cuánto la tuvo y cuántos viajes le pagó (la cuenta de usados vuelve a 0 cuando se renueva)
      const { usados } = u.becaDeProyeccion;
      j.beca.semanas += 1;
      j.beca.viajes += Math.max(0, usados - j.beca.usados);
      j.beca.usados = usados;
    }
    if (tieneUnaGlobal()) vida.conGlobal.jugador += 1;
    j.saldoMaximo = Math.max(j.saldoMaximo, real(economia.saldo));
    if (u.equipoPersonal) contar(j.tuvo, EQUIPO_PERSONAL.niveles[u.equipoPersonal.nivel].nombre.toLowerCase());
    for (const que of [u.bienes?.vivienda, u.bienes?.auto && 'auto']) if (que) { contar(j.tuvo, que); j.compro[que] ??= u.edad; }
    j.premiosDelCircuito += real(premiosDelCircuito(economia, r.mundo?.internacional, u.id));
    const tramo = j.lesiones[titulosDe(u.formacion).length ? 'conTitulo' : 'antes'];
    tramo.semanas += 1;
    if (u.estado.lesion) { tramo.lesionado += 1; if (!j.lesionado) tramo.lesiones += 1; }
    j.lesionado = Boolean(u.estado.lesion);
    if (economia.enAjuste) j.enAjuste += 1;
    if (estaAdentro(u)) j.enElGrupo += 1;
    j.factores.push(factorDeEntrenamiento(u));
    if (u.edad % 4 === 2) j.niveles[u.edad] = nivelGeneral(u);
    for (const f of r.frenos) {
      if (f.tipo === 'sinPlata') for (const b of f.bloqueos) contar(j.sinPagar, b.concepto);
      if (f.tipo === 'quiebra') j.quiebra = u.edad;
    }
  }

  /** Los años de ayudante, cómo se lleva con su principal y cómo llegó al puesto: en qué club, de qué tamaño y si era el suyo. */
  function semanaHastaSerPrincipal(r) {
    const { entrenador: e, usuario, mundo: m } = partida;
    const a = vida.ayudante;
    a.ofertas += r.frenos.filter((f) => f.tipo === 'ofertaEntrenador').flatMap((f) => f.ofertas).filter((o) => o.rol === 'principal').length;
    if (e.rol === 'principal') {
      const suyo = m.clubes.find((c) => c.id === e.clubId);
      a.llego ??= { edad: usuario.edad, enElSuyo: a.club === null ? null : e.clubId === a.club, tamano: tamanoDelClub(suyo), nivel: Math.round(suyo.nivel) };
      return;
    }
    if (!e.rol) { a.sinClub += 1; return; }
    a.semanas += 1;
    a.club = e.clubId;
    const principal = principalDelAyudante(partida);
    if (principal) a.relaciones.push(seguimientoDelPrincipal(e, principal).relacion);
  }

  function semanaDelEntrenador(r) {
    const { entrenador: e, usuario } = partida;
    vida.entrenador += 1;
    semanaHastaSerPrincipal(r);
    const { curso } = r.acciones ?? {};
    if (curso?.tipo === 'capacitacion') contar(vida.estudios.capacitaciones, curso.tema);
    if (e.atributos) vida.atributos = comoQuedo(e);
    vida.prestigio.maximo = Math.max(vida.prestigio.maximo, e.prestigio);
    for (const n of ESCALONES_DE_PRESTIGIO) if (e.prestigio >= n) vida.prestigio.llego[n] ??= usuario.edad;
    if (tieneUnaGlobal()) vida.conGlobal.entrenador += 1;
    if (loQueHace(usuario)[0] !== 'dedicacion') contar(vida.semanasCon, ocupacionEscrita(usuario).toLowerCase());
    vida.alumnosPorSemana += alumnosDelEntrenador(partida.mundo, e).length;
    if (usuario.estado.estres >= ESTRES_DEL_ENTRENADOR.alto) vida.estresAlto += 1;
    vida.reclutados += r.acciones?.reclutados?.length ?? 0;
    if (r.acciones?.vacaciones) vida.vacaciones += 1;
    vida.giras += (r.acciones?.becas?.giras ?? 0) > 0 ? 1 : 0;
    vida.becas += (r.acciones?.becas?.beca ?? 0) > 0 ? 1 : 0;
    for (const puesto of Object.keys(e.equipo ?? {})) contar(vida.semanasCon, puesto);
    if (usuario.bienes?.vivienda) contar(vida.semanasCon, usuario.bienes.vivienda);
    if (usuario.bienes?.auto) contar(vida.semanasCon, 'auto');
    if (e.escuelita) contar(vida.semanasCon, `escuelita de ${e.escuelita.dias} por semana`);
    const centro = centroDe(partida);
    if (centro) contar(vida.semanasCon, `centro con entrenador ${ALTO_RENDIMIENTO.entrenadores[centro.entrenador.tipo].nombre.toLowerCase()}`);
    if (centro) {
      const c = vida.centro;
      c.semanas += 1;
      if (centro.sinPagar) c.sinPagar += 1;
      c.adentro += centro.alumnos.length;
      c.anotados += centro.clinica.length;
      if (!c.abierto) c.aperturas.push(usuario.edad);
      for (const a of centro.alumnos) c.fijos.add(a.id);
      for (const id of centro.vinieron) c.clinica.add(id);
    }
    vida.centro.abierto = Boolean(centro);
    if (e.tecnico) contar(vida.semanasCon, `Selección ${e.tecnico.categoria}`);
    if (e.rol === 'principal') {
      const alumnos = alumnosDelEntrenador(partida.mundo, e);
      vida.principal += 1;
      if (e.prestigio >= 99) vida.prestigioAlTope += 1;
      vida.alumnos.push(alumnos.length);
      if (alumnos.length) vida.nivelDeAlumnos.push(media(alumnos.map(nivelGeneral)));
    }
    for (const f of r.frenos) {
      if (f.tipo === 'seleccionTorneo') vida.aprobaciones.push(f.aprobacion);
      if (f.tipo === 'talentoDeLaEscuelita') vida.talentos += 1;
      if (f.tipo === 'alumnoLesionado') vida.lesionesDeAlumnos += 1;
    }
  }

  /** Sus atributos, su nivel y el que tendría sin nada de lo aprendido haciendo y estudiando. */
  function comoQuedo(e) {
    const sinAprender = { ...e, atributos: Object.fromEntries(Object.entries(e.atributos).map(([k, a]) => [k, { ...a, ganado: 0 }])) };
    const enElTope = Object.keys(e.atributos).filter((k) => atributoDelEntrenador(e, k) >= topeDelAtributo(e, k) - 0.5);
    const tipo = `${tipoDelEntrenador(e)}${tipoDelEntrenador(e) === tipoNatural(e) ? ' (natural)' : ''}`;
    return { tipo, enElTope, nivel: nivelDeEntrenador(e), sinAprender: nivelDeEntrenador(sinAprender), valores: Object.fromEntries(Object.keys(e.atributos).map((k) => [k, Math.round(atributoDelEntrenador(e, k))])) };
  }

  function anioCerrado(r) {
    const m = partida.mundo;
    const { cerraron = [], abrieron = [] } = r.mundo?.vidaDeClubes ?? {};
    mundo.cerraron += cerraron.length;
    mundo.abrieron += abrieron.length;
    for (const c of m.clubes.filter((x) => !x.cerrado && x.mesas > 0)) {
      const ocupacion = sociosDelClub(m, c.id).length / cupoDeSocios(c);
      if (ocupacion > OJO.ocupacionDeUnClub) mundo.pasados += 1;
      if (ocupacion > mundo.ocupacionMaxima) Object.assign(mundo, { ocupacionMaxima: ocupacion, elMasLleno: `${c.nombre} en ${m.anio}` });
    }
    const cuenta = partida.economia.anios.at(-1);
    const suma = vida.cuentas[partida.etapa];
    if (!cuenta || !suma) return;
    suma.anios += 1;
    if (partida.etapa === 'entrenador') vida.saldos.push(real(partida.economia.saldo));
    for (const lado of ['ingresos', 'gastos']) for (const [concepto, monto] of Object.entries(cuenta[lado])) contar(suma[lado], concepto, real(monto));
  }

  /** Lo que entra y lo que sale por año en una etapa, de lo que más pesa a lo que menos. */
  function porAnio({ anios: cerrados, ...cuentas }) {
    const lista = (mapa) => Object.entries(mapa).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `${k} ${millones(n / cerrados)}`).join(', ');
    return cerrados ? `   entra por año: ${lista(cuentas.ingresos)}\n   sale por año: ${lista(cuentas.gastos)}` : '   no cerró ningún año en esta etapa';
  }

  /** La pareja, los hijos, el lugar y los arreglos, semana a semana. Lo que se paga al contestar un aviso se ve a la semana siguiente. */
  function semanaDeLaFamilia(r) {
    const { hogar, usuario } = partida;
    const f = vida.familia;
    const ampliada = usuario.bienes?.ampliada ?? 0;
    const pendiente = Boolean(usuario.bienes?.arreglo?.pendiente);
    f.semanas += 1;
    if (hogar.pareja) { f.conPareja += 1; f.relaciones.push(hogar.pareja.relacion); }
    if (hogar.pareja?.conviven) f.convive ??= usuario.edad;
    if (licenciaDeLaJugadora(partida) === 'parada') f.licencia += 1;
    for (let i = f.antes.hijos; i < hogar.hijos.length; i += 1) f.nacimientos.push(usuario.edad);
    if (hogar.hijos.length) f.conHijos += 1;
    if (faltaLugar(partida)) f.apretado += 1;
    if (ampliada > (f.antes.ampliada || 0)) f.lugares += ampliada - (f.antes.ampliada || 0);
    for (const x of r.frenos) {
      if (x.tipo === 'arregloDeLaCasa') f.arreglos += 1;
      if (x.tipo === 'eventoDeVida') contar(f.eventos, x.evento.id);
    }
    if (f.antes.pendiente && !pendiente) f.pagados += 1;
    if (pendiente) f.sinPagar += 1;
    f.antes = { hijos: hogar.hijos.length, ampliada, pendiente };
  }

  /** Lo de la familia en esta vida hasta acá. */
  function loDeLaFamilia() {
    const f = vida.familia;
    const { pareja, hijos } = partida.hogar;
    const veces = (id) => f.eventos[id] ?? 0;
    const gastado = GASTOS_DE_LA_FAMILIA.map((c) => `${c} ${millones((vida.cuentas.jugador.gastos[c] ?? 0) + (vida.cuentas.entrenador.gastos[c] ?? 0))}`).join(', ');
    console.log(`   familia: ${pareja ? `pareja (${Math.round(pareja.relacion)})` : 'sin pareja'}, con pareja ${porciento(f.conPareja / Math.max(1, f.semanas))} del tiempo${f.relaciones.length ? ` (relación ${Math.round(media(f.relaciones))} en promedio)` : ''}, convive desde los ${f.convive ?? '-'} | crisis ${veces('crisisDeLaPareja')}, separaciones ${veces('separacion')}, un hijo extraña ${veces('unHijoQueExtrania')}`);
    console.log(`   hijos: ${hijos.length}${f.nacimientos.length ? `, nacieron a los ${f.nacimientos.join(', ')}` : ''}${hijos.length ? ` (relación ${hijos.map((h) => Math.round(h.relacion)).join(', ')})` : ''} | le preguntaron ${veces('tenerUnHijo')} veces | apretados ${porciento(f.apretado / Math.max(1, f.conHijos))} del tiempo con hijos, sumó lugar ${f.lugares} veces${f.licencia ? ` | parada por embarazo ${f.licencia} semanas` : ''}`);
    console.log(`   casa: ${partida.usuario.bienes?.vivienda ?? 'alquiler'}, entran ${lugaresEnCasa(partida.usuario)} | arreglos pedidos ${f.arreglos}, pagados ${f.pagados}, ${f.sinPagar} semanas sin pagar | gastó (años cerrados) ${gastado}`);
    if (f.conHijos && f.apretado / f.conHijos > OJO.parteApretado) ojo(`vivió apretado el ${porciento(f.apretado / f.conHijos)} del tiempo con hijos`);
    if (veces('separacion') > OJO.separaciones) ojo(`se separó ${veces('separacion')} veces`);
  }

  /** Cuánto fue ayudante, cómo se llevó con su principal y cómo llegó al puesto. */
  function comoLlegoAPrincipal() {
    const { semanas, sinClub, relaciones, ofertas, llego } = vida.ayudante;
    const eventos = partida.eventos.historial.filter((x) => EVENTOS_CON_EL_PRINCIPAL.has(x.id)).length;
    const relacion = relaciones.length ? `se llevó con su principal de ${Math.round(Math.min(...relaciones))} a ${Math.round(Math.max(...relaciones))} (al final ${Math.round(relaciones.at(-1))}), con ${eventos} eventos entre los dos` : 'sin principal con quien llevarse';
    const como = llego ? `principal a los ${llego.edad} en un club ${llego.tamano} de nivel ${llego.nivel}${llego.enElSuyo === null ? '' : llego.enElSuyo ? ', el mismo donde era ayudante' : ', otro que el suyo'}` : 'nunca llegó a principal';
    return `${anios(semanas)} años de ayudante y ${sinClub} semanas sin club | ${relacion} | recibió ${ofertas} ofertas de principal | ${como}`;
  }

  return {
    /** Después de cada semana jugada. */
    semana(r, { cerroElAnio }) {
      for (const f of r.frenos) if (FRENOS_QUE_IMPORTAN.includes(f.tipo)) contar(vida.frenos, f.tipo);
      if (partida.club) semanaDelClub(r); else cerrarElClub('terminó en vida del dueño');
      for (const f of r.frenos) if (f.tipo === 'seRecibio') vida.titulos[f.carrera] = partida.usuario.edad;
      if (partida.etapa === 'entrenador') semanaDelEntrenador(r); else semanaDelJugador(r);
      loQueRindioElTitulo();
      semanaDeLaFamilia(r);
      for (const t of r.mundo?.continentales ?? []) for (const c of t.competencias ?? []) mundo.oros[c.categoria === 'mayores' ? 'mayores' : 'menores'] += (c.argentinos ?? []).filter((a) => a.nivel === 1).length;
      if (cerroElAnio) anioCerrado(r);
    },

    /** Los renglones de cada tantos años. */
    parcial() {
      const m = partida.mundo;
      const mejores = m.jugadores.filter((j) => !j.retirado).map(nivelGeneral).sort((a, b) => b - a).slice(0, 40);
      console.log(`   mundo: los 40 mejores ${media(mejores).toFixed(1)} de nivel | clubes: cerraron ${mundo.cerraron}, abrieron ${mundo.abrieron}, el más lleno ${porciento(mundo.ocupacionMaxima)} (${mundo.elMasLleno ?? '-'}) | oros continentales de Argentina: menores ${mundo.oros.menores}, mayores ${mundo.oros.mayores}`);
      if (mundo.pasados) ojo(`clubes con más del ${porciento(OJO.ocupacionDeUnClub)} de sus lugares al cerrar el año: ${mundo.pasados} veces`);
      Object.assign(mundo, { cerraron: 0, abrieron: 0, ocupacionMaxima: 0, pasados: 0, elMasLleno: undefined, oros: { menores: 0, mayores: 0 } });
      if (partida.etapa === 'jugador') {
        const { usuario: u } = partida;
        console.log(`   jugador: nivel ${nivelGeneral(u).toFixed(1)}, ${u.federacion.division ?? 'sin división'}, ganó ${porciento(u.historial.partidosGanados / Math.max(1, u.historial.partidosJugados))} de ${u.historial.partidosJugados} partidos | en la cuenta ${millones(real(partida.economia.saldo))} | lesiones ${u.historial.lesiones} | ${ocupacionEscrita(u)} | ${estaAdentro(u) ? 'en el grupo de competencia' : 'fuera del grupo'} | entrena a ${factorDeEntrenamiento(u).toFixed(3)} de su techo`);
      }
      if (partida.etapa === 'entrenador') {
        const e = partida.entrenador;
        const alumnos = alumnosDelEntrenador(m, e);
        console.log(`   entrenador: ${e.rol ?? 'sin club'}, prestigio ${Math.round(e.prestigio)}, ${alumnos.length} alumnos de nivel ${media(alumnos.map(nivelGeneral)).toFixed(1)} | en la cuenta ${millones(real(partida.economia.saldo))} | estrés ${Math.round(partida.usuario.estado.estres)} | equipo ${Object.keys(e.equipo ?? {}).join(', ') || 'nadie'}${centroDe(partida) ? ` | centro con entrenador ${ALTO_RENDIMIENTO.entrenadores[centroDe(partida).entrenador.tipo].nombre.toLowerCase()}` : ''} | vive en ${partida.usuario.bienes?.vivienda ?? 'alquiler'}${partida.usuario.bienes?.auto ? ' con auto' : ''}${e.escuelita ? ` | escuelita ${Math.round(e.escuelita.chicos)} chicos, nombre ${Math.round(e.escuelita.renombre)}` : ''}`);
        if (e.atributos) console.log(`   atributos del entrenador (nivel ${nivelDeEntrenador(e)}): ${Object.keys(e.atributos).map((k) => `${k} ${Math.round(atributoDelEntrenador(e, k))} (+${e.atributos[k].ganado.toFixed(1)})`).join(', ')}`);
      }
      loDeLaFamilia();
      if (club && partida.club) console.log(`   club propio: ${club.socios}/${cupoDeSocios(delClub())} socios, ${club.mesas} mesas, ${club.mejoras} mejoras, ${club.profes} profes, cuota ${partida.club.cuotaFactor.toFixed(1)} (aceptan ${cuotaQueAceptan(partida).toFixed(2)}), caja ${miles(club.saldo)}, sacó ${millones(club.retiros)}, sin cubrir ${club.sinCubrir} semanas`);
    },

    /** Al terminar una vida. */
    finDeVida(v) {
      cerrarElClub('el dueño se retiró');
      const e = v.entrenador;
      console.log(`   de jugador: ${v.anios} años, nivel ${v.mejores.nivel}, mejor puesto nacional ${v.mejores.puestoNacional ?? '-'} y mundial ${v.mejores.puestoMundial ?? '-'}, ganó ${porciento(v.ganados / Math.max(1, v.partidos))} de ${v.partidos} partidos, medallas ${JSON.stringify(v.medallasInternacionales)}`);
      const j = vida.jugador;
      loDeLaFamilia();
      if (j.semanas) {
        const parte = (n) => porciento(n / j.semanas);
        const lista = (mapa, valor) => Object.entries(mapa).map(([k, n]) => `${k} ${valor(n)}`).join(', ') || 'nada';
        console.log(`   sus clubes: ${lista(j.clubes, parte)} | cuota ${miles(j.cuota / j.semanas)} por semana | en el grupo de competencia ${parte(j.enElGrupo)} del tiempo | su techo por entrenar: de ${Math.min(...j.factores).toFixed(3)} a ${Math.max(...j.factores).toFixed(3)}, promedio ${media(j.factores).toFixed(3)}`);
        console.log(`   nivel por edad: ${lista(j.niveles, (n) => n.toFixed(1))}`);
        console.log(`   qué hizo de jugador: ${lista(j.hizo, parte)} | en rojo ${parte(j.enRojo)} de las semanas, en ajuste ${parte(j.enAjuste)}, ${j.quiebra ? `quebró a los ${j.quiebra}` : 'no quebró'} | lo que no pudo pagar: ${lista(j.sinPagar, (n) => n)}`);
        console.log(`   en qué gastó de jugador: ${lista(j.tuvo, parte)} del tiempo${Object.keys(j.compro).length ? ` | compró ${lista(j.compro, (edad) => `a los ${edad}`)}` : ''} | lo más que tuvo en la cuenta: ${millones(j.saldoMaximo)}`);
        const deUnTramo = ({ semanas, lesiones, lesionado }) => (semanas ? `${(lesiones * 52 / semanas).toFixed(2)} por año y ${porciento(lesionado / semanas)} de las semanas lesionado` : 'nada');
        const { contratos = [] } = partida.usuario.historial;
        console.log(`   Europa: vivió ${anios(j.enEuropa)} años, ${contratos.length} contratos${contratos.length ? ` (${contratos.map((c) => `${c.anio} ${c.liga}`).join(', ')})` : ''} | marca global ${parte(vida.conGlobal.jugador)} del tiempo | con su equipo personal se le corrió el techo ${porciento(partida.usuario.techoGanado ?? 0)}`);
        console.log(`   premios: ${millones((vida.cuentas.jugador.ingresos.premios ?? 0))} en años cerrados, de los cuales ${millones(j.premiosDelCircuito)} fueron de los WTT`);
        console.log(porAnio(vida.cuentas.jugador));
        console.log(`   beca de proyección: ${j.beca.semanas ? `la tuvo ${anios(j.beca.semanas)} años y le pagó ${j.beca.viajes} viajes` : 'nunca'}`);
        console.log(`   sus lesiones: antes del título, ${deUnTramo(j.lesiones.antes)}; con título, ${deUnTramo(j.lesiones.conTitulo)}`);
        if (j.quiebra) ojo(`quebró de jugador a los ${j.quiebra}`);
        if (j.enRojo / j.semanas > OJO.parteDelJugadorEnRojo) ojo(`pasó en rojo el ${parte(j.enRojo)} de sus semanas de jugador`);
      }
      const rindio = Object.entries(vida.rindio).map(([id, { jugador, entrenador }]) => `${CARRERAS[id].nombre}: ${millones(jugador)} de jugador y ${millones(entrenador)} de entrenador`).join(' | ');
      console.log(`   títulos: ${Object.entries(vida.titulos).map(([id, edad]) => `${CARRERAS[id].nombre} a los ${edad}`).join(', ') || 'ninguno'}${rindio ? ` | le rindió en plata: ${rindio}` : ''}`);
      if (!Object.keys(vida.titulos).length) ojo('no se recibió: esta vida no mide lo que da un título');
      const total = puntajeDeLegado(v);
      const sin = {
        'títulos propios': { ...v, titulos: {} }, 'medallas propias': { ...v, medallasInternacionales: {} }, 'puesto mundial': { ...v, mejores: { ...v.mejores, puestoMundial: null } }, metas: { ...v, metas: [] },
        ...(e && {
          'alumnos formados': { ...v, entrenador: { ...e, alumnosFormados: 0 } }, 'títulos de alumnos': { ...v, entrenador: { ...e, titulosDeAlumnos: {} } }, prestigio: { ...v, entrenador: { ...e, prestigio: 0 } },
          'Selección': { ...v, entrenador: { ...e, seleccion: null } }, 'club propio': { ...v, entrenador: { ...e, clubesPropios: [] } }, escuelita: { ...v, entrenador: { ...e, escuelitas: [] } },
        }),
      };
      const partes = Object.entries(sin).map(([que, otro]) => [que, total - puntajeDeLegado(otro)]).filter(([, puntos]) => puntos >= 0.1).sort((a, b) => b[1] - a[1]);
      console.log(`   puntaje ${total}: ${partes.map(([que, puntos]) => `${que} ${Math.round(puntos * 10) / 10}`).join(', ')}`);
      if (vida.entrenador) {
        const { maximo, llego } = vida.prestigio;
        console.log(`   ayudante: ${comoLlegoAPrincipal()}`);
        console.log(`   prestigio: hasta ${Math.round(maximo)}${ESCALONES_DE_PRESTIGIO.map((n) => ` | ${n} ${llego[n] ? `a los ${llego[n]}` : 'nunca'}`).join('')} | marca global ${porciento(vida.conGlobal.entrenador / vida.entrenador)} del tiempo`);
        console.log(`   entrenador: ${anios(vida.entrenador)} años, ${anios(vida.principal)} de principal | alumnos ${media(vida.alumnos).toFixed(1)} en promedio, hasta ${Math.max(0, ...vida.alumnos)}, de nivel ${media(vida.nivelDeAlumnos).toFixed(1)} | reclutó ${vida.reclutados} | prestigio al tope ${porciento(vida.prestigioAlTope / Math.max(1, vida.principal))} del tiempo | estrés alto ${porciento(vida.estresAlto / vida.entrenador)}, vacaciones ${vida.vacaciones}`);
        const { capacitaciones } = vida.estudios;
        console.log(`   estudió: capacitaciones ${Object.entries(capacitaciones).map(([k, n]) => `${k} ${n}`).join(', ') || 'ninguna'}`);
        const q = vida.atributos;
        if (q) console.log(`   atributos al retirarse: nivel ${q.nivel} (sin aprender nada sería ${q.sinAprender}) | ${Object.entries(q.valores).map(([k, n]) => `${k} ${n}`).join(', ')}`);
        if (q) console.log(`   tipo: ${q.tipo} | en su tope: ${q.enElTope.join(', ') || 'ninguno'}`);
        if (q && Object.values(q.valores).filter((n) => n >= 95).length >= 3) ojo('tres atributos o más quedan pegados al máximo');
        console.log(`   historial de torneos de sus alumnos: ${Math.round((JSON.stringify(partida.entrenador?.historialDeAlumnos ?? {}).length) / 1024)} kB`);
        console.log(`   lesiones de sus alumnos: ${(vida.lesionesDeAlumnos / Math.max(1, vida.alumnosPorSemana / 52)).toFixed(2)} por alumno y por año`);
        console.log(`   en qué gastó (años con cada cosa): ${Object.entries(vida.semanasCon).map(([k, n]) => `${k} ${anios(n)}`).join(', ') || 'nada'} | giras ${vida.giras}, becas ${vida.becas}, talentos de la escuelita ${vida.talentos}`);
        if (vida.centro.semanas) console.log(`   centro de alto rendimiento: ${loDelCentro()}`);
        console.log(porAnio(vida.cuentas.entrenador));
        console.log(`   en la cuenta al cerrar cada año: mínimo ${millones(Math.min(...vida.saldos))}, promedio ${millones(media(vida.saldos))}, máximo ${millones(Math.max(...vida.saldos))}, último ${millones(vida.saldos.at(-1) ?? 0)}`);
        if (vida.aprobaciones.length) console.log(`   Selección: ${vida.aprobaciones.length} torneos, aprobación de ${Math.min(...vida.aprobaciones)} a ${Math.max(...vida.aprobaciones)}, promedio ${Math.round(media(vida.aprobaciones))}, al tope en ${porciento(vida.aprobaciones.filter((a) => a >= 94).length / vida.aprobaciones.length)}`);
        clubesDeLaVida.forEach((linea) => console.log(linea));
        if (Math.max(...vida.saldos) > OJO.saldoDelEntrenador) ojo(`la cuenta del entrenador llegó a ${millones(Math.max(...vida.saldos))}`);
        if (vida.ayudante.semanas / 52 > OJO.aniosDeAyudante) ojo(`fue ayudante ${anios(vida.ayudante.semanas)} años`);
        if (!vida.ayudante.llego) ojo('nunca llegó a principal');
        if (vida.prestigioAlTope / Math.max(1, vida.principal) > OJO.parteConPrestigioAlTope) ojo('el prestigio pasa demasiado tiempo al tope');
        if (vida.estresAlto / vida.entrenador > OJO.parteConEstresAlto) ojo('pasa demasiado tiempo con el estrés alto');
        if (vida.aprobaciones.filter((a) => a >= 94).length > vida.aprobaciones.length * OJO.parteDeTorneosConAprobacionAlTope) ojo('la aprobación de la Selección se clava arriba');
      }
      console.log(`   avisos que recibió: ${Object.entries(vida.frenos).map(([k, n]) => `${k} ${n}`).join(', ') || 'ninguno'}`);
      vida = nuevaVida();
      clubesDeLaVida = [];
    },

    /** Al final: qué ocupa el guardado y todo lo que quedó para mirar. */
    resumen(megas) {
      const pesos = Object.entries(partida).map(([k, x]) => [k, JSON.stringify(x)?.length ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      console.log(`lo que más ocupa en la partida: ${pesos.map(([k, n]) => `${k} ${(n / 1048576).toFixed(2)} MB`).join(', ')}`);
      const { liga, copa } = partida.mundo;
      const kb = (x) => `${Math.round((JSON.stringify(x)?.length ?? 0) / 1024)} kB`;
      console.log(`cómo va la Liga ocupa ${kb(liga)} y la Copa ${kb(copa)} | los torneos de esta vida ${kb(partida.carrera.torneos)}, de los que ${kb(partida.carrera.torneos.map((t) => t.equipo).filter(Boolean))} son lo que hizo su equipo`);
      if (megas > OJO.megasDeGuardado) ojo(`el guardado llegó a ${megas.toFixed(1)} MB`);
      console.log(`para mirar: ${avisos.length ? `${avisos.length} avisos OJO arriba` : 'nada'}`);
    },
  };
}
