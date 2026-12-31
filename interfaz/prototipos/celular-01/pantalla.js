// El celular, el del jugador y el del entrenador: redes, marcas, cursos y, el del jugador, la Selección. Qué lee de la API y qué hace cada botón; lo que
// se ve lo arman las vistas.

import { figuritaDe } from '../album-01/imagenes.js';
import { clubDeHoy } from '../comun/europa/equipos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { BOTON_DEL_MENU, HOJAS_DEL_BOTON } from '../comun/menu/boton.js';
import { botonDeVolver, HOJA_DE_VOLVER } from '../comun/volver/volver.js';
import { celularALaVista, PUBLICACIONES } from './datos.js';
import { celularDelEntrenadorALaVista, publicacionesDeAlumnos } from './datos-del-entrenador.js';
import { horaDeAhora, telefono } from './vistas/telefono.js';

const aca = (ruta) => new URL(ruta, import.meta.url);
const TORNEOS_QUE_SE_MIRAN = 60; const SEGUNDOS_DEL_AVISO = 4.5;

const retratoDeCara = async (persona, inicio, mas = {}) => {
  const { aspecto, sexo, mano, edad } = persona; return retratoDe({ aspecto, sexo, mano, edad, ropa: await ropaDe(clubDeHoy(inicio)), ...mas }, { encuadre: 'cara' });
};
const susTorneos = async (enviar) => (await enviar('ver', { pantalla: 'torneosJugados', porPagina: TORNEOS_QUE_SE_MIRAN })).datos;
const titulosDe = (legado) => legado.vidaActual.listaDeTitulos.reduce((n, t) => n + t.veces, 0);
/** Los que ganaron sus alumnos con él de entrenador. */
const titulosDeSusAlumnos = (legado) => Object.values(legado.vidaActual.entrenador.titulosDeAlumnos).reduce((a, b) => a + b, 0);

async function leerDelJugador({ enviar, ver }) {
  const [inicio, redes, cursos, seleccion, historia, legado, jugados] = await Promise.all([...['inicioJugador', 'redes', 'cursos', 'seleccion', 'historia', 'legado'].map(ver), susTorneos(enviar)]);
  const retrato = await retratoDeCara(inicio.persona, inicio);
  return celularALaVista({ inicio, redes, cursos, seleccion, historia, jugados, retrato, titulos: titulosDe(legado) });
}

/** Lo que jugaron sus alumnos, del año más nuevo para atrás, hasta juntar las publicaciones que entran en el perfil. */
async function torneosDeSusAlumnos({ enviar, ver }) {
  const { historial } = await ver('torneosDeAlumnos'); const juntados = [];
  const anios = [...new Set(historial.flatMap((a) => a.anios))].sort((a, b) => b - a);
  for (const anio of anios) {
    const delAnio = await Promise.all(historial.filter((a) => a.anios.includes(anio)).map(async ({ id, nombre }) => {
      const { datos: { detalle } } = await enviar('ver', { pantalla: 'torneosDeAlumnos', alumnoId: id, anio });
      return detalle.torneos.map((torneo) => ({ alumno: nombre, torneo }));
    }));
    juntados.push(...delAnio.flat());
    if (publicacionesDeAlumnos(juntados).length >= PUBLICACIONES) break;
  }
  return juntados;
}

async function leerDelEntrenador(servicio) {
  const { enviar, ver } = servicio;
  const [inicio, redes, cursos, atributos, historia, legado, jugados, deAlumnos, { estado }] = await Promise.all([...['inicio', 'redes', 'cursos', 'atributosDelEntrenador', 'historia', 'legado'].map(ver), susTorneos(enviar), torneosDeSusAlumnos(servicio), enviar('estado')]);
  const retrato = await retratoDeCara(estado.persona, inicio, { entrenador: true });
  return celularDelEntrenadorALaVista({ estado, inicio, redes, cursos, atributos, historia, jugados, deAlumnos, retrato, titulos: titulosDeSusAlumnos(legado) });
}

/** Lo que cambia con la etapa: qué lee, a qué casa vuelve y dónde se publica. */
const ETAPAS = {
  jugador: { leer: leerDelJugador, casa: 'habitacion', lugar: 'Habitación', semana: 'cuaderno' },
  entrenador: { leer: leerDelEntrenador, casa: 'oficina', lugar: 'Oficina', semana: 'planilla' },
};

async function leer(etapa, servicio) {
  const d = await ETAPAS[etapa].leer(servicio);
  await bajarFotos([d.retrato, ...d.redes.publicaciones.filter((p) => p.dibujo).map((p) => figuritaDe(p.dibujo))]); return d;
}

