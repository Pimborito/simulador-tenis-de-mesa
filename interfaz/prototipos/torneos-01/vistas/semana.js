// "Esta semana": los afiches de los torneos sobre el escritorio y, al tocar uno, su ficha de inscripción.

import { fechaEscrita } from '../../comun/europa/equipos.js';
import { cartelDe } from '../carteles.js';
import { enPesos, lugarDeAfuera, maximoDeCategorias, viajeDe } from '../datos.js';
import { deAfueraDeCerca } from './afuera.js';
import { irALoQueViene, loQueViene } from './viene.js';
import { aMano, afiche, datosAMano, deCerca, limpio, sello, vacio } from './piezas.js';

/** Lesionado, solo va si lo elige. */
const vaConElEquipo = ({ lesion }) => !lesion || lesion.juega;

/** Lo que dice el pie del afiche: cuánto cuesta. Con el equipo y con la Selección no se paga. */
const pieDe = (t) => (t.seleccion ? '' : t.afuera ? viajeDe(t.afuera) : t.equipo ? (t.equipo.pedido && vaConElEquipo(t.equipo) ? 'Pediste el dobles' : t.fecha?.rival && t.fecha.deLocal !== null ? (t.fecha.deLocal ? 'De local' : 'De visitante') : '') : t.costo.texto);

/** El viaje se paga solo si entra, y ahí no juega ni paga lo demás: va aparte, abajo del recibo. */
const sinCortar = (plata) => limpio(plata).replaceAll(' ', '\u00a0');
const siEntra = (viaje, saldo) => `<p class="si-entras">Si entrás al de ${limpio(lugarDeAfuera(viaje.afuera))}, jugás solo ese: ${viaje.costo.valor ? `pagás ${sinCortar(viaje.costo.texto)} de viaje y te quedan ${sinCortar(enPesos(saldo - viaje.costo.valor))}` : viaje.afuera.pagaLaBeca ? 'el viaje lo paga la beca' : 'no pagás nada'}.</p>`;

/** Lo que vas a gastar, como un recibo. */
function recibo(torneos, saldo) {
  const anotados = torneos.filter((t) => t.inscripto && !t.seleccion && !t.afuera); const viaje = torneos.find((t) => t.inscripto && t.afuera);
  const total = (que, cuanto) => `<div class="total"><dt>${que}</dt><dd>${enPesos(cuanto)}</dd></div>`;
  if (!anotados.length && viaje) return `<aside class="recibo"><dl>${total('Tenés', saldo)}</dl>${siEntra(viaje, saldo)}</aside>`;
  if (!anotados.length) return `<aside class="recibo"><p>Todavía no te anotaste a nada.</p><dl>${total('Tenés', saldo)}</dl></aside>`;
  return `<aside class="recibo"><dl>${anotados.map((t) => `<div><dt>${limpio(`${t.nombre.replace('Torneo TMT en', 'TMT')}${t.sede ? `, ${t.sede.texto}` : ''}`)}</dt><dd>${limpio(t.costo.texto)}</dd></div>`).join('')}${total('Te quedan', saldo - anotados.reduce((n, t) => n + t.costo.valor, 0))}</dl>${viaje ? siEntra(viaje, saldo) : ''}</aside>`;
}

const cruz = (nombre, marcado, texto, valor = '') => `<label class="cruz"><input type="checkbox" name="${nombre}" ${valor ? `value="${limpio(valor)}"` : ''} ${marcado ? 'checked' : ''}><u aria-hidden="true"></u><span>${texto}</span></label>`;

function categorias(t, borrador) {
  const maximo = maximoDeCategorias(t);
  if (!maximo) return '';
  const ayuda = t.tipo === 'tmt' ? 'Si no marcás, jugás en la tuya. Podés sumar una de más arriba.' : maximo === 1 ? 'Marcá una.' : `Podés jugar hasta ${maximo}.`;
  return `<fieldset><legend>${t.tipo === 'tmt' ? 'División' : 'Categorías'}</legend><p>${ayuda}</p><div class="cruces">${t.categorias.map((c) => cruz('categoria', borrador.categorias.includes(c.clave), limpio(c.texto), c.clave)).join('')}</div></fieldset>`;
}

function dobles({ dobles: d }, borrador) {
  if (!d) return '';
  if (!d.disponible) return `<fieldset><legend>Dobles</legend><p>${limpio(d.motivo)}.</p></fieldset>`;
  const con = d.pareja ? `Con ${limpio(d.pareja.nombre)}` : 'La pareja te la arma el torneo';
  return `<fieldset><legend>Dobles</legend>${cruz('dobles', borrador.dobles, `Jugar también el dobles<small>${limpio(d.categoria.texto)}. ${con}.</small>`)}</fieldset>`;
}

