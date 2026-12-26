// El álbum: las figuritas de la carrera. Qué lee de la API y qué hace cada botón propio; el manejo de lo que se mira de cerca está en `comun/objetos/pantalla.js`.

import { dibujoDelTitulo, FIGURITAS, PAGINAS } from './album.js';
import { albumALaVista } from './datos.js';
import { figuritaDe, SOBRE } from './imagenes.js';
import { bajarFotos } from '../comun/pantalla/fotos.js';
import { retratoDe, ropaDe } from '../comun/persona/persona.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { vistaDeLaFigurita } from './vistas/figurita.js';
import { girarLaHoja, izquierdaDe, paginaVecina, vistaDelLibro } from './vistas/libro.js';
import { vistaDelRival } from './vistas/rival.js';
import { vistaDelSobre } from './vistas/sobre.js';

const ULTIMOS_PARTIDOS = 6; const TORNEOS_QUE_SE_MIRAN = 6; const DESLIZAR = 48;
const TIEMPO_DE_ROMPER = 620;
const aca = (ruta) => new URL(ruta, import.meta.url);
const objetos = { sobre: { vista: vistaDelSobre } };

async function leer({ enviar }) {
  const ver = async (pantalla, filtro = {}) => (await enviar('ver', { pantalla, ...filtro })).datos;
  const [{ estado }, legado, historia] = [await enviar('estado'), await ver('legado'), await ver('historia')];
  const partidosPorRival = new Map();
  for (const { id } of historia.rivales) partidosPorRival.set(id, (await ver('torneosJugados', { rivalId: id, porPagina: TORNEOS_QUE_SE_MIRAN })).torneos);
  const juega = estado.etapa === 'jugador'; const fecha = juega ? (await ver('inicioJugador')).fecha : estado.fechaEscrita; // con el mes, como en las demás pantallas
  const mano = juega ? (await ver('fichaJugador')).mano : undefined;
  const { aspecto, sexo } = estado.persona; const retrato = await retratoDe({ aspecto, sexo, mano, ropa: await ropaDe(historia.club) }, { encuadre: 'cara' });
  const d = albumALaVista({ estado, legado, historia, partidosPorRival, retrato, fecha });
  const vistas = { sobre: d };
  for (const [id, f] of d.figuritas) { vistas[id] = f; objetos[id] = { vista: vistaDeLaFigurita }; }
  for (const r of d.rivales) { r.ultimos.length = Math.min(r.ultimos.length, ULTIMOS_PARTIDOS); vistas[`rival-${r.id}`] = r; objetos[`rival-${r.id}`] = { vista: vistaDelRival }; }
  return { ...d, ...vistas };
}

const delTitulo = ({ clave }) => figuritaDe(dibujoDelTitulo(clave));
/** Los dibujos que van en una página. */
const dibujosDe = (n, d) => (PAGINAS[n]?.figuritas ? Object.keys(PAGINAS[n].figuritas).map(figuritaDe) : { titulos: ['oro', 'plata', 'bronce'].map((m) => figuritaDe(`medalla-${m}`)).concat(d.titulos.lista.map(delTitulo), figuritaDe('tituloDeSuperSerie')), anios: d.anios.flatMap((a) => a.titulos.map(delTitulo)).concat(figuritaDe('primeraVida')), clubes: d.clubes.flatMap((c) => c.titulos.map(delTitulo)), rivales: [figuritaDe('ligaDeEquipos')], portada: [d.portada.retrato] }[PAGINAS[n]?.clave] ?? []);
const dibujosDeLasDos = (pagina, d) => [0, 1].flatMap((n) => dibujosDe(izquierdaDe(pagina) + n, d));
/** Las figuritas de las hojas vecinas se abren antes, para que al pasar la hoja ya estén. */
const adelantarLasVecinas = (pagina, d) => { for (const sentido of [1, -1]) bajarFotos(dibujosDeLasDos(pagina + 2 * sentido, d)); };

/** Pasar la hoja con las flechas del teclado o deslizando el dedo. */
function pasarLasHojas(senal) {
  const pasar = (sentido) => { if (!document.body.classList.contains('mirando')) document.querySelector(`[data-a="pasar:${sentido}"]`)?.click(); };
  addEventListener('keydown', ({ key }) => { if (key === 'ArrowRight') pasar(1); if (key === 'ArrowLeft') pasar(-1); }, { signal: senal });
  let dedo = null;
  addEventListener('touchstart', ({ touches: [t] }) => { dedo = [t.clientX, t.clientY]; }, { passive: true, signal: senal });
  addEventListener('touchend', ({ changedTouches: [t] }) => {
    const [x, y] = [t.clientX - dedo[0], t.clientY - dedo[1]];
    if (Math.abs(x) > DESLIZAR && Math.abs(x) > 1.6 * Math.abs(y)) pasar(x < 0 ? 1 : -1);
  }, { passive: true, signal: senal });
}

export const pantalla = crearPantalla({
  lugar: { titulo: 'Mi álbum', nombre: 'Tu álbum de figuritas, sobre la mesa' },
  hojas: ['libro', 'figurita', 'paginas', 'de-cerca'].map((h) => aca(`estilos/${h}.css`)),
  leer, vista: vistaDelLibro, objetos,
  fotos: () => [SOBRE, ...[...FIGURITAS.keys(), 'medalla-oro', 'medalla-plata', 'medalla-bronce'].map(figuritaDe)],
  fotosDe: (d) => [...dibujosDeLasDos(0, d), ...(d.porAbrir.length || d.sueltas.length ? [SOBRE, ...d.sueltas.map(figuritaDe)] : [])],
  alEmpezar: () => ({ pagina: 0, recien: [] }),
  alMontar: pasarLasHojas,
  acciones({ estado, dibujar, releer, enviar }) {
    const escena = document.querySelector('#escena');

    async function irA(pagina, recien = []) {
      await bajarFotos(dibujosDeLasDos(pagina, estado.datos));
      const antes = [...escena.querySelectorAll('.libro > .pagina:not(.tapando)')].map((p) => p.cloneNode(true)); const era = estado.pagina;
      Object.assign(estado, { pagina, recien, objeto: null });
      dibujar();
      const cambia = matchMedia('(max-aspect-ratio: 1/1)').matches ? pagina !== era : izquierdaDe(pagina) !== izquierdaDe(era);
      if (cambia) girarLaHoja(escena, antes, Math.sign(pagina - era));
      adelantarLasVecinas(pagina, estado.datos);
      estado.recien = [];
    }
    async function pegar(ids) {
      await enviar('pegarFiguritas', { ids });
      await releer();
      await irA(Math.min(...ids.map((id) => FIGURITAS.get(id).pagina)), ids);
    }
    return {
      ir: (n) => irA(Number(n)),
      pasar(sentido) { const n = paginaVecina(estado.pagina, Number(sentido)); return n === null ? null : irA(n); },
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