/** `app`: la que se abre al llegar, cuando un aviso manda a verla. */
const preparar = (etapa) => async ({ vidas, datos: { vida, app } }) => {
  await vidas.abrir(Number(vida)); const datos = await leer(etapa, vidas.servicio);
  return { vida: Number(vida), app: datos.apps.includes(app) && !(app === 'redes' && datos.sinRedes) ? app : null, datos };
};

const montar = (etapa) => ({ vida, app, datos }, { vidas, ir, volver, senal }) => {
  const $ = (que) => document.querySelector(que); const mesa = $('#mesa'); const aviso = $('#aviso'); const { enviar } = vidas.servicio;
  const { casa, semana } = ETAPAS[etapa]; const s = { app, marca: null, confirma: null, tema: null }; let d = datos; let ocupado = false; let reloj;

  function decir(texto, error = false) { clearTimeout(reloj); aviso.textContent = texto; aviso.classList.toggle('error', error); if (texto) reloj = setTimeout(() => decir(''), SEGUNDOS_DEL_AVISO * 1000); }
  function dibujar({ arriba = false } = {}) { const altura = arriba ? 0 : $('.contenido')?.scrollTop ?? 0; mesa.innerHTML = telefono(d, s); $('.contenido').scrollTop = altura; }
  function irA(cambios) { decir(''); Object.assign(s, { marca: null, confirma: null }, cambios); dibujar({ arriba: true }); }
  /** Algo que cambia la partida: se vuelve a leer y se dice. */
  async function hacer(tipo, contenido, texto) { await enviar(tipo, contenido); vidas.cambio(); d = await leer(etapa, vidas.servicio); s.confirma = null; dibujar(); decir(texto); }
  /** Un paso para atrás; `false` si ya está en el inicio. */
  function atras() { if (!s.app) return false; irA(s.marca ? {} : { app: null }); return true; }

  const ACCIONES = {
    abrir: (cual) => (cual === 'redes' && d.sinRedes ? decir(d.sinRedes.motivo) : irA({ app: cual })), marca: (id) => irA({ marca: id }), atras, confirmar(que) { s.confirma = que || null; dibujar(); },
    contratar: () => hacer('communityManager', { contratar: true }, 'Listo: desde esta semana publica por vos.'),
    despedir: () => hacer('communityManager', { contratar: false }, 'Ya no te lleva las redes.'),
    async romper(id) { s.marca = null; await hacer('romperContrato', { id }, 'Rompiste el contrato y pagaste la multa.'); },
    curso: (si) => hacer('decidir', { decision: { curso: si === 'si' } }, si === 'si' ? 'Anotado para este fin de semana.' : 'Te borraste del curso.'),
    async capacitacion(clave) {
      s.tema = clave === 'no' ? null : d.cursos.capacitacion.temas.find((t) => t.clave === clave).nombre;
      await hacer('decidir', { decision: { capacitacion: clave === 'no' ? false : clave } }, clave === 'no' ? 'Te borraste de la capacitación.' : 'Anotado para este fin de semana.');
    },
    async noVoy(cual) { const [clave, si] = cual.split(':'); const noVa = si === 'si'; const [mensaje, contenido] = clave === 'concentracion' ? ['noIrALaConcentracion', { noVa }] : ['noIrConLaSeleccion', { clave, noVa }]; await hacer(mensaje, contenido, noVa ? 'Avisaste que no vas.' : 'Avisaste que vas.'); },
    publicar: () => ir(semana, { vida }, { reemplaza: true }),
    salir: () => volver(casa, { vida }),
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
};

const armar = (etapa) => ({
  etapa,
  hojas: [HOJA_DE_VOLVER, ...HOJAS_DEL_BOTON, ...['../comun/objetos/base', ...['telefono', 'inicio', 'redes', 'marcas', 'cursos', 'seleccion'].map((h) => `estilos/${h}`)].map((h) => aca(`${h}.css`))].map((href) => ({ href })),
  cuerpo: `${BOTON_DEL_MENU}<div id="cuarto" class="de-${etapa}" aria-hidden="true"></div><div id="mesa"></div><p id="aviso" role="status"></p><footer>${botonDeVolver(ETAPAS[etapa].lugar)}</footer>`,
  despues: [ETAPAS[etapa].casa, ETAPAS[etapa].semana], fotos: () => [], adelantar: async () => {}, preparar: preparar(etapa), montar: montar(etapa),
});
export const pantalla = armar('jugador');
export const pantallaDelEntrenador = armar('entrenador');
