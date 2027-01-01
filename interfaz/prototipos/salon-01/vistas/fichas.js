// Lo que se abre al tocar algo del salón: el recorte del dibujo y su papel, con lo que da, lo que cuesta y lo que se puede hacer. Solo arma el HTML.

import { aMano, datosAMano, deCerca, limpio } from '../../comun/objetos/piezas.js';
import { pesos } from '../../comun/objetos/plata.js';
import { MEDIDAS } from '../medidas.js';
import { escudos } from './salon.js';

const semanas = (n) => `${n} ${n === 1 ? 'semana' : 'semanas'}`;
const mesasEn = (n) => `${n} ${n === 1 ? 'mesa' : 'mesas'}`;

/** Un pedazo del dibujo, agrandado, con los escudos que le toquen. */
function recorte(s, caja) {
  const medidas = MEDIDAS[s.datos.vista]; const [x, y, w, h] = caja; const margen = Math.round(Math.min(w, h) * .08);
  const [x0, y0] = [Math.max(0, x - margen), Math.max(0, y - margen)]; const [an, al] = [Math.min(medidas.ancho, x + w + margen) - x0, Math.min(medidas.alto, y + h + margen) - y0];
  const lienzo = Object.assign(document.createElement('canvas'), { width: an, height: al });
  lienzo.getContext('2d').drawImage(s.datos.lienzo, x0, y0, an, al, 0, 0, an, al);
  const corrido = (e) => ({ ...e, x: e.x - x0, y: e.y - y0 });
  const puestos = Object.fromEntries(Object.entries(medidas.escudos).map(([k, e]) => [k, corrido(e)]));
  return `<div class="objeto recorte" style="--proporcion:${(an / al).toFixed(4)}"><img src="${lienzo.toDataURL('image/webp', .9)}" alt="">${escudos(s.datos.escudo, { ancho: an, alto: al, escudos: puestos }, s.datos.nuevo)}</div>`;
}

/** La caja de un lugar en la imagen; el piso y lo que no tiene, la parte de adelante del salón entero. */
function cajaDe(s, zona) {
  const m = MEDIDAS[s.datos.vista]; const caja = m.zonas[zona] ?? [0, 0, m.ancho, Math.round(m.alto * (s.datos.vista === 'pc' ? 1 : .55))];
  if (zona !== 'centro') return caja;
  const [x, y, w, h] = caja; return [x, y - Math.round(h * .25), w, Math.round(h * 1.9)]; // es una franja: se ve también lo que la rodea
}

const barra = (condicion) => `<div class="condicion ${condicion < 60 ? 'mal' : ''}"><span>Cómo está</span><i><b style="width:${condicion}%"></b></i><em>${condicion} %</em></div>`;
const boton = (accion, texto, { clase = 'tinta', no = null } = {}) => `<button class="${clase} ancho" data-a="${accion}"${no ? ' disabled' : ''}>${texto}</button>${no ? `<p class="por-que-no">${limpio(no)}</p>` : ''}`;
const anotadoYa = (texto, borrar) => `<div class="anotada-ya" role="status"><p><b>Anotado.</b> ${texto}</p><button class="linea" data-a="${borrar}">Borrar</button></div>`;
const seguro = (s, clave, pregunta, si, accion) => (s.confirma === clave ? `<div class="seguro asi-quedaria"><p>${pregunta}</p><div class="dos-caminos"><button class="linea" data-a="confirmar">No</button><button class="tinta" data-a="${accion}">${si}</button></div></div>` : '');

/** Si lo anotado pide más de lo que hay en la caja, se puede pedir que el banco ponga la diferencia. */
function banco({ plata }, costo = 0) {
  if (plata.saldra + costo <= Math.max(0, plata.saldo)) return '';
  return `<div class="del-banco"><p>La caja tiene ${pesos(plata.saldo)} y ${plata.saldra ? 'entre todo lo anotado ' : ''}hacen falta ${pesos(plata.saldra + costo)}.</p>
    <button class="linea" data-a="salon:financiar:${plata.financiar ? 'no' : 'si'}" aria-pressed="${plata.financiar}">${plata.financiar ? '✓ El banco presta lo que falta' : 'Que el banco preste lo que falta'}</button></div>`;
}

const deAcciones = ({ acciones }) => (acciones ? `<p class="nota">Cada cosa del local te lleva una acción: te quedan ${acciones.quedan} esta semana.${acciones.noEntran?.length ? ` No entran: ${acciones.noEntran.map(limpio).join(', ')}.` : ''}</p>` : '');