/** El pedido al capitán, si la serie tiene dobles. */
const doblesDelEquipo = (equipo) => (equipo.series.length && vaConElEquipo(equipo) ? `<fieldset><legend>Dobles del equipo</legend><p>${equipo.pedido ? 'Ya se lo pediste. El capitán decide el día de la serie.' : 'Le podés pedir al capitán que te ponga en el dobles. Decide él, el día de la serie.'}</p></fieldset>
    <div class="talon"><button class="${equipo.pedido ? 'borde' : 'oro'}" data-a="pedirDobles:${equipo.pedido ? 'no' : 'si'}">${equipo.pedido ? 'Ya no quiero jugarlo' : 'Pedir el dobles'}</button></div>` : '');
/** Cómo va a la fecha: lo convoca el capitán o, lesionado, elige si juega igual. */
function comoVa({ lesion, series }) {
  if (!lesion) return `<p>${series.length ? 'A los singles te' : 'Te'} convoca el capitán: no hay que anotarse ni pagar.</p>`;
  const boton = lesion.puedeJugar ? `<button class="borde" data-a="jugarLesionado:${lesion.juega ? 'no' : 'si'}">${lesion.juega ? 'Mejor no juego' : 'Jugar igual'}</button>` : '';
  return `<div class="nota-de-papel"><h3>${lesion.juega ? 'Vas a jugar igual' : 'Tu equipo juega sin vos'}</h3><p>${limpio(lesion.texto.replace(/\.?$/, '.'))}</p>${boton}</div>`;
}
/** Cómo va su equipo de Europa, con la tabla a un toque. */
const enLaTabla = ({ tabla }) => { const suyo = tabla?.equipos.find((e) => e.esElSuyo); return suyo ? `<div class="talon"><p><small>En la liga</small><b>${suyo.puesto}° de ${tabla.equipos.length}</b></p><button class="borde" data-a="miLiga">Ver la tabla</button></div>` : ''; };
/** La serie de esta semana con su equipo de Europa. */
const fichaDeEuropa = ({ europa, fecha, equipo }) => `<h2>${limpio(europa.equipo)}</h2>${datosAMano(aMano('Liga', europa.division), aMano('Fecha', fecha.fase), aMano('Contra', fecha.rival ?? 'A confirmar'), fecha.deLocal === null ? '' : aMano('Dónde', fecha.deLocal ? 'De local' : 'De visitante'))}
    ${comoVa(equipo)}${doblesDelEquipo(equipo)}${enLaTabla(europa)}`;

/** Anotado a uno de afuera, lo de acá lo juega solo si no entra. */
function siViaja(torneos) { const viaje = torneos.find((t) => t.afuera && t.inscripto); return viaje ? `<p class="aviso">Si entrás al de ${limpio(lugarDeAfuera(viaje.afuera))}, esta semana viajás y este no lo jugás.</p>` : ''; }

function fichaDelEquipo({ equipo, juegan }, torneos) {
  return `<h2>Series con tu equipo</h2>${datosAMano(...juegan.map((x) => aMano('Juegan', x)))}
    ${comoVa(equipo)}${siViaja(torneos)}${doblesDelEquipo(equipo)}`;
}

/** De los TMT y de los Regionales se juega uno por fin de semana: anotarse en otro cambia al anterior. */
const lugarDe = (t) => t.sede?.texto ?? t.nombre.replace('Torneo TMT en ', '');
const elQueDeja = (t, torneos) => (t.inscripto || !(t.tipo === 'tmt' || t.sede) ? null : torneos.find((x) => x.tipo === t.tipo && x.inscripto));

/** Los torneos a los que se puede ir faltando a la fecha del equipo. */
const ABIERTOS = new Set(['abiertoRepublica', 'grandPrix', 'challenger', 'regionalAbierto']);
const chocaCon = (t, falta) => falta && ABIERTOS.has(t.tipo) && !t.cerrado;
const enLista = (cosas) => new Intl.ListFormat('es').format(cosas);
const pegada = (texto) => `<span class="nota-pegada">${texto}</span>`;
const nota = (falta) => pegada(falta.falta ? 'Faltás a tu equipo' : 'Este finde juega tu equipo');
const notaDeLesion = ({ lesion }) => pegada(lesion.juega ? 'Jugás igual, con la lesión' : 'Juegan sin vos por la lesión');

/** Elegir entre el torneo y el equipo, viendo antes lo que cuesta. */
function conElEquipo(t, falta, confirma) {
  const que = enLista(falta.competencias);
  if (falta.falta && t.inscripto) return `<div class="nota-de-papel"><h3>Faltás a tu equipo</h3><p>Ya avisaste: vas al torneo y ellos juegan sin vos.</p><button class="borde" data-a="faltar:no">Mejor juego con mi equipo</button></div>`;
  if (!t.inscripto) return `<div class="nota-de-papel"><h3>Este finde juega tu equipo</h3><p>Es la ${limpio(que)}, y tu equipo tiene prioridad. Si te anotás acá, después podés avisar que faltás.</p></div>`;
  if (!confirma) return `<div class="nota-de-papel"><h3>Este finde juega tu equipo</h3><p>${limpio(t.advertencia ?? `Es la ${que}, y tu equipo tiene prioridad.`)}</p><button class="borde" data-a="confirmarFalta:si">Faltar e ir al torneo</button></div>`;
  return `<div class="nota-de-papel"><h3>¿Faltás a tu equipo?</h3><p>Juegan sin vos y baja la relación con tu profe${falta.faltasEnElAnio ? `. Ya faltaste ${falta.faltasEnElAnio === 1 ? 'una vez' : `${falta.faltasEnElAnio} veces`} en el último año: esta le va a molestar más` : ''}.</p><div class="dos"><button class="borde" data-a="confirmarFalta:no">No, juego con ellos</button><button class="borde lleno" data-a="faltar:si">Sí, falto</button></div></div>`;
}

