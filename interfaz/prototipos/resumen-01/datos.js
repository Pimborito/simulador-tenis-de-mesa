// De lo que contesta la API a lo que muestra el resumen. Funciones puras: no tocan la pantalla.

import { clubesDe } from '../album-01/datos.js';

export function resumenALaVista({ persona, fecha, freno, legado: { vidaActual: vida }, historia, retrato }) {
  const [rival] = historia.rivales;
  const anios = historia.anios.filter((a) => a.partidos || a.titulos.length); // el año que recién empezaba al dejar no cuenta
  return {
    fecha, retrato, nombre: vida.nombre, club: historia.club,
    desde: vida.desde.anio, hasta: anios.at(-1)?.anio ?? vida.desde.anio, edad: anios.at(-1)?.edad ?? persona.edad, // con la que dejó, aunque se mire después
    mejores: vida.mejores, partidos: vida.partidos, titulos: vida.listaDeTitulos, medallas: vida.medallas,
    anios, clubes: clubesDe(anios, historia.club).reverse(), clasico: rival ? { ...rival, perdidos: rival.partidos - rival.ganados } : null,
    // primero elige qué tipo de entrenador ser; después, si aceptó a un club que lo llamó, ya tiene dónde ir
    seguir: freno?.tipo === 'tipoDeEntrenador' ? 'Seguir' : persona.rol === 'sinClub' ? 'Ver las propuestas' : 'Ir a la oficina',
  };
}