function lugar(salon, s, cual) {
  const l = salon.lugares.find((x) => x.zona === cual);
  const precio = datosAMano(aMano('Cuesta', pesos(l.costo)), aMano('Por semana', pesos(l.mantenimiento)), aMano('Tarda', l.semanas ? semanas(l.semanas) : 'Nada'), aMano('Pide', mesasEn(l.mesasMinimas)));
  const estado = {
    libre: () => `${precio}${l.obraGrande ? '<p class="nota">Es obra grande: va de a una.</p>' : ''}${l.motivo ? '' : banco(salon, l.costo)}${boton(`salon:mejorar:${l.id}`, 'Hacerla', { no: l.motivo })}`,
    anotada: () => `${precio}${anotadoYa(`Cuando pase la semana ${l.semanas > 1 ? `arranca la obra: ${semanas(l.semanas)}` : 'queda lista'}.`, `salon:nomejorar:${l.id}`)}${banco(salon)}`,
    obra: () => `<p class="en-obra-ya">${l.quedan ? `En obra: faltan ${semanas(l.quedan)}.` : 'En obra.'}</p>${datosAMano(aMano('Por semana, al terminar', pesos(l.mantenimiento)))}`,
    puesta: () => `${barra(l.condicion)}${datosAMano(aMano('Por semana', pesos(l.mantenimiento)))}
      ${l.renovar ? anotadoYa('Se renueva cuando pase la semana.', `salon:norenovar:${l.id}`) : l.condicion < 100 ? `${banco(salon, l.costoDeRenovar)}${boton(`salon:renovar:${l.id}`, `Renovar · ${pesos(l.costoDeRenovar)}`)}` : ''}
      ${l.vender ? anotadoYa('Se vende cuando pase la semana.', `salon:novender:${l.id}`) : `${boton(`salon:preguntar:vender-${l.id}`, `Vender · recuperás ${pesos(l.recupero)}`, { clase: 'linea' })}${seguro(s, `vender-${l.id}`, `¿Vender ${limpio(l.nombre)}? Se va del club y recuperás ${pesos(l.recupero)}.`, 'Venderla', `salon:vender:${l.id}`)}`}`,
  }[l.estado]();
  return deCerca(recorte(s, cajaDe(s, l.zona)), `<h2>${limpio(l.nombre)}</h2><p class="nota">${limpio(l.que)}</p><ul class="lo-que-da">${l.da.map((t) => `<li>${limpio(t)}</li>`).join('')}</ul>${estado}${l.estado === 'obra' ? '' : deAcciones(salon)}`, 'ficha-salon');
}

/** Un contador: cuántas quedaron anotadas, con sacar y sumar. */
const contador = (que, cuantas, menos, mas, { noMas = false, texto }) => `<div class="contador"><p><b>${que}</b><small>${texto}</small></p><button data-a="${menos}" aria-label="Una menos: ${que}"${cuantas ? '' : ' disabled'}>−</button><output>${cuantas}</output><button data-a="${mas}" aria-label="Una más: ${que}"${noMas ? ' disabled' : ''}>+</button></div>`;

function mesas(salon, s) {
  const m = salon.mesas; const a = m.anotadas; const quedaran = m.hay + a.mesas - a.vender;
  const renovar = m.condicion >= 100 ? '' : a.renovar ? anotadoYa('Se renuevan cuando pase la semana.', 'salon:renovarmesas:no') : `${banco(salon, m.costoDeRenovar)}${boton('salon:renovarmesas:si', `Renovar las mesas · ${pesos(m.costoDeRenovar)}`)}`;
  const hayLugar = m.hay + a.mesas < m.maximo;
  return deCerca(recorte(s, MEDIDAS[s.datos.vista].mesas.reduce((c, x, i) => (i && i < Math.max(2, m.hay) ? [Math.min(c[0], x[0]), Math.min(c[1], x[1]), Math.max(c[0] + c[2], x[0] + x[2]) - Math.min(c[0], x[0]), Math.max(c[1] + c[3], x[1] + x[3]) - Math.min(c[1], x[1])] : c))),
    `<h2>Las mesas</h2>${datosAMano(aMano('Mesas', `${m.hay} de ${m.maximo}`), aMano('De torneo', m.deTorneo), aMano('Socios', `${m.socios} de ${m.cupo}`))}${barra(m.condicion)}<p class="nota">${limpio(m.otra)}.</p>
    <h3>Esta semana</h3>
    ${contador('Sumar mesas', a.mesas, 'salon:mesas:menos', 'salon:mesas:mas', { noMas: !hayLugar, texto: `${pesos(m.costo)} cada una` })}
    ${contador('Pasar a torneo', a.torneo, 'salon:torneo:menos', 'salon:torneo:mas', { noMas: a.torneo >= m.comunes + a.mesas, texto: `${pesos(m.costoDeTorneo)} cada una` })}
    ${contador('Vender', a.vender, 'salon:vender-mesas:menos', 'salon:vender-mesas:mas', { noMas: a.vender >= m.sePuedenVender, texto: `recuperás ${pesos(m.recupero)}` })}
    ${a.vender && m.seIrian ? `<p class="por-que-no">Quedan ${mesasEn(quedaran)} y se van ${m.seIrian} ${m.seIrian === 1 ? 'socio' : 'socios'}.</p>` : ''}
    ${a.mesas || a.torneo ? banco(salon) : ''}${renovar}${deAcciones(salon)}`, 'ficha-salon');
}

