// La pestaña «Uno mío»: qué falta para tener un club, fundarlo en tres pasos y comprar una academia. Solo arma el HTML con lo elegido (`s.mio`).

import { elegirIdentidad, escudoElegido } from '../../comun/identidad/elegir.js';
import { datosAMano, aMano, dosBotones, limpio } from '../../comun/objetos/piezas.js';
import { plata as pesos } from '../../lata-01/datos.js'; // con el signo pegado al número
import { cuentaDelClubPropio } from '../datos-del-propio.js';
import { requisitos } from './requisitos.js';

const volver = (a, texto) => `<button class="atras" data-a="mio:${a}">‹ ${texto}</button>`;
const opciones = (titulo, lista, clase = '') => `<p class="que-elijo">${titulo}</p><div class="para-elegir ${clase}">${lista.map(({ accion, puesto, texto, abajo }) => `<button data-a="mio:${accion}" aria-pressed="${puesto}">${texto}${abajo ? `<small>${abajo}</small>` : ''}</button>`).join('')}</div>`;

/** La plata: la que hace falta, de dónde sale y el botón que confirma. */
function pagar(p, s, { costo, alVendedor = 0, boton, pregunta, si }) {
  const { banco, extra } = s.mio;
  const cuenta = (eleccion) => cuentaDelClubPropio({ costo, saldo: p.saldo, maximoDePrestamo: p.maximoDePrestamo, alVendedor }, { banco, extra, ...eleccion });
  const c = cuenta();
  const caja = opciones('Además, dejar plata en la caja para arrancar', [0, 0.25, 0.5].map((e) => ({ accion: `extra:${e}`, puesto: e === extra, texto: e ? pesos(cuenta({ extra: e }).deMas) : 'Nada' })), 'en-tres');
  const prestamo = p.maximoDePrestamo > 0
    ? opciones('Préstamo del banco', [['nada', 'Sin préstamo'], ['mitad', 'La mitad'], ['todo', 'Todo']].map(([b, texto]) => ({ accion: `banco:${b}`, puesto: b === banco, texto, abajo: b === 'nada' ? '' : pesos(cuenta({ banco: b }).prestamo) })), 'en-tres')
    : '<p class="nota">El banco no te presta.</p>';
  const resumen = datosAMano(aMano('Ponés vos', pesos(c.aporte)), c.prestamo ? aMano('Pone el banco', pesos(c.prestamo)) : '', alVendedor ? aMano('Le quedás debiendo al dueño', pesos(alVendedor)) : '', c.faltan ? '' : aMano('Te quedan', pesos(c.queda)));
  const final = c.faltan ? `<p class="por-que-no">No te alcanza: te faltan ${pesos(c.faltan)}.</p>`
    : s.confirma === si ? `<div class="seguro"><p><b>${pregunta}</b> Dejás ${limpio(p.deja)}. No tiene vuelta.</p>${dosBotones('Todavía no', 'Sí, dale', `mio:${si}`)}</div>`
      : `<button class="tinta ancho" data-a="confirmar:${si}">${boton}</button>`;
  return `${caja}${prestamo}${c.prestamo ? '<p class="nota">El préstamo lo paga la caja del club, en 104 semanas.</p>' : ''}${resumen}${final}`;
}

function inicio(p) {
  const enVenta = p.enVenta.length;
  return `<h2>Tu propio club</h2><p class="nota">Dejás ${limpio(p.deja)} y pasás a dirigir el tuyo. Tenés ${pesos(p.saldo)}.</p>
    <button class="camino" data-a="mio:fundar"><b>Fundar uno</b><small>Desde ${pesos(p.desde)}, con ${p.mesas.minimo} mesas</small></button>
    <button class="camino" data-a="mio:comprar" ${enVenta ? '' : 'disabled'}><b>Comprar una academia</b><small>${enVenta ? `${enVenta} en venta, desde ${pesos(p.enVenta[0].precio)}` : 'No hay ninguna en venta'}</small></button>`;
}

const paso = (n, titulo) => `${volver(n === 1 ? 'inicio' : `paso:${n - 1}`, 'Volver')}<h2>${titulo}</h2><p class="nota">Fundar un club · paso ${n} de 3</p>`;

