// El celular del jugador: redes, marcas, cursos y la Selección. Qué lee de la API y qué hace cada botón; lo que se ve lo arman las vistas.

import { figuritaDe } from '../album-01/imagenes.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { BOTON_DEL_MENU, HOJAS_DEL_BOTON } from '../comun/menu/boton.js';
import { BOTON_DE_VOLVER, HOJA_DE_VOLVER } from '../comun/volver/volver.js';
import { celularALaVista } from './datos.js';
import { horaDeAhora, NOMBRES, telefono } from './vistas/telefono.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const TORNEOS_QUE_SE_MIRAN = 60; const SEGUNDOS_DEL_AVISO = 4.5;

async function leer({ enviar, ver }) {
  const [inicio, redes, cursos, seleccion, historia, legado, { datos: jugados }] = await Promise.all([ver('inicioJugador'), ver('redes'), ver('cursos'), ver('seleccion'), ver('historia'), ver('legado'), enviar('ver', { pantalla: 'torneosJugados', porPagina: TORNEOS_QUE_SE_MIRAN })]);
  const { aspecto, sexo, mano, edad } = inicio.persona; const retrato = await retratoDe({ aspecto, sexo, mano, edad, ropa: await ropaDe(clubDeHoy(inicio)) }, { encuadre: 'cara' });
  const d = celularALaVista({ inicio, redes, cursos, seleccion, historia, jugados, retrato, titulos: legado.vidaActual.listaDeTitulos.reduce((n, t) => n + t.veces, 0) });
  await bajarFotos([retrato, ...d.redes.publicaciones.filter((p) => p.dibujo).map((p) => figuritaDe(p.dibujo))]); return d;
}

/** `app`: la que se abre al llegar, cuando un aviso manda a verla. */
async function preparar({ vidas, datos: { vida, app } }) {
  await vidas.abrir(Number(vida)); const datos = await leer(vidas.servicio);
  return { vida: Number(vida), app: app in NOMBRES && !(app === 'redes' && datos.sinRedes) ? app : null, datos };
}

function montar({ vida, app, datos }, { vidas, ir, volver, senal }) {
  const $ = (que) => document.querySelector(que); const mesa = $('#mesa'); const aviso = $('#aviso'); const { enviar } = vidas.servicio;
  const s = { app, marca: null, confirma: null }; let d = datos; let ocupado = false; let reloj;

  function decir(texto, error = false) { clearTimeout(reloj); aviso.textContent = texto; aviso.classList.toggle('error', error); if (texto) reloj = setTimeout(() => decir(''), SEGUNDOS_DEL_AVISO * 1000); }
  function dibujar({ arriba = false } = {}) { const altura = arriba ? 0 : $('.contenido')?.scrollTop ?? 0; mesa.innerHTML = telefono(d, s); $('.contenido').scrollTop = altura; }
  function irA(cambios) { decir(''); Object.assign(s, { marca: null, confirma: null }, cambios); dibujar({ arriba: true }); }
  /** Algo que cambia la partida: se vuelve a leer y se dice. */
  async function hacer(tipo, contenido, texto) { await enviar(tipo, contenido); vidas.cambio(); d = await leer(vidas.servicio); s.confirma = null; dibujar(); decir(texto); }
  /** Un paso para atrás; `false` si ya está en el inicio. */
  function atras() { if (!s.app) return false; irA(s.marca ? {} : { app: null }); return true; }

  const ACCIONES = {
    abrir: (cual) => (cual === 'redes' && d.sinRedes ? decir(d.sinRedes.motivo) : irA({ app: cual })), marca: (id) => irA({ marca: id }), atras, confirmar(que) { s.confirma = que || null; dibujar(); },
    contratar: () => hacer('communityManager', { contratar: true }, 'Listo: desde esta semana publica por vos.'),
    despedir: () => hacer('communityManager', { contratar: false }, 'Ya no te lleva las redes.'),
    async romper(id) { s.marca = null; await hacer('romperContrato', { id }, 'Rompiste el contrato y pagaste la multa.'); },
    curso: (si) => hacer('decidir', { decision: { curso: si === 'si' } }, si === 'si' ? 'Anotado para este fin de semana.' : 'Te borraste del curso.'),
    async noVoy(cual) { const [clave, si] = cual.split(':'); const noVa = si === 'si'; const [mensaje, contenido] = clave === 'concentracion' ? ['noIrALaConcentracion', { noVa }] : ['noIrConLaSeleccion', { clave, noVa }]; await hacer(mensaje, contenido, noVa ? 'Avisaste que no vas.' : 'Avisaste que vas.'); },
    publicar: () => ir('cuaderno', { vida }, { reemplaza: true }),
    salir: () => volver('habitacion', { vida }),
  };
  /** Una cosa por vez: mientras la API contesta, los demás toques no hacen nada. */
  addEventListener('click', async ({ target }) => {
    const [que, ...resto] = target.closest('[data-a]')?.dataset.a.split(':') ?? []; if (!ACCIONES[que] || ocupado) return;
    ocupado = true; document.body.classList.add('ocupado');
    try { await ACCIONES[que](resto.join(':')); } catch (error) { decir(error.message, true); } finally { ocupado = false; document.body.classList.remove('ocupado'); }
  }, { signal: senal });
  addEventListener('keydown', ({ key }) => { if (key === 'Escape') atras(); }, { signal: senal });

  const relojes = setInterval(() => { for (const r of mesa.querySelectorAll('[data-hora]')) if (r.textContent !== horaDeAhora()) r.textContent = horaDeAhora(); }, 1000); senal.addEventListener('abort', () => clearInterval(relojes));
  dibujar({ arriba: true }); return { alVolver: atras };
}

export const pantalla = {
  etapa: 'jugador',
  hojas: [HOJA_DE_VOLVER, ...HOJAS_DEL_BOTON, ...['../comun/objetos/base', ...['telefono', 'inicio', 'redes', 'marcas', 'cursos', 'seleccion'].map((h) => `estilos/${h}`)].map((h) => aca(`${h}.css`))].map((href) => ({ href })),
  cuerpo: `${BOTON_DEL_MENU}<div id="cuarto" aria-hidden="true"></div><div id="mesa"></div><p id="aviso" role="status"></p><footer>${BOTON_DE_VOLVER}</footer>`,
  despues: ['habitacion', 'cuaderno'], fotos: () => [], adelantar: async () => {}, preparar, montar,
};
