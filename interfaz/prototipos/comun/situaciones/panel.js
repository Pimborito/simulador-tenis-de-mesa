// El panel de pruebas: arma una vida aparte de la mesa, le cambia cosas, la adelanta y elige qué le pasa. Las vidas del jugador no se tocan.
import { avisar } from '../pantalla/avisar.js';
import { DE_PRUEBA } from '../vidas/vidas.js';
import { activadas, activar, apagar, escucharLaLlave } from './llave.js';
import { SITUACIONES } from './situaciones.js';
import { adelantando, enPesos, panel, pedirClave } from './vista.js';

const SEMANAS_POR_VEZ = 1; // de a una, así se ve cómo avanza y se corta enseguida
const sinAcentos = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** @param {{ vidas: object, ir: Function, donde: () => { clave: string, vida: number } }} op `donde`: qué pantalla se ve y de qué vida */
export function crearPanelDePruebas({ vidas, ir, donde }) {
  const papel = Object.assign(document.createElement('dialog'), { className: 'de-papel de-pruebas', tabIndex: -1 }); const { enviar, ver } = vidas.servicio;
  let ocupado = false; let solapa = 'cambiar'; let abierto = null; let nota = null;
  let cambio = false; // la vida cambió y la pantalla de atrás todavía muestra lo de antes
  let andando = false; // pasan semanas

  function mostrar(html) { for (const otro of document.querySelectorAll('dialog[open]')) if (otro !== papel) otro.close(); papel.innerHTML = html; if (!papel.isConnected) document.body.append(papel); if (!papel.open) papel.showModal(); }
  function mostrarClave() { papel.classList.remove('con-solapas'); mostrar(pedirClave); papel.querySelector('input').focus(); }
  /** `arriba`: vuelve al principio; si no, queda donde estaba. */
  async function verPanel({ arriba = true } = {}) {
    const enPrueba = donde().vida === DE_PRUEBA; const altura = papel.scrollTop;
    const [guardada, mesa, prueba, { estado, situaciones }] = await Promise.all([vidas.guardada(DE_PRUEBA), vidas.listar(), enPrueba ? ver('vidaDePrueba') : null, Promise.all([enviar('estado'), enviar('situaciones')]).then(([a, b]) => ({ estado: a.estado, situaciones: b.situaciones }))]);
    const hoy = enPrueba ? { ...estado.fecha, texto: estado.fechaEscrita, edad: estado.persona.edad, etapa: estado.etapa } : null;
    papel.classList.toggle('con-solapas', enPrueba); mostrar(panel({ solapa: enPrueba ? solapa : 'empezar', enPrueba, guardada, vidas: mesa.filter(Boolean), situaciones, prueba, hoy, abierto, nota })); nota = null; papel.scrollTop = arriba ? 0 : altura; papel.focus({ preventScroll: true });
  }
  /** El papel queda a la vista hasta que aparece la otra pantalla. */
  async function irA(clave) { cambio = false; await ir(clave, { vida: DE_PRUEBA }, { reemplaza: clave === donde().clave }); papel.close(); }
  /** Si cambió algo, la pantalla de atrás se vuelve a armar antes de sacar el papel. Si la vida cambió de etapa, el juego la lleva a su casa. */
  async function cerrar() {
    if (!cambio) { papel.close(); return; }
    await irA(donde().clave);
  }
  async function hacer(que) { if (ocupado) return; ocupado = true; papel.classList.add('trabajando'); try { await que(); } catch (error) { papel.close(); avisar(error.message); } finally { ocupado = false; papel.classList.remove('trabajando'); papel.querySelector('.tocado')?.classList.remove('tocado'); } }
  /** Le hace algo a la vida de prueba. Si no se puede, el motivo queda escrito en el panel. */
  async function tocarLaVida(tipo, datos) { try { const respuesta = await enviar(tipo, datos); cambio = true; vidas.cambio(); return respuesta; } catch (error) { nota = { texto: error.message, mal: true }; return null; } }

  async function cambiar(que, valor) {
    const respuesta = await tocarLaVida('editar', { que, valor });
    if (respuesta) { abierto = null; nota = { texto: ['Cambiado.', ...respuesta.sePerdio.map((p) => `Se perdió ${p.texto}: ${p.motivo}.`)].join(' ') }; }
    await verPanel({ arriba: false });
  }
  async function adelantar(hasta) {
    let avance = null; let total = 1; andando = true; papel.classList.remove('con-solapas'); mostrar(adelantando({ avance }));
    do {
      const respuesta = await tocarLaVida('adelantar', { hasta: avance?.hasta ?? hasta, semanas: SEMANAS_POR_VEZ }); if (!respuesta) break;
      total = avance ? total : respuesta.avance.jugadas + respuesta.avance.faltan; ({ avance } = respuesta); mostrar(adelantando({ avance, total: Math.max(total, 1), hoy: respuesta.estado.fechaEscrita }));
    } while (andando && !avance.llego && !avance.corte);
    if (avance) { const { estado } = await enviar('estado'); nota = { texto: avance.corte ? `Paró en la ${estado.fechaEscrita}. ${avance.corte.texto}.` : 'Listo. La semana quedó sin jugar.' }; await vidas.guardar(DE_PRUEBA); }
    andando = false; await verPanel();
  }

  const ACCIONES = {
    cerrar,
    async apagar() { apagar(); await cerrar(); avisar('Las pruebas quedaron apagadas en este equipo.', { bien: true }); },
    seguir: () => irA('casa'),
    async situacion(clave) {
      const bajada = await fetch(SITUACIONES.find((s) => s.clave === clave).archivo).catch(() => null); if (!bajada?.ok) throw new Error('No se pudo bajar la situación. Revisá la conexión y probá de nuevo.');
      await vidas.probar(await bajada.arrayBuffer()); await irA('casa');
    },
    async situacionNueva(clave) { await vidas.probarSituacion(clave); await irA('casa'); },
    async copia(lugar) { await vidas.probarCopia(Number(lugar)); await irA('casa'); },
    async solapa(cual) { solapa = cual; abierto = null; await verPanel(); },
    async abrir(que) { abierto = abierto === que ? null : que; await verPanel({ arriba: false }); papel.querySelector('.cambio')?.scrollIntoView({ block: 'nearest' }); },
    sanar: () => cambiar('lesion', null),
    hasta: (hecho) => adelantar({ hecho }),
    async sale(que) { await tocarLaVida('provocar', { que: que || null }); await verPanel(); },
    /** A donde se pasa la semana en su etapa. */
    async jugarla() { await irA((await enviar('estado')).estado.etapa === 'jugador' ? 'cuaderno' : 'planilla'); },
  };
  /** Lo que se escribe y se manda, por el nombre de su formulario. */
  const FORMAS = {
    async clave({ clave }) { if (await activar(clave)) await verPanel(); else { papel.querySelector('.mal').textContent = 'No es esa.'; papel.querySelector('input').select(); } },
    async cambiar(datos, que) { const { valor, semanas, ...lesion } = datos; await cambiar(que, que === 'lesion' ? { ...lesion, semanas: Number(semanas) } : papel.querySelector('.cambio [name=valor]').type === 'number' ? Number(valor) : valor); },
    edad: ({ edad }) => adelantar({ edad: Number(edad) }),
    semana: ({ semana, anio }) => adelantar({ semana: Number(semana), anio: Number(anio) }),
  };

  function filtrar(texto) {
    const busca = sinAcentos(texto.trim()); let hay = 0;
    for (const s of papel.querySelectorAll('section')) { let quedan = 0; for (const c of s.querySelectorAll('.caso')) { c.hidden = !sinAcentos(c.textContent).includes(busca); quedan += !c.hidden; } s.hidden = !quedan; hay += quedan; const cerrados = s.querySelector('details'); if (cerrados) { cerrados.hidden = !cerrados.querySelector('.caso:not([hidden])'); cerrados.open = Boolean(busca); } }
    papel.querySelector('.nada').hidden = hay > 0;
  }

  papel.addEventListener('click', ({ target }) => {
    if (target.closest('[data-prueba=cortar]')) { andando = false; target.closest('button').classList.add('tocado'); return; }
    if (target === papel) { hacer(cerrar); return; } // tocar afuera
    const boton = target.closest('[data-prueba]'); if (!boton) return; const [que, ...dato] = boton.dataset.prueba.split(':'); hacer(async () => { boton.classList.add('tocado'); await ACCIONES[que](dato.join(':')); });
  });
  papel.addEventListener('submit', (e) => { e.preventDefault(); const [que, ...dato] = e.target.dataset.forma.split(':'); const datos = Object.fromEntries(new FormData(e.target)); hacer(() => FORMAS[que](datos, dato.join(':'))); });
  papel.addEventListener('cancel', (e) => { e.preventDefault(); if (andando) andando = false; else hacer(cerrar); }); // la tecla Escape
  papel.addEventListener('input', ({ target }) => {
    if (target.matches('.buscar')) { filtrar(target.value); return; }
    const forma = target.closest('.cambio'); if (!forma) return; const { valor, gravedad, semanas } = forma.elements;
    if (target.matches('.barra')) valor.value = target.value; else if (target === valor && forma.querySelector('.barra')) forma.querySelector('.barra').value = valor.value;
    const monto = forma.querySelector('output'); if (monto) monto.textContent = enPesos(Number(valor.value));
    if (target === gravedad) { const { min, max } = target.selectedOptions[0].dataset; Object.assign(semanas, { min, max, value: Math.min(Math.max(semanas.value, min), max) }); }
  });
  escucharLaLlave(() => (activadas() ? hacer(verPanel) : mostrarClave()));
  return { /** El botón de volver del celular cierra el panel. */ cerrar() { if (!papel.open) return false; if (andando) andando = false; else hacer(cerrar); return true; } };
}