function lugar(p, s) {
  const { nombre, zona, mesas } = s.mio;
  const cantidades = Array.from({ length: p.mesas.maximo - p.mesas.minimo + 1 }, (_, i) => p.mesas.minimo + i);
  return `${paso(1, 'Nombre y lugar')}
    <label class="campo">Cómo se llama<input name="nombre" maxlength="30" autocomplete="off" autocapitalize="words" enterkeyhint="done" value="${limpio(nombre)}"></label>
    <label class="campo">Dónde<select name="zona">${p.zonas.map((z) => `<option value="${z.clave}" ${z.clave === zona ? 'selected' : ''}>${limpio(z.nombre)}</option>`).join('')}</select></label>
    ${opciones('Mesas', cantidades.map((m) => ({ accion: `mesas:${m}`, puesto: m === mesas, texto: m })), 'en-fila')}
    ${p.alumnos ? `<p class="nota">Te siguen hasta ${p.alumnos} de tus alumnos.</p>` : ''}
    <button class="tinta ancho" data-a="mio:paso:2">Siguiente</button>`;
}

function identidad(s) {
  const { elegida, nombre, prenda } = s.mio;
  const asiQueda = `<div class="asi-queda"><img src="${prenda}" alt="La camiseta">${escudoElegido(elegida, nombre)}<button class="linea" data-a="identidad:azar">Otra al azar</button></div>`;
  return `${paso(2, 'Escudo y camiseta')}${elegirIdentidad(elegida, nombre, asiQueda)}<button class="tinta ancho" data-a="mio:paso:3">Siguiente</button>`;
}

function plataDeFundar(p, s) {
  const { nombre, zona, mesas } = s.mio;
  const donde = p.zonas.find((z) => z.clave === zona); const costo = donde.costos[mesas];
  return `${paso(3, 'La plata')}${datosAMano(aMano('Club', nombre), aMano('Dónde', donde.nombre), aMano('Mesas', mesas), aMano('Cuesta abrirlo', pesos(costo)))}
    ${pagar(p, s, { costo, boton: 'Fundar el club', pregunta: `¿Fundás ${limpio(nombre)}?`, si: 'crear' })}`;
}

const enVenta = (c) => `<li><button class="un-club" data-a="mio:academia:${c.id}">${c.escudo}<span><b>${limpio(c.nombre)}</b><small>${limpio(c.zona)} · ${c.mesas} mesas · ${c.socios} socios</small></span><em>${pesos(c.precio)}</em></button></li>`;
const lista = (p) => `${volver('inicio', 'Volver')}<h2>Academias en venta</h2><p class="nota">Tenés ${pesos(p.saldo)}. Tocá una para verla.</p><ul class="clubes-que-piden">${p.enVenta.map(enVenta).join('')}</ul>`;

function academia(p, s) {
  const c = p.enVenta.find((x) => x.id === s.mio.academia);
  const enCuotas = c.enCuotas.maximo > 0 ? `${opciones('Cómo le pagás al dueño', [{ accion: 'cuotas:no', puesto: !s.mio.cuotas, texto: 'Todo ahora' }, { accion: 'cuotas:si', puesto: s.mio.cuotas, texto: 'Una parte en cuotas', abajo: pesos(c.enCuotas.maximo) }], 'en-dos')}
    ${s.mio.cuotas ? `<p class="nota">Son ${c.enCuotas.cuotas} cuotas semanales, la primera de ${pesos(c.enCuotas.primera)}. Las paga la caja del club; si se atrasa mucho, el dueño se lo vuelve a quedar.</p>` : ''}` : '<p class="nota">El dueño solo vende al contado.</p>';
  return `${volver('comprar', 'Las que están en venta')}<header>${c.escudo}<h2>${limpio(c.nombre)}</h2></header>
    ${datosAMano(aMano('Zona', c.zona), aMano('Nivel', c.nivel), aMano('Socios', c.socios), aMano('Profes', c.profes), aMano('Mesas', c.mesas), aMano('Estado de las mesas', `${c.estadoDeMesas} %`), aMano('Deja por semana', pesos(c.deja)), aMano('Precio', pesos(c.precio)))}
    <p class="nota">Pasás a dirigirla, con sus socios y sus profes.</p>${enCuotas}
    ${pagar(p, s, { costo: c.precio, alVendedor: s.mio.cuotas ? c.enCuotas.maximo : 0, boton: 'Comprarla', pregunta: `¿Comprás ${limpio(c.nombre)}?`, si: 'comprarla' })}`;
}

const PASOS = { 1: lugar, 2: (p, s) => identidad(s), 3: plataDeFundar };
const MODOS = { inicio, fundar: (p, s) => PASOS[s.mio.paso](p, s), comprar: lista, academia };

export const propio = (p, s) => (p.puede ? MODOS[s.mio.modo](p, s) : `<h2>Para tener tu club</h2>${requisitos({ pide: p.requisitos })}`);
