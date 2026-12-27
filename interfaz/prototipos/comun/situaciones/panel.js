// El panel de pruebas: abre una situación lista, o la copia de una vida, en un lugar aparte de la mesa. Las vidas del jugador no se tocan.
import { limpio } from '../objetos/piezas.js';
import { avisar } from '../pantalla/avisar.js';
import { DE_PRUEBA } from '../vidas/vidas.js';
import { activadas, activar, apagar, escucharLaLlave } from './llave.js';
import { SITUACIONES } from './situaciones.js';

const cuando = ({ nombre, semana, anio }) => `${limpio(nombre)}, semana ${semana} de ${anio}`;
const caso = (accion, texto, detalle) => `<button class="caso" data-prueba="${accion}">${limpio(texto)}<small>${limpio(detalle)}</small></button>`;
const CERRAR = '<button class="borde" data-prueba="cerrar">Cerrar</button>';

const pedirClave = `<form><h2>Clave</h2><input name="clave" type="text" aria-label="Clave" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="go"><p class="mal" role="alert"></p><button class="oro">Entrar</button></form>${CERRAR}`;
/** @param {{ dePrueba: object|null, vidas: object[] }} d */
const panel = ({ dePrueba, vidas }) => `<h2>Pruebas</h2><p>Todo pasa en una vida aparte. Las tuyas no se tocan.</p>
  ${dePrueba ? `<button class="oro" data-prueba="seguir">Seguir la de prueba<small>${cuando(dePrueba.rescate ?? dePrueba)}</small></button>` : ''}
  <h3>Situaciones</h3>${dePrueba ? '<p>Reemplaza la vida de prueba que tenés.</p>' : ''}${SITUACIONES.map((s) => caso(`situacion:${s.clave}`, s.nombre, s.texto)).join('')}
  ${vidas.length ? `<h3>Copia de una vida tuya</h3>${vidas.map((v) => caso(`copia:${v.lugar}`, `Probar con ${v.nombre}`, `Semana ${v.semana} de ${v.anio}`)).join('')}` : ''}
  <button class="borde" data-prueba="apagar">Apagar las pruebas en este equipo</button>${CERRAR}`;

/** @param {{ vidas: object, ir: Function }} op */
export function crearPanelDePruebas({ vidas, ir }) {
  const papel = Object.assign(document.createElement('dialog'), { className: 'de-papel de-pruebas', tabIndex: -1 }); let ocupado = false;
  function mostrar(html) { for (const otro of document.querySelectorAll('dialog[open]')) if (otro !== papel) otro.close(); papel.innerHTML = html; if (!papel.isConnected) document.body.append(papel); if (!papel.open) papel.showModal(); (papel.querySelector('input') ?? papel).focus(); papel.scrollTop = 0; }
  const verPanel = async () => mostrar(panel({ dePrueba: await vidas.guardada(DE_PRUEBA), vidas: (await vidas.listar()).filter(Boolean) }));
  /** El papel queda a la vista hasta que aparece la habitación. */
  async function entrar() { await ir('habitacion', { vida: DE_PRUEBA }); papel.close(); }
  async function hacer(que) { if (ocupado) return; ocupado = true; papel.classList.add('trabajando'); try { await que(); } catch (error) { papel.close(); avisar(error.message); } finally { ocupado = false; papel.classList.remove('trabajando'); papel.querySelector('.tocado')?.classList.remove('tocado'); } }

  const ACCIONES = {
    cerrar: () => papel.close(),
    apagar() { apagar(); papel.close(); avisar('Las pruebas quedaron apagadas en este equipo.', { bien: true }); },
    async seguir() { if ((await vidas.guardada(DE_PRUEBA)).rescate) await vidas.retomar(DE_PRUEBA); await entrar(); },
    async situacion(clave) {
      const bajada = await fetch(SITUACIONES.find((s) => s.clave === clave).archivo).catch(() => null); if (!bajada?.ok) throw new Error('No se pudo bajar la situación. Revisá la conexión y probá de nuevo.');
      await vidas.probar(await bajada.arrayBuffer()); await entrar();
    },
    async copia(lugar) { await vidas.probarCopia(Number(lugar)); await entrar(); },
  };
  papel.addEventListener('click', ({ target }) => {
    if (target === papel) { papel.close(); return; } // tocar afuera
    const boton = target.closest('[data-prueba]'); if (!boton) return; const [que, dato] = boton.dataset.prueba.split(':'); hacer(async () => { boton.classList.add('tocado'); await ACCIONES[que](dato); });
  });
  papel.addEventListener('submit', (e) => { e.preventDefault(); hacer(async () => { if (await activar(e.target.clave.value)) await verPanel(); else { papel.querySelector('.mal').textContent = 'No es esa.'; e.target.clave.select(); } }); });
  escucharLaLlave(() => (activadas() ? hacer(verPanel) : mostrar(pedirClave)));
  return { /** El botón de volver del celular cierra el panel. */ cerrar() { if (!papel.open) return false; papel.close(); return true; } };
}
