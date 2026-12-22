// Revisión de los golpes que se pueden hacer (v0.92.0): lo que en la realidad no se puede, en el partido no existe. engine/partido/posibles.js, CUANDO_SE_PUEDE de
// data/golpes.js y las opciones de api/decisionesEnVivo.js.
// Uso: node pruebas/revisiones/golpes-posibles.js [semilla] [partidos]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira la regla caso por caso, que con cualquier pelota y desde cualquier lado quede algo para hacer, que en los
// partidos nadie haga un golpe imposible (ni el usuario, ni su jugador, ni el rival, en singles y en dobles), lo que ofrece la API, los consejos y los nombres.
import { crearAzar } from '../../engine/azar.js';
import { crearJugador } from '../../engine/jugador.js';
import { jugarPartido, jugarPartidoDobles } from '../../engine/partido/partido.js';
import { sePuede, golpesPosibles } from '../../engine/partido/posibles.js';
import { consejoDePartido, ajusteDeSet } from '../../engine/carrera/consejos.js';
import { CUANDO_SE_PUEDE, SAQUES_DETALLADOS, RECEPCIONES_DETALLADAS, TERCERAS_DETALLADAS, PELOTEO_DETALLADO } from '../../data/golpes.js';
import { TEXTOS_DE_PARTIDO, TEXTOS_DE_DOBLES } from '../../data/consejos.js';
import { argumento } from './comun.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 3);
const PARTIDOS = argumento(1, 300);
const FASES = ['recepcion', 'tercera', 'peloteo'];
const CATALOGO = { recepcion: RECEPCIONES_DETALLADAS, tercera: TERCERAS_DETALLADAS, peloteo: PELOTEO_DETALLADO };

console.log('1. La regla');
{
  const pelota = (cambios = {}) => ({ profundidad: 'media', altura: 'media', efecto: 'topeado', ...cambios });
  const alguno = (golpes, p, pos) => golpes.filter((g) => FASES.some((f) => CATALOGO[f][g] && sePuede(f, g, p, pos)));
  const no = (golpes, p, pos, texto) => { const pueden = alguno(golpes, p, pos); verificar(!pueden.length, `${texto}${pueden.length ? `: ${pueden.join(', ')}` : ''}`); };
  const [cerca, medio, lejos] = [0.1, 0.52, 0.9].map((distancia) => ({ distancia }));
  verificar(FASES.every((f) => Object.keys(CUANDO_SE_PUEDE[f]).every((g) => CATALOGO[f][g])), 'las reglas son de golpes que existen');
  no(['tocarCorto', 'toqueCorto', 'flip', 'banana'], pelota({ profundidad: 'larga' }), medio, 'una pelota larga no se toca corto ni se juega con flip o banana');
  no(['top', 'topSeguro', 'topDePotencia', 'salidaConEfecto', 'atacarFuerte', 'ataque', 'contraataque', 'bloqueo', 'bloqueoActivo', 'bloqueoRecepcion', 'cortePesado', 'corte', 'corteAgresivo', 'globo'], pelota({ profundidad: 'corta' }), medio, 'una pelota corta no se topea, no se ataca de fondo, no se bloquea y no se corta desde atrás');
  no(['bloqueo', 'bloqueoActivo', 'bloqueoRecepcion', 'contraataque'], pelota({ efecto: 'cortado' }), medio, 'una pelota cortada no se bloquea ni se contraataca');
  no(['remate'], pelota(), medio, 'no se remata una pelota que no viene alta');
  no(['toqueCorto', 'bloqueoActivo', 'remate'], pelota({ altura: 'alta' }), lejos, 'desde lejos no hay toque corto, bloqueo activo ni remate');
  no(['globo', 'topDePotencia'], pelota(), cerca, 'pegado a la mesa no hay globo ni top de potencia desde lejos');
  const corta = pelota({ profundidad: 'corta', altura: 'rasante', efecto: 'cortado' });
  verificar(['tercera', 'peloteo'].every((f) => ['flip', 'banana', 'empujarLargo'].every((g) => sePuede(f, g, corta, medio) && !sePuede(f, g, pelota(), medio))), 'flip, banana y empujar largo están en la tercera y en el peloteo, solo con pelota corta');
  let menos = Infinity;
  for (const f of FASES) for (const profundidad of ['corta', 'media', 'larga']) for (const altura of ['rasante', 'media', 'alta']) for (const efecto of ['ninguno', 'cortado', 'lateral', 'topeado']) for (let d = 0; d <= 1; d += 0.05) menos = Math.min(menos, Object.keys(golpesPosibles(f, { profundidad, altura, efecto }, { distancia: d })).length);
  verificar(menos >= 3, `con cualquier pelota y desde cualquier lado hay al menos tres golpes para elegir (${menos})`);
}

/** Los golpes de unos puntos que no se podían hacer. `golpes`: con `fase`, `golpe`, `posicion` y la `pelota` que dejó cada uno. */
const imposibles = (puntos) => puntos.flatMap((p) => p.golpes.filter((g, i) => i > 0 && !sePuede(g.fase, g.golpe, p.golpes[i - 1].pelota, g.posicion)).map((g) => `${g.fase}:${g.golpe}`));

