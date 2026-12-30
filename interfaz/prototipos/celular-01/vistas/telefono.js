// El celular: el aparato, la pantalla de inicio con sus apps y el marco de cada una.

import { escudoDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { enCorto, plural, sinPartir } from '../datos.js';
import { cursos } from './cursos.js';
import { APPS, candado, senal, volver } from './iconos.js';
import { marcas } from './marcas.js';
import { redes } from './redes.js';
import { seleccion } from './seleccion.js';

export const NOMBRES = { redes: 'Redes', marcas: 'Marcas', cursos: 'Cursos', seleccion: 'Selección' };
/** La hora de verdad, la del equipo donde se juega: el juego solo sabe de semanas. */
export const horaDeAhora = () => new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
const VISTAS = { redes, marcas, cursos, seleccion };
const escudo = (club) => (club ? escudoDe(club.id, club.nombre, club.identidad) : '');

/** Lo que se dice al tocar una app que todavía no puede usar. */
const app = (clave, cuantos, bloqueada) => `<button class="app ${bloqueada ? 'bloqueada' : ''}" data-a="abrir:${clave}" aria-label="${NOMBRES[clave]}${bloqueada ? `, desde los ${bloqueada.desde} años` : ''}${cuantos ? `, ${plural(cuantos, 'novedad', 'novedades')}` : ''}"><span class="icono de-${clave}">${APPS[clave]}${cuantos ? `<b class="cuantos">${cuantos}</b>` : ''}${bloqueada ? `<i class="candado">${candado}</i>` : ''}</span>${NOMBRES[clave]}</button>`;
const aviso = (clave, titulo, texto) => `<button class="notificacion" data-a="abrir:${clave}"><span class="icono de-${clave}">${APPS[clave]}</span><span><b>${titulo}</b>${limpio(texto)}</span></button>`;

const avisoDeLaSeleccion = ({ portada, concentracion }) => aviso('seleccion', 'Selección', sinPartir(concentracion?.enCorto ?? portada.enCorto ?? `${portada.titulo}.`));
/** Lo del curso en una línea: primero lo de este fin de semana y, si no hay nada, lo que viene antes. */
function lineaDelCurso({ proximo: p, anotado, capacitacion: c }) {
  if (anotado || c?.anotado) return `Este fin de semana tenés ${anotado ? 'curso' : 'capacitación'}.`;
  if (p?.esEstaSemana) return `Hay un módulo del nivel ${p.nivel} este fin de semana.`;
  if (c?.esEstaSemana) return 'Hay una capacitación este fin de semana.';
  const en = (x) => `en ${plural(x.enSemanas, 'semana', 'semanas')}`;
  if (p && !(c?.enSemanas < p.enSemanas)) return `Próximo módulo del nivel ${p.nivel}: ${en(p)}.`;
  return c ? `Próxima capacitación: ${en(c)}.` : 'Ya hiciste todos los niveles.';
}

function inicio(d) {
  const { ofertas, contratos } = d.marcas; const apurada = contratos.find((c) => c.cumplimiento.aviso); const porVencer = [...contratos].sort((a, b) => a.semanasRestantes - b.semanasRestantes)[0];
  return `<div class="fondo">${escudo(d.club)}</div><div class="reloj-del-celular"><b data-hora>${horaDeAhora()}</b><span>${d.semana} · ${d.mes}</span></div>
    <div class="notificaciones">${d.sinRedes ? '' : aviso('redes', d.redes.usuario, d.redes.seguidores ? `${enCorto(d.redes.seguidores)} ${d.redes.seguidores === 1 ? 'seguidor' : 'seguidores'}` : 'Todavía no te sigue nadie. ¡Ya van a llegar!')}
      ${aviso('marcas', ofertas.length ? plural(ofertas.length, 'oferta', 'ofertas') : contratos.length ? plural(contratos.length, 'marca con vos', 'marcas con vos') : 'Marcas', ofertas.length ? 'Te esperan una respuesta.' : apurada ? `Última semana para cumplirle a ${apurada.marca}.` : porVencer ? `La primera que vence: ${porVencer.marca}, en ${plural(porVencer.semanasRestantes, 'semana', 'semanas')}.` : 'Sin mensajes por ahora.')}
      ${aviso('cursos', d.cursos.capacitacion ? 'Cursos' : 'Curso de entrenador', lineaDelCurso(d.cursos))}
      ${d.seleccion ? avisoDeLaSeleccion(d.seleccion) : ''}</div>
    <nav class="apps">${d.apps.map((clave) => app(clave, d.pendientes[clave], clave === 'redes' && d.sinRedes)).join('')}</nav>`;
}

export function telefono(d, estado) {
  const { app: abierta } = estado;
  return `<div class="celular ${abierta ? `en-${abierta}` : 'en-inicio'}"><div class="vidrio"><div class="estado"><span data-hora>${horaDeAhora()}</span>${senal}</div>
    ${abierta ? `<header class="barra-de-app"><button data-a="atras" aria-label="Volver">${volver}</button><h1>${estado.marca ? limpio(d.marcas.contratos.find((c) => c.id === estado.marca).marca) : NOMBRES[abierta]}</h1></header>` : ''}
    <main class="contenido">${abierta ? VISTAS[abierta](d, estado) : inicio(d)}</main></div></div>`;
}
