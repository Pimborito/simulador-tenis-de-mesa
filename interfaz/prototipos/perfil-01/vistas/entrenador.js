// Las pestañas del perfil del entrenador y, al lado, él: su carnet o de cuerpo entero.

import { conPestanas, deCuerpoEntero } from '../../comun/objetos/ficha.js';
import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';
import { carnetDe, miBarba } from './carnet.js';
import { estudioYTrabajo } from './estudio.js';
import { grupo } from './juego.js';
import { nivelGeneral } from './nivel.js';
import { pasantia } from './pasantia.js';

/** Con un nombre así de largo (tres renglones), el puesto no entra arriba de la medalla: queda en la ficha, justo abajo. */
const NOMBRE_DE_TRES_RENGLONES = 24;
const carnet = (c) => carnetDe({ ...c, renglones: [`${c.edad} años`, ...(c.nombre.length > NOMBRE_DE_TRES_RENGLONES ? [] : [c.puesto])], pie: ['Alumnos', c.alumnos] });

function quienSoy(c) {
  return `<h2>Dónde estoy</h2>${datosAMano(aMano('Club', c.club), aMano('Puesto', c.puesto), aMano('Alumnos', c.alumnos), aMano('Prestigio', c.prestigio), aMano('Sueldo por semana', c.sueldo))}
    <h2>Lo que estudié</h2>${datosAMano(aMano('Curso de entrenador', c.cursos.terminado), aMano('Estoy haciendo', c.cursos.enCurso), ...c.titulos.map((t) => aMano('Soy', t)))}${miBarba(c)}`;
}

/** Lo que se ve al tocar un atributo. */
const loSuyo = (abierto) => (a) => (a.clave === abierto ? `<li class="detalle"><p><b>Pesa en:</b> ${limpio(a.pesaEn)}</p><p><b>Se sube:</b> ${limpio(a.seSube)}</p></li>` : '');

function misAtributos({ grupos }, abierto) {
  const aprendio = grupos.some((g) => g.atributos.some((a) => a.cambio));
  return `<p class="nota">Tocá uno para ver en qué pesa y cómo se sube.</p>${grupos.map((g) => grupo('', limpio(g.nombre), g, loSuyo(abierto))).join('')}
    <p class="referencias">${aprendio ? '<span><i class="subio">+1</i> lo que aprendiste haciendo</span>' : ''}<span class="lo-mejor">lo mejor</span><span class="a-trabajar">a trabajar</span></p>`;
}

export const PESTANAS = conPestanas({
  quien: { nombre: 'Quién soy', alLado: (d) => carnet(d), ficha: (d) => quienSoy(d) },
  atributos: { nombre: 'Atributos', alLado: (d, { datos: { figura } }) => deCuerpoEntero(figura, nivelGeneral(d.nivel)), ficha: (d, s) => `<h2>Mis atributos</h2>${misAtributos(d, s.abierto)}` },
  pasantia: { nombre: 'Pasantía', alLado: (d, { datos: { figura } }) => deCuerpoEntero(figura), ficha: (d, s) => pasantia(d, s.temas) },
  estudio: { nombre: 'Estudio y trabajo', alLado: (d, { datos: { figura } }) => deCuerpoEntero(figura), ficha: (d, s) => `<h2>Estudio y trabajo</h2>${estudioYTrabajo(d, s.vidaElegida)}` },
});
