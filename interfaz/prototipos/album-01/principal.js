// Album 01: qué lee de la API y qué hace cada botón propio. El manejo de lo que se mira de cerca está en `comun/objetos/pantalla.js`.

import * as servicio from './servicio.js';
import { FIGURITAS, PAGINAS } from './album.js';
import { albumALaVista } from './datos.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { vistaDeLaFigurita } from './vistas/figurita.js';
import { girarLaHoja, izquierdaDe, paginaVecina, vistaDelLibro } from './vistas/libro.js';
import { vistaDelRival } from './vistas/rival.js';
import { vistaDelSobre } from './vistas/sobre.js';
import { CASOS } from './prueba/casos.js';

const ULTIMOS_PARTIDOS = 6; const TORNEOS_QUE_SE_MIRAN = 6; const DESLIZAR = 48;
const TIEMPO_DE_ROMPER = 620;
const { enviar, ver } = servicio;
const objetos = { sobre: { vista: vistaDelSobre } };

async function leer() {
  const [{ estado }, legado, historia] = [await enviar('estado'), await ver('legado'), await ver('historia')];
  const partidosPorRival = new Map();
  for (const { id } of historia.rivales) partidosPorRival.set(id, (await ver('torneosJugados', { rivalId: id, porPagina: TORNEOS_QUE_SE_MIRAN })).torneos);
  const d = albumALaVista({ estado, legado, historia, partidosPorRival });
  const vistas = { sobre: d };
  for (const [id, f] of d.figuritas) { vistas[id] = f; objetos[id] = { vista: vistaDeLaFigurita }; }
  for (const r of d.rivales) { r.ultimos.length = Math.min(r.ultimos.length, ULTIMOS_PARTIDOS); vistas[`rival-${r.id}`] = r; objetos[`rival-${r.id}`] = { vista: vistaDelRival }; }
  return { ...d, ...vistas };
}

/** Las figuritas de las hojas vecinas se bajan antes, para que al pasar la hoja ya estén. */
function bajarLasVecinas(pagina) {
  for (const sentido of [1, -1]) {
    const n = izquierdaDe(pagina) + 2 * sentido;
    for (const p of [PAGINAS[n], PAGINAS[n + 1]]) for (const id of Object.keys(p?.figuritas ?? {})) new Image().src = `imagenes/figuritas/${id}.webp`;
  }
}

crearPantalla({
  servicio, casos: CASOS, leer, vista: vistaDelLibro, objetos,
  alEmpezar: () => ({ pagina: 0, recien: [] }),
  acciones({ estado, dibujar, releer }) {
    const escena = document.querySelector('#escena');

    function irA(pagina, recien = []) {
      const antes = [...escena.querySelectorAll('.libro > .pagina:not(.tapando)')].map((p) => p.cloneNode(true)); const era = estado.pagina;
      Object.assign(estado, { pagina, recien, objeto: null });
      dibujar();
      const cambia = matchMedia('(max-aspect-ratio: 1/1)').matches ? pagina !== era : izquierdaDe(pagina) !== izquierdaDe(era);
      if (cambia) girarLaHoja(escena, antes, Math.sign(pagina - era));
      bajarLasVecinas(pagina);
      estado.recien = [];
    }
    async function pegar(ids) {
      await enviar('pegarFiguritas', { ids });
      await releer();
      irA(Math.min(...ids.map((id) => FIGURITAS.get(id).pagina)), ids);
    }
    return {
      ir: (n) => irA(Number(n)),
      pasar(sentido) { const n = paginaVecina(estado.pagina, Number(sentido)); if (n !== null) irA(n); },
      async romper() {
        document.querySelector('.sobre-cerrado').classList.add('rompiendo');
        const roto = enviar('romperSobre').then(releer);
        await Promise.all([roto, new Promise((listo) => { setTimeout(listo, TIEMPO_DE_ROMPER); })]);
        dibujar();
      },
      pegar: (id) => pegar([id]),
      pegarTodas: () => pegar(estado.datos.sueltas),
    };
  },
});

/** Pasar la hoja con las flechas del teclado o deslizando el dedo. */
const pasar = (sentido) => { if (!document.body.classList.contains('mirando')) document.querySelector(`[data-a="pasar:${sentido}"]`)?.click(); };
document.addEventListener('keydown', ({ key }) => { if (key === 'ArrowRight') pasar(1); if (key === 'ArrowLeft') pasar(-1); });
let dedo = null;
document.addEventListener('touchstart', ({ touches: [t] }) => { dedo = [t.clientX, t.clientY]; }, { passive: true });
document.addEventListener('touchend', ({ changedTouches: [t] }) => {
  const [x, y] = [t.clientX - dedo[0], t.clientY - dedo[1]];
  if (Math.abs(x) > DESLIZAR && Math.abs(x) > 1.6 * Math.abs(y)) pasar(x < 0 ? 1 : -1);
}, { passive: true });
