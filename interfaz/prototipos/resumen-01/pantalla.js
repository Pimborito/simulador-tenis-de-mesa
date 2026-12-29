// El resumen de la vida de jugador, al dejar de jugar y antes de las propuestas para entrenar. No tiene menú ni vuelta atrás: se sigue para adelante.

import { resumenALaVista } from './datos.js';
import { dibujosDe, vistaDelResumen } from './vistas/libro.js';
import { celular, girarLaHoja, pasarLasHojas } from '../album-01/vistas/libro.js';
import { avisoDelMotor } from '../comun/avisos/avisos.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar }) {
  const ver = async (pantalla) => (await enviar('ver', { pantalla })).datos;
  const [{ estado }, legado, historia] = [await enviar('estado'), await ver('legado'), await ver('historia')];
  const { persona, fechaEscrita: fecha, freno = null } = estado; const { aspecto, sexo, mano, edad } = persona;
  const retrato = await retratoDe({ aspecto, sexo, mano, edad, ropa: await ropaDe(historia.club) }, { encuadre: 'entero' });
  const datos = resumenALaVista({ persona, fecha, freno, legado, historia, retrato });
  await bajarFotos(dibujosDe(datos));
  return { datos, freno };
}

export const pantalla = {
  etapa: 'entrenador',
  hojas: ['../comun/objetos/base.css', '../album-01/estilos/libro.css', '../album-01/estilos/paginas.css', '../comun/avisos/avisos.css', 'estilos/resumen.css'].map((h) => ({ href: aca(h) })),
  cuerpo: '<main id="escena" aria-label="El resumen de tu vida de jugador"></main><header><h1>Tu vida de jugador</h1><p><span id="fecha"></span></p></header><footer><button class="oro" data-a="seguir"></button></footer><section class="las-propuestas" hidden></section><p id="aviso" role="status"></p>',
  despues: [], adelantar: async () => {},
  /** Con `cartas`, llega desde la elección del tipo y las propuestas ya están arriba. */
  async preparar({ vidas, datos: { vida, cartas } }) { await vidas.abrir(Number(vida)); return { vida: Number(vida), conCartas: Boolean(cartas), ...(await leer(vidas.servicio)) }; },
  montar({ vida, datos, freno, conCartas }, { vidas, ir, senal }) {
    const $ = (que) => document.querySelector(que); const escena = $('#escena'); const cartas = $('.las-propuestas');
    let pagina = 0; let ocupado = false;
    const dibujar = () => { escena.innerHTML = vistaDelResumen(datos, pagina); };
    const aLaOficina = () => ir('oficina', { vida }, { reemplaza: true });

    const ACCIONES = {
      pasar(sentido) {
        const antes = [...escena.querySelectorAll('.libro > .pagina:not(.tapando)')].map((p) => p.cloneNode(true));
        pagina += Number(sentido); dibujar(); girarLaHoja(escena, antes, Number(sentido));
      },
      seguir() {
        if (freno?.tipo === 'tipoDeEntrenador') return ir('tipo', { vida }, { reemplaza: true });
        if (freno?.tipo !== 'sinClub') return aLaOficina();
        cartas.innerHTML = avisoDelMotor(freno, { escudo: '' }); cartas.hidden = false; escena.inert = true;
        return cartas.querySelector('button')?.focus({ preventScroll: true });
      },
      async contestar(clave) {
        const r = await vidas.servicio.enviar('responder', { freno: freno.id, clave });
        if (!r.ok) throw new Error(r.motivo);
        await vidas.pasoLaSemana(); await aLaOficina();
      },
    };
    addEventListener('click', async ({ target }) => {
      const [que, ...resto] = target.closest('[data-a]')?.dataset.a.split(':') ?? []; if (ocupado || !ACCIONES[que]) return;
      ocupado = true;
      try { await ACCIONES[que](resto.join(':')); } catch (error) { $('#aviso').textContent = error.message; } finally { ocupado = false; }
    }, { signal: senal });
    pasarLasHojas(senal);
    celular.addEventListener('change', () => { pagina = 0; dibujar(); }, { signal: senal });

    $('#fecha').textContent = datos.fecha; $('[data-a=seguir]').textContent = datos.seguir;
    dibujar(); if (conCartas && freno?.tipo === 'sinClub') ACCIONES.seguir();
  },
};
