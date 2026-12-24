// Lo que llevan las hojas en esta prueba: lo justo para ver el giro. El contenido de verdad viene después.
import { figurita, limpio } from '../cuaderno-01/dibujos.js';

export const dias = ({ plan, inicio, escudo }) => `<h2>${limpio(inicio.fecha)}</h2><div class="dias">${plan.dias.map((d) => `<div><b>${d.nombre.slice(0, 3)}</b>${d.franjas.map((f) => `<span>${f.actividad.tipo === 'libre' ? '' : figurita(f.actividad, escudo)}</span>`).join('')}<i class="lugar"></i></div>`).join('')}</div>`;
export const barras = ({ atributos }) => `<h2>Entrenamiento</h2><div class="barras">${atributos.map((a) => `<div><span>${limpio(a.nombre)}</span><i><u style="width:${a.progreso * 100}%"></u></i><b>${a.valor}</b></div>`).join('')}</div>`;
export const mejoras = ({ atributos }) => `<h2>Lo que mejoró</h2><p class="destacado">${limpio(atributos[2].nombre)}<b>${atributos[2].valor - 1}<i></i>${atributos[2].valor}</b></p><div class="renglones"></div>`;
export const cierre = ({ inicio }) => `<h2>Cómo quedé</h2><div class="renglones"></div><h2>La plata</h2><p class="destacado chica">Me queda<b>${limpio(inicio.saldo)}</b></p>`;
