// La pasantía afuera: cuatro semanas para aprender uno o dos atributos. Se elige acá y vale para la semana que está por jugarse.

import { plural } from '../datos.js';
import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';

const enLista = (cosas) => new Intl.ListFormat('es').format(cosas);
const loQueAprende = (temas) => limpio(enLista(temas.map((t) => t.nombre)));

const tema = (a, elegidos) => `<button data-a="tema:${a.clave}" aria-pressed="${elegidos.includes(a.clave)}"><b>${limpio(a.nombre)}</b><small>Hoy: ${a.valor}</small></button>`;

function elegir({ sePuede, motivo, atributos, maximoDeTemas }, elegidos) {
  return `<h3>¿Qué vas a aprender?</h3><p class="nota">Elegí hasta ${maximoDeTemas}. Con uno solo aprendés más de ese.</p>
    <div class="carreras temas" role="group" aria-label="Qué vas a aprender">${atributos.map((a) => tema(a, elegidos)).join('')}</div>
    ${motivo ? `<p class="nota">${limpio(motivo)}.</p>` : ''}
    <div class="botones irse"><button class="tinta" data-a="irse" ${sePuede && elegidos.length ? '' : 'disabled'}>${elegidos.length || !sePuede ? 'Irme de pasantía' : 'Elegí qué aprender'}</button></div>`;
}

function estado(p, elegidos) {
  if (p.enCurso) return `<div class="asi-quedaria"><h3>Estás de pasantía</h3><p>Te ${p.enCurso.semanasQueQuedan === 1 ? 'queda' : 'quedan'} ${plural(p.enCurso.semanasQueQuedan, 'semana', 'semanas')}. Estás aprendiendo ${loQueAprende(p.enCurso.temas)}.</p></div>`;
  if (p.decidido) return `<div class="asi-quedaria"><h3>Te vas esta semana</h3><p>Vas a aprender ${loQueAprende(p.decidido)}.</p><div class="botones"><button class="linea" data-a="quedarse">Mejor no voy</button></div></div>`;
  return elegir(p, elegidos);
}

export const pasantia = (p, elegidos) => `<h2>Pasantía afuera</h2>${datosAMano(aMano('Dura', plural(p.semanas, 'semana', 'semanas')), aMano('Cuesta', p.costo.texto))}
  <p class="nota">Mientras no estás, tus alumnos entrenan con un suplente.</p>${estado(p, elegidos)}`;
