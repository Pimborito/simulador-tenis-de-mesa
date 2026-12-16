import { utiles } from './utiles.js';

export function crearVista(contexto) {
  const { economia, ocupado } = contexto;
  const { e, boton, opcionesSelect } = utiles(ocupado);
const pesos=n=>new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0}).format(n);
function pantallaEconomia(){
 if(!economia)return '';const d=economia;
 const fila=(r)=>`<li><span>${e(r.texto)}</span><strong>${e(r.monto)}</strong></li>`;
 const bloque=(titulo,periodo)=>{
  const ing=periodo?.ingresos??[],gast=periodo?.gastos??[];
  const suma=a=>a.reduce((n,x)=>n+(Number(x.valor)||0),0);
  return `<section class="eco-periodo"><h3>${titulo}</h3><div class="eco-columnas"><div><h4>Ingresos · ${e(pesos(suma(ing)))}</h4>${ing.length?`<ul class="eco-lista">${ing.map(fila).join('')}</ul>`:'<p class="suave">Sin movimientos registrados.</p>'}</div><div><h4>Gastos · ${e(pesos(suma(gast)))}</h4>${gast.length?`<ul class="eco-lista">${gast.map(fila).join('')}</ul>`:'<p class="suave">Sin movimientos registrados.</p>'}</div></div><p class="eco-balance">Ingresos menos gastos · <strong>${e(pesos(suma(ing)-suma(gast)))}</strong></p></section>`};
 return `<div class="fondo"><section class="dialogo eco"><p class="etiqueta">Mi carrera · Economía</p><h2>Mi plata</h2><div class="eco-datos"><div><small>Saldo disponible</small><strong>${e(d.saldo)}</strong></div><div><small>Deuda total</small><strong>${e(d.deuda)}</strong></div><div><small>Margen de deuda</small><strong>${e(d.margenDeDeuda)}</strong></div></div>${d.enAjuste?'<p class="aviso">Estás en una semana de ajuste.</p>':''}<p class="suave">Los movimientos corresponden a lo registrado por el juego. El saldo también puede reflejar préstamos u otros cambios.</p>${bloque('Última semana jugada',d.semana)}${bloque('Acumulado del año',d.anio)}<section class="eco-periodo"><h3>Familia y préstamos</h3><p>Ayuda familiar disponible · <strong>${e(d.familia?.ayudaDisponible??'—')}</strong></p><p class="suave">El máximo disponible para pedir no es plata que ya tengas.</p><ul class="eco-lista">${(d.puedePedir??[]).map(x=>`<li><span>Máximo a pedir a ${x.origen==='familia'?'la familia':'un banco'}</span><strong>${e(x.texto)}</strong></li>`).join('')}</ul>${d.prestamos?.length?`<h4>Préstamos pendientes</h4><ul class="eco-lista">${d.prestamos.map(x=>`<li><span>${e(x.origen)}</span><strong>${e(x.restante)}</strong></li>`).join('')}</ul>`:'<p class="suave">Sin préstamos registrados.</p>'}</section><div class="barra">${boton('Volver a la semana','cerrarEconomia','principal')}</div></section></div>`
}
return { pantallaEconomia };
}
