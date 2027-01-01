// Qué hace cada botón de la escuelita. La usa la pantalla de la pizarra, que le presta sus manijas (ver `comun/objetos/pantalla.js`).

import { limpio } from '../comun/objetos/piezas.js';
import { losDias } from './datos.js';
import { enElVolante } from './vistas/fichas.js';

/** Lo elegido dentro de sus fichas, que vuelve a cero cada vez que se abre o se guarda una. */
export const alCerrarUnaFicha = () => ({ volante: null, nombreNuevo: null, confirma: null });

/** Lo que se va completando se ve en el volante sin volver a dibujar: si no, se cerraría el teclado. */
export function alEscribirEnLaEscuelita(s, campo, deCerca) {
  const { campo: cual } = campo.dataset; if (!cual) return;
  const datos = s.datos.escuelita;
  if (!datos.abierta) {
    s.volante = { ...enElVolante(datos, s.volante), [cual]: campo.value };
    const zona = datos.abrir.zonas.find((z) => z.clave === s.volante.zona);
    deCerca.querySelector('[data-v=barrio]').innerHTML = limpio(zona.nombre);
    const nota = deCerca.querySelector('[data-v=lugar]'); if (cual === 'zona' && nota) nota.textContent = [zona.esLaDeTuClub ? 'la de tu club' : zona.km === null ? '' : `a ${zona.km} km de tu club`, zona.leQuedaCerca === false ? 'de ahí no podrías llevar a nadie a tu club' : ''].filter(Boolean).join(': ');
  } else s.nombreNuevo = campo.value;
  if (cual === 'nombre') deCerca.querySelector('[data-v=nombre]').textContent = campo.value;
}

export function accionesDeLaEscuelita({ estado: s, dibujar, mandar }) {
  /** Después de estas no hay más que mirar en la ficha: se vuelve al patio. Si el motor dice que no, queda como estaba. */
  async function yVolver(tipo, contenido, texto) {
    const era = s.objeto; s.objeto = null;
    try { await mandar(tipo, contenido, texto); } catch (error) { s.objeto = era; throw error; }
  }
  return {
    dias(cuantos) { s.volante = { ...enElVolante(s.datos.escuelita, s.volante), dias: Number(cuantos) }; dibujar(); },
    abrirEscuelita() { const { nombre, zona, dias } = enElVolante(s.datos.escuelita, s.volante); return yVolver('abrirEscuelita', { nombre, zona, dias }, 'Listo: abriste tu escuelita.'); },
    cambiarDias: (cuantos) => mandar('cambiarEscuelita', { dias: Number(cuantos) }, `Ahora son ${losDias(Number(cuantos))}.`),
    cambiarNombre: () => mandar('cambiarEscuelita', { nombre: s.nombreNuevo ?? s.datos.escuelita.escuelita.nombre }, 'Quedó con ese nombre.'),
    confirmar() { s.confirma = s.confirma ? null : 'cerrar'; dibujar(); },
    cerrarEscuelita: () => yVolver('cerrarEscuelita', {}, 'Cerraste la escuelita.'),
    sumarTalento: () => yVolver('sumarTalento', {}, `${s.datos.escuelita.talento.nombre} ya es tu alumno.`),
  };
}
