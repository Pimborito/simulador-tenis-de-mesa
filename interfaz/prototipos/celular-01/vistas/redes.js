// El perfil en las redes: cuánta gente lo sigue, quién le lleva la cuenta y lo que publicó.

import { escudoDe } from '../../comun/escudo.js';
import { limpio } from '../../comun/objetos/piezas.js';
import { figuritaDe } from '../../album-01/imagenes.js';
import { enCorto } from '../datos.js';
import { corazon } from './iconos.js';

const dato = (valor, que) => `<div><dt>${que}</dt><dd>${valor}</dd></div>`;
const medidor = (que, valor, parte, nota) => `<div class="medidor"><p>${que}<b>${valor}</b></p><span><i style="width:${Math.round(parte * 100)}%"></i></span><small>${nota}</small></div>`;
const ALCANCE_MAXIMO = 6; const FAMA_MAXIMA = 100;

const SEMANAS_PARA_LA_CURVA = 4; const ANCHO = 300; const ALTO = 70;
/** Cómo vienen los seguidores: la curva de lo anotado y cuánto cambiaron. */
function seguidores({ evolucion: { semanas, enLaSemana, enElAnio } }) {
  if (!enLaSemana) return '';
  const valores = semanas.map((s) => s.seguidores); const [min, max] = [Math.min(...valores), Math.max(...valores)]; const punto = (v, i) => `${((i / (valores.length - 1)) * ANCHO).toFixed(1)} ${(ALTO - 5 - ((v - min) / (max - min || 1)) * (ALTO - 10)).toFixed(1)}`; const linea = valores.map(punto).join('L');
  const cuanto = ({ valor }) => `<b class="${valor > 0 ? 'sube' : valor < 0 ? 'baja' : ''}">${valor > 0 ? '+' : valor < 0 ? '-' : ''}${enCorto(Math.abs(valor))}</b>`;
  return `<section class="tarjeta-del-celular seguidores"><p>${cuanto(enLaSemana)}esta semana</p><p>${cuanto(enElAnio)}${enElAnio.semanas < 52 ? `en ${enElAnio.semanas} ${enElAnio.semanas === 1 ? 'semana' : 'semanas'}` : 'en el último año'}</p>
    ${valores.length >= SEMANAS_PARA_LA_CURVA ? `<svg viewBox="0 0 ${ANCHO} ${ALTO}" preserveAspectRatio="none" role="img" aria-label="Tus seguidores en las últimas ${valores.length} semanas"><path class="relleno" d="M0 ${ALTO}L${linea}L${ANCHO} ${ALTO}Z"/><path class="linea" d="M${linea}"/></svg>` : ''}</section>`;
}

function quienPublica({ contratacion: c }, { confirma }, textos) {
  const cuanto = `Publica por vos ${c.publicacionesPorSemana} vez por semana, ${textos.community}. ${c.sueldoSemanal.texto} por semana.`;
  const boton = c.tiene ? (confirma === 'despedir' ? '' : '<button class="suave" data-a="confirmar:despedir">Despedir</button>') : c.puedeContratar ? '<button class="fuerte" data-a="contratar">Contratar</button>' : '';
  const pie = confirma === 'despedir' ? '<p><b>¿Seguro? Si no publicás vos, tu alcance va a bajar.</b></p><div class="dos"><button class="suave" data-a="confirmar">No</button><button class="fuerte" data-a="despedir">Sí, despedir</button></div>' : c.tiene || c.puedeContratar ? '' : `<p class="por-que-no">${limpio(c.motivo)}.</p>`;
  return `<section class="tarjeta-del-celular manager"><div><h2>Community manager${c.tiene ? '<i>Activo</i>' : ''}</h2><p>${cuanto}</p></div>${boton}${pie}</section>`;
}

const publicacion = (p, d) => `<article class="publicacion"><header><img src="${d.retrato}" alt=""><p><b>${limpio(d.redes.usuario)}</b>${p.anio === null ? 'Hoy' : p.semana ? `Semana ${p.semana} de ${p.anio}` : p.anio}</p></header>
  <div class="foto-publicada ${p.club ? 'de-club' : `de-${p.medalla}`}">${p.club ? escudoDe(p.club.id, p.club.nombre, p.club.identidad) : `<img src="${figuritaDe(p.dibujo)}" alt="">`}<div>${p.puesto ? `<b>${limpio(p.puesto)}</b>` : ''}<span>${limpio(p.titulo)}</span>${p.donde ? `<small>${limpio(p.donde)}</small>` : ''}</div></div><p class="me-gusta">${corazon}${enCorto(p.meGusta)} me gusta</p><p>${limpio(p.texto)}</p></article>`;

export function redes(d, estado) {
  const r = d.redes;
  return `<section class="perfil"><span class="foto-de-perfil"><img src="${d.retrato}" alt=""></span><div><h2>${limpio(d.nombre)}</h2><p>${limpio(r.usuario)}</p><p>${limpio(d.club?.nombre ?? 'Sin club')}</p></div>
      <dl>${dato(enCorto(r.seguidores), r.seguidores === 1 ? 'seguidor' : 'seguidores')}${dato(enCorto(r.titulos), d.textos.titulos[r.titulos === 1 ? 0 : 1])}${dato(r.contratosVigentes.length, r.contratosVigentes.length === 1 ? 'marca' : 'marcas')}</dl>
      <button class="fuerte" data-a="publicar">Publicar esta semana</button></section>
    ${seguidores(r)}<section class="tarjeta-del-celular medidores">${medidor('Alcance', `×${r.alcance.toLocaleString('es-AR')}`, (r.alcance - 1) / (ALCANCE_MAXIMO - 1), 'Sube si publicás y baja si dejás.')}${medidor('Fama', Math.round(r.fama), r.fama / FAMA_MAXIMA, d.textos.fama)}</section>
    ${quienPublica(r, estado, d.textos)}<h2 class="titulo-de-lista">Publicaciones</h2>${r.publicaciones.map((p) => publicacion(p, d)).join('')}`;
}
