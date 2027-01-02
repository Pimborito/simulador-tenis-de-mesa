// El libro de toda la vida, cuando termina: lo que jugó, lo que enseñó y lo que deja. Desde acá empieza otra vida en el mismo mundo, sobre el mismo lugar de la mesa.

import { aniosJugados, legadoALaVista } from './datos.js';
import { dibujosDe, paginasDe } from './vistas/libro.js';
import { quienSigue } from './vistas/quienSigue.js';
import { paginaVecina, vistaDelResumen } from '../resumen-01/vistas/libro.js';
import { celular, girarLaHoja, pasarLasHojas } from '../album-01/vistas/libro.js';
import { cartelito } from '../comun/objetos/cartelito.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

/** Los avisos que hayan quedado sin contestar (son solo para enterarse): con uno pendiente no se puede empezar otra vida. */
async function cerrarAvisos({ enviar }) {
  let { estado } = await enviar('estado');
  while (estado.freno) ({ estado } = await enviar('responder', { freno: estado.freno.id, clave: estado.freno.porDefecto }));
}

async function leer({ enviar }) {
  const ver = async (pantalla) => (await enviar('ver', { pantalla })).datos;
  const [{ estado }, legado, historia] = [await enviar('estado'), await ver('legado'), await ver('historia')];
  const { aspecto, sexo, mano, edad } = estado.persona; const jugo = aniosJugados(historia).at(-1);
  const retratar = async (conQueEdad, club) => retratoDe({ aspecto, sexo, mano, edad: conQueEdad, ropa: await ropaDe(club) }, { encuadre: 'entero' });
  const datos = legadoALaVista({ estado, legado, historia, retratoDeJugador: jugo ? await retratar(jugo.edad, jugo.club) : null, retrato: await retratar(edad, historia.club) });
  await bajarFotos(dibujosDe(datos));
  return datos;
}

export const pantalla = {
  etapa: 'retirado',
  hojas: ['../comun/objetos/base.css', '../comun/objetos/cartelito.css', '../album-01/estilos/libro.css', '../album-01/estilos/paginas.css', '../comun/avisos/avisos.css', '../resumen-01/estilos/resumen.css', 'estilos/legado.css'].map((h) => ({ href: aca(h) })),
  cuerpo: `<main id="escena" aria-label="El libro de tu vida"></main><header><h1>Tu vida</h1><p><span id="fecha"></span></p></header><footer>${cartelito({ dibujo: 'atras', texto: 'Inicio', accion: 'inicio' })}<button class="oro" data-a="otraVida">Empezar otra vida</button></footer><section class="las-propuestas" hidden></section><p id="aviso" role="status"></p>`,
  despues: [], adelantar: async () => {},
  /** Una vida terminada ya no cambia: se guarda al llegar, para que lo de la mesa sea este final. */
  async preparar({ vidas, datos: { vida } }) {
    await vidas.abrir(Number(vida)); await cerrarAvisos(vidas.servicio);
    if (vidas.sinGuardar) await vidas.guardar();
    return { vida: Number(vida), datos: await leer(vidas.servicio) };
  },
  montar({ vida, datos }, { ir, senal }) {
    const $ = (que) => document.querySelector(que); const escena = $('#escena'); const papel = $('.las-propuestas');
    const paginas = paginasDe(datos); let pagina = 0;
    const dibujar = () => { escena.innerHTML = vistaDelResumen(datos, pagina, paginas); };
    const sacarPapel = () => { papel.hidden = true; papel.innerHTML = ''; escena.inert = false; };

    const ACCIONES = {
      pasar(sentido) {
        const antes = [...escena.querySelectorAll('.libro > .pagina:not(.tapando)')].map((p) => p.cloneNode(true));
        pagina = paginaVecina(pagina, Number(sentido), paginas) ?? pagina; dibujar(); girarLaHoja(escena, antes, Number(sentido));
      },
      otraVida() { papel.innerHTML = quienSigue(datos); papel.hidden = false; escena.inert = true; papel.querySelector('button').focus({ preventScroll: true }); },
      cerrar: sacarPapel,
      sigue: (modo) => ir('crear', { renacer: vida, modo }),
      inicio: () => ir('portada'),
    };
    addEventListener('click', async ({ target }) => {
      const [que, dato] = target.closest('[data-a]')?.dataset.a.split(':') ?? []; if (!ACCIONES[que]) return;
      try { await ACCIONES[que](dato); } catch (error) { $('#aviso').textContent = error.message; }
    }, { signal: senal });
    pasarLasHojas(senal);
    celular.addEventListener('change', () => { pagina = 0; dibujar(); }, { signal: senal });

    $('#fecha').textContent = datos.fecha;
    dibujar();
  },
};