const requisito = (r) => `<li class="${r.cumple ? 'cumple' : 'falta'}"><p><b>${limpio(r.texto)}</b></p></li>`;
const chico = (c, boton_, extra) => `<li><p><b>${limpio(c.nombre)} ${limpio(c.apellido)}</b><small>${[`${c.edad} años`, c.nivel === null ? null : `nivel ${c.nivel}`, c.potencial ? `potencial ${c.potencial.desde}–${c.potencial.hasta}` : null, extra].filter(Boolean).map(limpio).join(' · ')}</small></p>${boton_}</li>`;
const deEntrenador = (e, marcado, accion, texto) => `<li><p><b>${limpio(e.nombre)}</b><small>Nivel ${e.nivel} · hasta ${e.hastaCuanto.toLocaleString('es-AR')} % más lejos<br>Con él, el centro sale ${limpio(e.costoTotalPorSemana.texto)} por semana</small></p>${marcado ? '<em>El de hoy</em>' : `<button class="linea" data-a="${accion}">${texto}</button>`}</li>`;

function centroAbierto(c, s) {
  const { centro } = c; const { fijos, clinica } = centro;
  const de = (x) => (x.puedeEntrar === false || x.puedeAnotarse === false ? x.motivo : null);
  return `${centro.sinPagar ? `<p class="por-que-no">No se está pudiendo pagar: cierra en ${semanas(centro.cierraEnSemanas)}.</p>` : ''}
    <h3>El entrenador</h3><p class="nota">Hoy está ${limpio(centro.entrenador.nombre)}.</p><ul class="lista-centro">${c.entrenadores.map((e) => deEntrenador(e, e.esElDeHoy, `salon:preguntar:cambiar-${e.tipo}`, 'Traerlo')).join('')}</ul>
    ${c.entrenadores.map((e) => seguro(s, `cambiar-${e.tipo}`, `¿Cambiar de entrenador? La indemnización del de hoy es ${limpio(centro.entrenador.indemnizacion.texto)}.`, 'Traerlo', `salon:entrenador:${e.tipo}`)).join('')}
    <h3>Los fijos · ${fijos.lista.length} de ${fijos.lugares}</h3><ul class="lista-centro">${fijos.lista.map((x) => chico(x, `<button class="linea" data-a="salon:fijo:${x.id}:no">Sacar</button>`, x.lesionado ? 'lesionado' : null)).join('') || '<li><p>Todavía no hay nadie.</p></li>'}</ul>
    ${fijos.libres && fijos.candidatos.length ? `<h3>Pueden entrar</h3><ul class="lista-centro">${fijos.candidatos.map((x) => chico(x, `<button class="tinta" data-a="salon:fijo:${x.id}:si"${x.puedeEntrar ? '' : ' disabled'}>Sumar</button>`, de(x))).join('')}</ul>` : ''}
    <h3>La clínica abierta · ${clinica.lista.length} de ${clinica.lugares}</h3><p class="nota">Vienen ${clinica.porSemana} por semana, rotando.</p><ul class="lista-centro">${clinica.lista.map((x) => chico(x, `<button class="linea" data-a="salon:clinica:${x.id}:no">Sacar</button>`, x.vieneEstaSemana ? 'viene esta semana' : x.clubNombre)).join('')}</ul>
    ${clinica.libres && clinica.interesados.length ? `<h3>Quieren venir</h3><ul class="lista-centro">${clinica.interesados.map((x) => chico(x, `<button class="tinta" data-a="salon:clinica:${x.id}:si"${x.puedeAnotarse ? '' : ' disabled'}>Anotar</button>`, de(x) ?? `a ${x.km} km`)).join('')}</ul>` : ''}
    <button class="linea ancho" data-a="salon:preguntar:cerrar-centro">Cerrar el centro</button>${seguro(s, 'cerrar-centro', `¿Cerrar el centro de alto rendimiento? Recuperás ${limpio(centro.recuperoAlCerrar.texto)}.`, 'Cerrarlo', 'salon:cerrar-centro')}`;
}