console.log(`\n2. En los partidos (${PARTIDOS} de singles y ${PARTIDOS / 3} de dobles)`);
{
  const azar = crearAzar(semilla);
  const jugador = (estilo) => crearJugador({ azar, edad: 22, nivelBase: 45 + azar.entero(0, 30), techoMedio: 95, estilo, sexo: 'm' });
  const estilos = ['allround', 'atacante', 'defensor'];
  const puntos = [];
  for (let i = 0; i < PARTIDOS; i++) puntos.push(...jugarPartido({ jugadorA: jugador(estilos[i % 3]), jugadorB: jugador(estilos[(i >> 1) % 3]), azar, motorDePunto: 'detallado', registrarPuntos: true }).puntos);
  for (let i = 0; i < PARTIDOS / 3; i++) puntos.push(...jugarPartidoDobles({ parejaA: [jugador('atacante'), jugador('defensor')], parejaB: [jugador('allround'), jugador(estilos[i % 3])], azar, motorDePunto: 'detallado', registrarPuntos: true }).puntos);
  const malos = imposibles(puntos);
  const cortos = puntos.flatMap((p) => p.golpes.filter((g) => ['tercera', 'peloteo'].includes(g.fase) && ['flip', 'banana', 'empujarLargo'].includes(g.golpe)));
  verificar(puntos.length > 1000 && !malos.length, `ningún golpe imposible en ${puntos.length} puntos${malos.length ? ` (${malos.slice(0, 5).join(', ')})` : ''}`);
  verificar(cortos.length > 100, `y se usan flip, banana y empujar largo después de la recepción (${cortos.length})`);
}

console.log('\n3. Lo que ofrece la API');
{
  const ofrecidos = []; const jugados = [];
  for (const detalle of ['tactico', 'intermedio', 'simple']) {
    const juego = await comun.empezar(comun.enElAbierto({ semilla }), { verificar, ajustes: { intervencion: 'todo', detalle }, inscripcion: { clave: 'abiertoRepublica', categorias: ['tc'], dobles: true } });
    const r = await comun.seguir(juego, (await juego.enviar({ tipo: 'continuar' })).estado, { verificar, jugar: () => true });
    jugados.push(...r.puntos);
    if (detalle !== 'simple') ofrecidos.push(...r.vistos.filter((f) => FASES.includes(f.datos.decision?.tipo)));
  }
  const pelotaDe = (f) => f.datos.decision.situacion.puntoEnCurso.at(-1).pelota;
  const claves = (f) => f.datos.decision.elecciones.golpes.map((g) => g.clave);
  const deLasOpciones = (f) => [...new Set(f.opciones.map((o) => o.clave.split(':')[0]))].filter((c) => c !== 'simular');
  const conPosicion = ofrecidos.filter((f) => f.datos.decision.situacion.posicion);
  verificar(ofrecidos.length > 300 && ofrecidos.every((f) => claves(f).every((g) => sePuede(f.datos.decision.tipo, g, pelotaDe(f))) && claves(f).join() === deLasOpciones(f).join()), `en ${ofrecidos.length} decisiones solo se ofrecen golpes que se pueden hacer`);
  verificar(conPosicion.length > 100 && conPosicion.every((f) => claves(f).join() === Object.keys(golpesPosibles(f.datos.decision.tipo, pelotaDe(f), f.datos.decision.situacion.posicion)).join()), 'y todos los que se pueden, según dónde está');
  verificar(!/enRango|motivo"/.test(JSON.stringify(ofrecidos.map((f) => f.datos.decision.elecciones))), 'nada viene apagado');
  const malos = imposibles(jugados);
  verificar(jugados.length > 300 && !malos.length, `en esos partidos, de singles y de dobles, nadie hizo un golpe imposible (${jugados.length} puntos)`);
}

console.log('\n4. Los consejos y los nombres');
{
  const p = comun.figura({ semilla });
  const rivales = p.mundo.jugadores.filter((j) => j.sexo === 'm').slice(0, 150);
  const consejos = rivales.map((r) => consejoDePartido(p, p.usuario, r));
  verificar(consejos.every((c) => TERCERAS_DETALLADAS[c.tercera] && !/undefined/.test(c.texto)) && [TEXTOS_DE_PARTIDO, TEXTOS_DE_DOBLES].every((T) => Object.keys(TERCERAS_DETALLADAS).every((g) => T.tercera[g])), 'el profe tiene un texto para cada tercera bola');
  const ajustes = Object.keys(SAQUES_DETALLADOS).map((golpe) => ({ golpe, ...ajusteDeSet([{ tipo: 'saques', golpe, zona: 'medio', porcentaje: 60 }], p.usuario) }));
  verificar(ajustes.every((a) => sePuede('recepcion', a.recepcion, SAQUES_DETALLADOS[a.golpe].pelota)), 'y contra cada saque aconseja una recepción que se puede hacer');
  const nombres = (golpes) => Object.values(golpes).map((g) => g.nombre).sort().join(', ');
  const de = (...lista) => lista.sort().join(', ');
  verificar(nombres(SAQUES_DETALLADOS) === de('Corto cortado', 'Corto sin efecto', 'Largo rápido', 'Lateral', 'Péndulo corto lateral cortado', 'Péndulo inverso', 'Tomahawk lateral topeado', 'Largo cortado')
    && nombres(RECEPCIONES_DETALLADAS) === de('Tocar corto', 'Flip', 'Banana', 'Empujar largo', 'Corte pesado', 'Bloqueo de recepción', 'Top', 'Contraataque')
    && nombres(TERCERAS_DETALLADAS) === de('Atacar fuerte', 'Salida con efecto', 'Top seguro', 'Colocar', 'Toque corto', 'Flip', 'Banana', 'Empujar largo')
    && nombres(PELOTEO_DETALLADO) === de('Plano fuerte', 'Top', 'Bloqueo', 'Corte', 'Contraataque', 'Bloqueo activo', 'Corte agresivo', 'Globo defensivo', 'Remate', 'Top de potencia desde lejos', 'Toque corto', 'Salida con efecto', 'Flip', 'Banana', 'Empujar largo'), 'los golpes llevan los nombres aprobados');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