function fichaDeInscripcion(t, { borrador, cambio, jugador, torneos, falta, confirmaFalta }) {
  const deja = elQueDeja(t, torneos);
  const accion = t.inscripto
    ? `${cambio ? '<button class="oro" data-a="anotar">Guardar cambios</button>' : ''}<button class="borde" data-a="borrar">Borrarme</button>`
    : t.cerrado ? '' : '<button class="oro" data-a="anotar">Anotarme</button>';
  return `<h2>Ficha de inscripción</h2>
    ${datosAMano(aMano('Torneo', t.nombre), aMano('Jugador', jugador), aMano('Día', t.dia), aMano('Sede', t.sede?.texto), aMano('División', t.division?.texto))}
    ${t.detalle && !t.sede && t.detalle !== t.dia ? `<p>${limpio(t.detalle)}.</p>` : ''}
    ${t.cerrado ? `<p class="aviso">${limpio(t.motivo)}.</p>` : `${categorias(t, borrador)}${dobles(t, borrador)}`}
    ${t.advertencia && !chocaCon(t, falta) ? `<p class="aviso">${limpio(t.advertencia)}</p>` : ''}
    ${deja ? `<p class="aviso">Se juega uno por fin de semana: si te anotás acá, dejás el de ${limpio(lugarDe(deja))}.</p>` : ''}
    ${t.cerrado ? '' : siViaja(torneos)}
    ${chocaCon(t, falta) ? conElEquipo(t, falta, confirmaFalta) : ''}
    <div class="talon"><p><small>Inscripción</small><b>${limpio(t.costo.texto)}</b></p>${accion}</div>`;
}

/** Viviendo en Europa, la semana en que su equipo no juega: cuándo es la próxima. */
const sinFecha = ({ equipo, proximaFecha: f, tabla }, escudo) => `<div class="vacio con-escudo">${escudo}<h2>Esta semana no jugás</h2><p>${f ? `${limpio(fechaEscrita(f))}.` : `${limpio(equipo)} no tiene fechas a la vista.`}</p><p>Los WTT están en "De afuera".</p>${tabla ? '<button class="borde" data-a="miLiga">Ver la tabla de tu liga</button>' : ''}</div>`;

export function vistaDeLaSemana(d) {
  if (!d.torneos.length && d.europa) return `<div class="lista escritorio">${sinFecha(d.europa, d.escudo)}</div>`;
  if (!d.torneos.length) return `<div class="lista escritorio">${vacio('Esta semana no hay torneos', 'Buen momento para entrenar o descansar. En "De afuera" está lo que se viene de los WTT.')}${loQueViene(d.viene)}</div>`;
  if (!d.enDetalle) {
    const afiches = d.torneos.map((t) => afiche(cartelDe(t), {
      etiqueta: 'button', atributos: t.seleccion ? `data-a="aLaSeleccion" aria-label="${limpio(t.nombre)}, ver en el celular"` : `data-a="elegir:${limpio(t.clave)}" aria-label="${limpio(t.nombre)}${t.inscripto ? ', anotado' : ''}"`,
      clase: t.cerrado ? 'apagado' : '', pie: pieDe(t), encima: `${t.seleccion ? sello(false, t.sello) : t.inscripto ? sello() : ''}${chocaCon(t, d.falta) ? nota(d.falta) : ''}${t.equipo?.lesion ? notaDeLesion(t.equipo) : ''}`,
    }));
    return `<div class="lista escritorio">${irALoQueViene(d.viene)}<div class="afiches" style="--cuantos:${afiches.length > 6 ? 5 : Math.max(4, afiches.length)}">${afiches.join('')}</div>${d.europa && !d.torneos.some((t) => t.costo) ? '' : recibo(d.torneos, d.saldo)}${loQueViene(d.viene)}</div>`;
  }
  const t = d.torneos.find((x) => x.clave === d.elegido) ?? d.torneos[0];
  if (t.afuera) return deAfueraDeCerca('Todos los afiches', t.afuera, d);
  const pieza = afiche(cartelDe(t), { clase: `pieza ${t.cerrado ? 'apagado' : ''}`, pie: pieDe(t), encima: t.inscripto ? sello(d.recien) : '' });
  return deCerca('Todos los afiches', pieza, t.europa ? fichaDeEuropa(t) : t.equipo ? fichaDelEquipo(t, d.torneos) : fichaDeInscripcion(t, d));
}
