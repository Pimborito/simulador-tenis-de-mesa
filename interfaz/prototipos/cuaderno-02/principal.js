// Cuaderno 02, borrador quieto: armar la semana en PC con el cuaderno abierto. Se elige una franja y se mira la lista y cada actividad; todavía no guarda ni avanza.
// `?vista=catalogo` y `?vista=actividad:<tipo>` abren la página derecha en ese paso; `?casilla=0..20`, con esa franja elegida.
import { esperarLaminas } from '../cuaderno-01/dibujos.js';
import { actividad, catalogo, ponerAlDia } from '../cuaderno-01/editor.js';
import { casillasDistintas, enElCatalogo, franjaDe } from '../cuaderno-01/semana.js';
import { enviar, iniciar, ver } from '../cuaderno-01/servicio.js';
import { escudoDe, NOMBRE_DEL_CLUB } from '../comun/escudo.js';
import { resumen, semana } from './paginas.js';

const $ = (que) => document.querySelector(que); const mesa = $('#mesa'); const pedido = new URLSearchParams(location.search);
const imagen = (nombre) => `<img src="../giro-01/imagenes/${nombre}.webp" alt="">`;
const s = { vista: 'resumen', elegida: Number(pedido.get('casilla') ?? 1), editando: null }; let datos;

async function traer() {
  await enviar('caso', { clave: 'propia' });
  const [inicio, plan, propuesta, { estado }] = await Promise.all([ver('inicioJugador'), ver('plantilla'), ver('planDelProfe'), enviar('estado')]); const { clubId } = estado.persona;
  const cambia = propuesta.disponible ? casillasDistintas(propuesta.dias, plan.dias).length : 0;
  datos = { inicio, plan, dias: plan.dias, escudo: escudoDe(clubId, inicio.club), clubNombre: NOMBRE_DEL_CLUB[clubId] ?? inicio.club, nota: { texto: `${propuesta.profe.nombre.split(' ')[0]} te arma la semana según cómo te ve. Hoy cambiaría ${cambia} franjas.`, boton: 'Ver el plan' } };
}

function armar() {
  mesa.innerHTML = `<div class="libro">${['izquierda', 'derecha'].map((lado) => `<div class="lado ${lado}">${imagen('hojas')}</div>`).join('')}<button class="senalador" data-a="saltar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z"/></svg><span>Hasta que pase algo</span></button>
    <section class="pagina izquierda" aria-label="Mi semana"></section><section class="pagina derecha" aria-live="polite"></section>${['izquierda', 'derecha'].map((lado) => `<div class="lado ${lado}">${imagen('anillos')}</div>`).join('')}</div>`;
}
function dibujar() {
  const d = { ...datos, ...s }; $('.pagina.izquierda').innerHTML = semana(d);
  const derecha = $('.pagina.derecha'); derecha.dataset.vista = s.vista; derecha.innerHTML = { resumen: () => resumen(d), catalogo: () => catalogo(d), actividad: () => actividad(d, s.editando) }[s.vista]();
  if (s.vista === 'actividad') ponerAlDia(derecha, d, s.editando);
}
const deEstaFranja = () => { const f = franjaDe(datos.dias, s.elegida); return f.actividad.tipo === 'libre' ? null : datos.plan.catalogo.indexOf(enElCatalogo(datos.plan.catalogo, f.actividad)); };
const ACCIONES = {
  casilla: (c) => { s.elegida = Number(c); s.vista = 'resumen'; }, cuaderno: () => { s.vista = 'resumen'; }, catalogo: () => { s.vista = 'catalogo'; },
  editar: () => { s.editando = deEstaFranja(); s.vista = s.editando === null ? 'catalogo' : 'actividad'; }, elegir: (i) => { s.editando = Number(i); s.vista = 'actividad'; },
};
addEventListener('click', ({ target }) => {
  const b = target.closest('[data-a]'); if (!b) return; const [que, dato] = b.dataset.a.split(':');
  if (ACCIONES[que]) { ACCIONES[que](dato); dibujar(); } else { const a = $('#aviso'); a.textContent = 'Es un borrador: esto todavía no hace nada.'; clearTimeout(a.reloj); a.reloj = setTimeout(() => { a.textContent = ''; }, 2500); }
});
mesa.addEventListener('change', () => { if (s.vista === 'actividad') ponerAlDia($('.pagina.derecha'), { ...datos, ...s }, s.editando); });

try {
  await Promise.all([iniciar(), esperarLaminas()]); await traer(); armar();
  const [vista, tipo] = (pedido.get('vista') ?? 'resumen').split(':'); s.vista = vista; if (vista === 'actividad') s.editando = tipo ? datos.plan.catalogo.findIndex((x) => (x.hobby ?? x.tipo) === tipo) : deEstaFranja();
  dibujar();
} catch (error) { mesa.innerHTML = `<p class="cargando">${error.message}</p>`; }
