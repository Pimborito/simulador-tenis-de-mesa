// Qué tipo de entrenador ser: se toca una ficha y abajo se confirma. No tiene menú ni vuelta atrás: es una vez por vida.
// Qué lee de la API: el freno `tipoDeEntrenador` y los atributos; contesta el freno.

import { tipoALaVista } from './datos.js';
import { vistaDeLasFichas } from './vistas/fichas.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar }) {
  const [{ datos: atributos }, { estado }] = [await enviar('ver', { pantalla: 'atributosDelEntrenador' }), await enviar('estado')];
  const { freno, persona, fechaEscrita: fecha } = estado;
  return { freno, fecha, persona, datos: tipoALaVista({ freno, atributos }) };
}

export const pantalla = {
  etapa: 'entrenador',
  hojas: ['../comun/objetos/base.css', '../perfil-01/estilos/atributos.css', 'estilos/tipo.css'].map((h) => ({ href: aca(h) })),
  cuerpo: '<main id="escena"></main><header><h1>Nueva etapa</h1><p><span id="fecha"></span></p></header><footer><button class="oro" data-a="confirmar" disabled>Elegí una ficha</button></footer><p id="aviso" role="status"></p>',
  despues: [], adelantar: async () => {},
  async preparar({ vidas, datos: { vida } = {} }) { await vidas.abrir(Number(vida)); return { vida: Number(vida), ...(await leer(vidas.servicio)) }; },
  montar({ freno, fecha, datos }, { vidas, ir, senal }) {
    const $ = (que) => document.querySelector(que); const escena = $('#escena'); const boton = $('[data-a=confirmar]');
    let elegido = null; let ocupado = false;
    const marcar = () => {
      for (const ficha of escena.querySelectorAll('.tipo')) ficha.setAttribute('aria-checked', ficha.dataset.a === `elegir:${elegido}`);
      boton.disabled = !elegido; boton.textContent = elegido ? `Ser ${datos.tipos.find((t) => t.clave === elegido).nombre}` : 'Elegí una ficha';
    };
    const ACCIONES = {
      elegir(clave) { elegido = clave; marcar(); },
      async confirmar() {
        const r = await vidas.servicio.enviar('responder', { freno: freno.id, clave: `tipo:${elegido}` });
        if (!r.ok) throw new Error(r.motivo);
        await vidas.pasoLaSemana(); await ir('oficina');
      },
    };
    const hacer = async (target) => {
      const [que, clave] = target.closest('[data-a]')?.dataset.a.split(':') ?? []; if (ocupado || !ACCIONES[que]) return;
      ocupado = true;
      try { await ACCIONES[que](clave); } catch (error) { $('#aviso').textContent = error.message; } finally { ocupado = false; }
    };
    addEventListener('click', ({ target }) => hacer(target), { signal: senal });
    addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.tipo')) { e.preventDefault(); hacer(e.target); } }, { signal: senal });

    $('#fecha').textContent = fecha; escena.innerHTML = vistaDeLasFichas(datos, elegido);
  },
};
