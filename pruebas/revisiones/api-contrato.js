// Revisión del contrato de la API (v0.49): que api/LEEME.md cuente todo lo que la API tiene (mensajes, pantallas, estados, tipos de
// freno que piden decidir y acciones) y que el catálogo de arte esté completo y sin repetidos. Si se suma un mensaje o una pantalla y
// no se explica en el LEEME, esta prueba falla.
// Uso: node pruebas/revisiones/api-contrato.js
// Qué tiene que dar: todo "ok" y al final "errores 0".
import { readFileSync } from 'node:fs';
import { crearJuego } from '../../api/juego.js';
import { PANTALLAS } from '../../api/pantallas.js';
import { TIPOS_DE_FRENO, pideDecidir } from '../../api/frenos.js';
import { catalogoDeArte } from '../../api/arte.js';
import { PARTIDO_EN_VIVO } from '../../data/partidoEnVivo.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const leeme = readFileSync(new URL('../../api/LEEME.md', import.meta.url), 'utf8');
const nombrado = (palabra) => leeme.includes(`\`${palabra}\``);
const faltan = (lista) => lista.filter((x) => !nombrado(x));

console.log('1. El LEEME cuenta todo');
const juego = crearJuego();
const mensajes = juego.enviar({ tipo: '?' }).motivo.split('Los que hay: ')[1].split(', ');
verificar(mensajes.length > 20, `${mensajes.length} mensajes`);
verificar(faltan(mensajes).length === 0, `todos los mensajes están en el LEEME${faltan(mensajes).length ? `; faltan: ${faltan(mensajes).join(', ')}` : ''}`);
verificar(faltan(Object.keys(PANTALLAS)).length === 0, `todas las pantallas están en el LEEME${faltan(Object.keys(PANTALLAS)).length ? `; faltan: ${faltan(Object.keys(PANTALLAS)).join(', ')}` : ''}`);
const decisiones = TIPOS_DE_FRENO.filter((t) => pideDecidir(t) || t === 'partidoEnVivo');
verificar(faltan(decisiones).length === 0, `los frenos que piden decidir están en el LEEME${faltan(decisiones).length ? `; faltan: ${faltan(decisiones).join(', ')}` : ''}`);
verificar(faltan(['menu', 'decidiendoSemana', 'frenoPendiente', 'finDeVida']).length === 0, 'los cuatro estados están en el LEEME');
verificar(faltan(PARTIDO_EN_VIVO.modos).length === 0, 'los modos de partidos en vivo están en el LEEME');
juego.enviar({ tipo: 'nuevaPartida', semilla: 7, arranque: 'deAdolescente' });
const accionesDelJugador = juego.enviar({ tipo: 'estado' }).estado.acciones.map((a) => a.id);
verificar(faltan([...accionesDelJugador, 'cambiarEnfoque', 'fundarClub', 'comprarClub', 'renacer']).length === 0, 'las acciones están en el LEEME');
const decisionesEnVivo = ['plan', 'saque', 'recepcion', 'tercera', 'abandono', 'minuto', 'timeOut', 'coucheo'];
verificar(faltan(decisionesEnVivo.filter((d) => !['timeOut', 'coucheo'].includes(d))).length === 0 && leeme.includes('timeOut') && leeme.includes('coucheo'), 'los tipos de decisión en vivo están en el LEEME');

// Las decisiones de cada área con pantalla: cada una está nombrada en el LEEME y dice cómo se ejecuta
const vistaDelClub = juego.enviar({ tipo: 'ver', pantalla: 'club' });
verificar(!vistaDelClub.ok, 'la pantalla club no se pide de jugador');
const e = crearJuego({ partida: null }); e.enviar({ tipo: 'nuevaPartida', semilla: 7, arranque: 'deGrande', edad: 24 }); e.enviar({ tipo: 'accion', id: 'retirarse' });
const decisionesDelClub = e.enviar({ tipo: 'ver', pantalla: 'club' }).datos.decisiones;
verificar(decisionesDelClub.every((d) => ['decidir', 'accion', 'freno', 'faltaConectar'].includes(d.via)), 'cada decisión del club dice su `via`');
verificar(faltan(decisionesDelClub.map((d) => d.clave)).length === 0, `las decisiones del club están en el LEEME${faltan(decisionesDelClub.map((d) => d.clave)).length ? `; faltan: ${faltan(decisionesDelClub.map((d) => d.clave)).join(', ')}` : ''}`);

const decisionesDelLegado = e.enviar({ tipo: 'ver', pantalla: 'legado' }).datos.decisiones;
verificar(decisionesDelLegado.every((d) => ['decidir', 'accion', 'freno', 'faltaConectar'].includes(d.via)) && faltan(decisionesDelLegado.map((d) => d.clave)).length === 0, 'las decisiones del legado dicen su `via` y están en el LEEME');

const decisionesDeScouting = e.enviar({ tipo: 'ver', pantalla: 'scouting' }).datos.decisiones;
verificar(decisionesDeScouting.every((d) => ['decidir', 'accion', 'freno', 'faltaConectar'].includes(d.via)) && faltan(decisionesDeScouting.map((d) => d.clave)).length === 0, 'las decisiones del scouting dicen su `via` y están en el LEEME');

const decisionesDeCursos = e.enviar({ tipo: 'ver', pantalla: 'cursos' }).datos.decisiones;
verificar(decisionesDeCursos.every((d) => ['decidir', 'accion', 'freno', 'faltaConectar'].includes(d.via)) && faltan(decisionesDeCursos.map((d) => d.clave)).length === 0, 'las decisiones de los cursos dicen su `via` y están en el LEEME');

const decisionesDelTecnico = e.enviar({ tipo: 'ver', pantalla: 'tecnico' }).datos.decisiones;
verificar(decisionesDelTecnico.every((d) => ['decidir', 'accion', 'freno', 'faltaConectar'].includes(d.via)) && faltan(decisionesDelTecnico.map((d) => d.clave)).length === 0, 'las decisiones del técnico dicen su `via` y están en el LEEME');

const decisionesDeNegocios = e.enviar({ tipo: 'ver', pantalla: 'negocios' }).datos.decisiones;
verificar(decisionesDeNegocios.every((d) => ['decidir', 'accion', 'freno', 'faltaConectar'].includes(d.via)) && faltan(decisionesDeNegocios.map((d) => d.clave)).length === 0, 'las decisiones de los negocios dicen su `via` y están en el LEEME');

console.log('\n2. El catálogo de arte');
const arte = juego.enviar({ tipo: 'arte' }).arte;
const grupos = Object.entries(arte.grupos);
verificar(grupos.length >= 15 && grupos.every(([, l]) => l.length > 0), `${grupos.length} grupos, ninguno vacío`);
verificar(grupos.every(([, l]) => new Set(l.map((x) => x.id)).size === l.length), 'sin ids repetidos en cada grupo');
verificar(grupos.every(([, l]) => l.every((x) => typeof x.id === 'string' && /^[A-Za-z0-9_-]+$/.test(x.id) && x.nombre)), 'cada id es un nombre de archivo seguro y tiene nombre');
verificar(JSON.stringify(arte) === JSON.stringify(JSON.parse(JSON.stringify(arte))), 'JSON puro');
verificar(JSON.stringify(catalogoDeArte()) === JSON.stringify(arte), 'el mensaje devuelve el catálogo tal cual');

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