function centro(salon, s) {
  const c = salon.centro;
  const cuerpo = {
    puesta: () => centroAbierto(c, s),
    obra: () => `<p class="en-obra-ya">En obra: faltan ${semanas(c.enObra.quedan)}. Abre con ${limpio(c.enObra.entrenador.nombre)}.</p><button class="linea ancho" data-a="salon:preguntar:cerrar-centro">Cancelar la obra</button>${seguro(s, 'cerrar-centro', '¿Cancelar la obra del centro? Recuperás lo mismo que si lo cerraras abierto.', 'Cancelarla', 'salon:cerrar-centro')}`,
    libre: () => `<ul class="lo-que-da">${c.queDa.map((t) => `<li>${limpio(t)}</li>`).join('')}</ul>
      <h3>Qué pide</h3><ul class="requisitos">${c.abrir.requisitos.map(requisito).join('')}</ul>
      ${datosAMano(aMano('Abrirlo', c.abrir.costo.texto), aMano('Pone la caja', c.abrir.poneLaCaja.texto), aMano('Ponés vos', c.abrir.ponesVos.texto), aMano('La obra', semanas(c.semanasDeObra)))}
      <h3>Con qué entrenador</h3><ul class="lista-centro">${c.entrenadores.map((e) => deEntrenador(e, false, `salon:preguntar:abrir-${e.tipo}`, 'Elegir')).join('')}</ul>
      ${c.abrir.puede ? '' : `<p class="por-que-no">${limpio(c.abrir.motivo)}</p>`}
      ${c.abrir.puede ? c.entrenadores.map((e) => seguro(s, `abrir-${e.tipo}`, `¿Abrir el centro con un entrenador ${limpio(e.nombre.toLowerCase())}? Se paga ahora: ${limpio(c.abrir.costo.texto)}.`, 'Abrirlo', `salon:abrir-centro:${e.tipo}`)).join('') : ''}`,
  }[c.estado]();
  return deCerca(recorte(s, cajaDe(s, 'centro')), `<h2>Alto rendimiento</h2>${cuerpo}`, 'ficha-salon ficha-centro');
}

const EN_LA_LISTA = {
  puesta: (l) => (l.vender ? 'Se vende' : l.renovar ? 'Se renueva' : l.gastada ? 'Hay que renovar' : 'Puesta'),
  obra: (l) => (l.quedan ? `Faltan ${semanas(l.quedan)}` : 'En obra'),
  anotada: () => 'Anotada',
  libre: (l) => pesos(l.costo),
};
const fila = (abre, nombre, texto, clase = '') => `<li><button data-a="abrir:${abre}" class="${clase}"><b>${limpio(nombre)}</b><span>${limpio(texto)}</span></button></li>`;

function todo(salon, s) {
  const { mesas: m, plata } = salon;
  const delCentro = { puesta: 'Abierto', obra: salon.centro.enObra ? `Faltan ${semanas(salon.centro.enObra.quedan)}` : 'En obra', libre: salon.centro.abrir?.puede ? salon.centro.abrir.costo.texto : 'Todavía no' }[salon.centro.estado];
  return deCerca(recorte(s, [0, 0, MEDIDAS[s.datos.vista].ancho, MEDIDAS[s.datos.vista].alto]), `<h2>Todo el local</h2>
    ${datosAMano(aMano('La caja', pesos(plata.saldo)), aMano('Se paga por semana', pesos(salon.mantenimiento)), aMano('Mejoras', `${salon.puestasEnTotal} de ${salon.tope} que aguanta${salon.mejorasEnObra ? `, y ${salon.mejorasEnObra} en obra` : ''}`), plata.saldra ? aMano('Anotado esta semana', pesos(plata.saldra)) : '')}
    ${plata.saldra ? banco(salon) : ''}
    <ul class="todo-el-local">${fila('mesas', 'Mesas', `${m.hay} de ${m.maximo}`)}${salon.lugares.map((l) => fila(`lugar:${l.zona}`, l.nombre, EN_LA_LISTA[l.estado](l), l.estado === 'puesta' ? 'ya' : l.motivo ? 'no' : '')).join('')}${fila('centro', 'Centro de alto rendimiento', delCentro, salon.centro.estado === 'puesta' ? 'ya' : '')}</ul>
    ${salon.avisoDeObra ? `<p class="nota">${limpio(salon.avisoDeObra)}</p>` : ''}${deAcciones(salon)}`, 'ficha-salon');
}

const deLaSalida = (salon, html) => (salon.seVende ? html.replace('<h2>', `<p class="por-que-no">Anotaste ${salon.seVende === 'vender' ? 'vender' : 'cerrar'} el club: lo que decidas acá no se hace.</p><h2>`) : html);
/** Cada vista recibe los datos de la pantalla enteros: el salón, el dibujo y el escudo. */
export const FICHAS = Object.fromEntries(Object.entries({ lugar, mesas, centro, todo }).map(([clave, ficha]) => [clave, { vista: (salon, s, cual) => deLaSalida(salon, ficha(salon, s, cual)) }]));
