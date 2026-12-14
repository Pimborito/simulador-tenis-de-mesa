// El arranque de la app (v0.46): arma el motor en segundo plano, dibuja el marco (barra, ticker, menú) y la pantalla de la
// dirección actual (#/inicio, #/plantel, #/ficha/<id>, #/torneos, #/presencia), y atiende los toques: ir a otra pantalla, pedirle algo al motor,
// abrir el menú o desplegar una lista.

import { crearMotor } from '../motor/cliente.js';
import { barraSuperior, ticker, menuDeSecciones, esc } from '../kit/kit.js';
import { dibujarInicio } from '../pantallas/entrenador/inicio.js';
import { dibujarPlantel } from '../pantallas/entrenador/plantel.js';
import { dibujarFicha } from '../pantallas/entrenador/ficha.js';
import { dibujarTorneos } from '../pantallas/entrenador/torneos.js';
import { dibujarPresencia } from '../pantallas/entrenador/presencia.js';

const PANTALLAS = { inicio: dibujarInicio, plantel: dibujarPlantel, ficha: dibujarFicha, torneos: dibujarTorneos, presencia: dibujarPresencia };
// De dónde vuelve cada pantalla.
const VOLVER = { plantel: 'inicio', ficha: 'plantel', torneos: 'inicio', presencia: 'torneos' };
// El menú del entrenador: lo que todavía no tiene pantalla queda en gris (ver el registro del proyecto: Mapa del entrenador).
const SECCIONES = [
  { clave: 'inicio', nombre: 'Inicio', destino: 'inicio' }, { clave: 'alumnos', nombre: 'Alumnos', destino: 'plantel' },
  { clave: 'torneos', nombre: 'Torneos', destino: 'torneos' }, { clave: 'club', nombre: 'Club' }, { clave: 'carrera', nombre: 'Carrera' },
  { clave: 'plata', nombre: 'Plata' }, { clave: 'yo', nombre: 'Yo' }, { clave: 'vida', nombre: 'Vida' }, { clave: 'mundo', nombre: 'Mundo' },
];

const motor = crearMotor();
const raiz = document.getElementById('app');
let ultimoMarco = null;

const direccion = () => {
  const [pantalla = 'inicio', id] = location.hash.replace(/^#\/?/, '').split('/');
  return { pantalla: PANTALLAS[pantalla] ? pantalla : 'inicio', id };
};

function dibujar({ marco, pantalla, datos }) {
  ultimoMarco = marco;
  const cuerpo = datos ? PANTALLAS[pantalla](datos) : '<p class="par">Ese alumno ya no está en tu plantel.</p>';
  raiz.innerHTML = `<div class="fondo"></div>${barraSuperior(marco, { volver: VOLVER[pantalla] ?? null })}`
    + `<main class="pantalla">${cuerpo}</main>${ticker(marco.ticker)}${menuDeSecciones(SECCIONES, marco.avisos)}`;
  window.scrollTo(0, 0);
}

const mostrarError = (error) => { raiz.innerHTML = `<div class="fondo"></div><div class="error">No se pudo: ${esc(error.message)}</div>`; };

async function irALaDireccion() {
  const { pantalla, id } = direccion();
  try { dibujar(await motor.pedir({ tipo: 'vista', pantalla, id })); } catch (e) { mostrarError(e); }
}

async function pedir(mensaje) {
  try {
    const respuesta = await motor.pedir(mensaje);
    const y = window.scrollY;
    dibujar(respuesta);
    if (['decidir', 'plan', 'presencia'].includes(mensaje.tipo)) window.scrollTo(0, y); // alternar una decisión no mueve la página
    if (respuesta.pantalla !== direccion().pantalla) history.replaceState(null, '', `#/${respuesta.pantalla}`);
  } catch (e) { mostrarError(e); }
}

document.addEventListener('click', (evento) => {
  const toque = evento.target.closest('[data-ir], [data-mensaje], [data-menu], [data-alternar]');
  if (!toque) return;
  if (toque.dataset.ir) { document.getElementById('menu-capa')?.classList.remove('abierta'); location.hash = `#/${toque.dataset.ir}`; return; }
  if (toque.dataset.mensaje) { pedir(JSON.parse(toque.dataset.mensaje)); return; }
  if (toque.dataset.menu) { document.getElementById('menu-capa').classList.toggle('abierta', toque.dataset.menu === 'abrir'); return; }
  if (toque.dataset.alternar) {
    const lista = document.getElementById(toque.dataset.alternar);
    const abierta = lista.classList.toggle('abierto');
    toque.textContent = abierta ? toque.dataset.abierto ?? 'Ver menos' : toque.dataset.rotulo ?? toque.textContent;
  }
});
window.addEventListener('hashchange', irALaDireccion);

const parametros = new URLSearchParams(location.search); // ?semilla=N y ?avanzar=N (semanas de más) sirven para probar
motor.pedir({ tipo: 'iniciar', semilla: Number(parametros.get('semilla')) || 5, avanzar: Number(parametros.get('avanzar')) || 0 }).then(irALaDireccion).catch(mostrarError);
