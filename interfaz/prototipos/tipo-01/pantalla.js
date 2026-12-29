// Qué tipo de entrenador ser: las tres fichas, el detalle de cada una (desde donde se elige) y un comparador. No tiene menú: es una
// vez por vida. Va después del resumen de la carrera y antes de las cartas de los clubes.
// Qué lee de la API: el freno `tipoDeEntrenador` y los atributos; contesta el freno.

import { tipoALaVista } from './datos.js';
import { vistaDe } from './vistas/tipos.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar }, porElPasado) {
  const [{ datos: atributos }, { estado }] = [await enviar('ver', { pantalla: 'atributosDelEntrenador' }), await enviar('estado')];
  const { freno, fechaEscrita: fecha } = estado;
  return { freno, fecha, datos: tipoALaVista({ freno, atributos, porElPasado }) };
}

export const pantalla = {
  etapa: 'entrenador',
  hojas: ['../comun/objetos/base.css', '../perfil-01/estilos/atributos.css', 'estilos/tipo.css'].map((h) => ({ href: aca(h) })),
  cuerpo: '<main id="escena"></main><header><h1>Nueva etapa</h1><p><span id="fecha"></span></p></header><footer></footer><p id="aviso" role="status"></p>',
  despues: [], adelantar: async () => {},
  async preparar({ vidas, datos: { vida, porElPasado } = {} }) { await vidas.abrir(Number(vida)); return { vida: Number(vida), ...(await leer(vidas.servicio, porElPasado)) }; },
  montar({ vida, freno, fecha, datos }, { vidas, ir, senal }) {
    const $ = (que) => document.querySelector(que); const escena = $('#escena');
    let ocupado = false; let donde = 'lista';
    const ACCIONES = {
      ver(cual) { const vista = vistaDe(datos, cual); donde = cual; escena.innerHTML = vista.escena; $('footer').innerHTML = vista.pie; escena.scrollTop = 0; },
      async elegir(clave) {
        const r = await vidas.servicio.enviar('responder', { freno: freno.id, clave: `tipo:${clave}` });
        if (!r.ok) throw new Error(r.motivo);
        // sin club todavía quedan las cartas, así que no se puede guardar: se guarda al elegir
        if (r.estado.freno?.tipo === 'sinClub') { vidas.cambio(); return ir('resumen', { vida, cartas: 'si' }, { reemplaza: true }); }
        await vidas.pasoLaSemana(); return ir('oficina', { vida }, { reemplaza: true });
      },
    };
    addEventListener('click', async ({ target }) => {
      const [que, clave] = target.closest('[data-a]')?.dataset.a.split(':') ?? []; if (ocupado || !ACCIONES[que]) return;
      ocupado = true;
      try { await ACCIONES[que](clave); } catch (error) { $('#aviso').textContent = error.message; } finally { ocupado = false; }
    }, { signal: senal });

    $('#fecha').textContent = fecha; ACCIONES.ver('lista');
    // el botón de volver del celular, desde un detalle o el comparador, vuelve a las fichas
    return { alVolver: () => { if (donde === 'lista') return false; ACCIONES.ver('lista'); return true; } };
  },
};
