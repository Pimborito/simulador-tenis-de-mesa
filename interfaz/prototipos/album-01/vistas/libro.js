// El álbum abierto sobre la mesa: dos páginas en la PC y una en pantalla parada, las solapas, las puntas para pasar la hoja y el sobre si llegó uno.

import { PAGINAS, primeraPaginaDe, SOLAPAS } from '../album.js';
import { plural } from '../datos.js';
import { SOBRE } from '../imagenes.js';
import { contenido } from './paginas.js';

export const celular = matchMedia('(max-aspect-ratio: 1/1)');
/** La página de la izquierda de las dos que se ven. */
export const izquierdaDe = (pagina) => pagina - (pagina % 2);
/** A dónde se llega pasando una hoja, o null si no hay más. */
export function paginaVecina(pagina, sentido) {
  const otra = celular.matches ? pagina + sentido : izquierdaDe(pagina) + 2 * sentido;
  return PAGINAS[otra] ? otra : null;
}

const pagina = (n, d, estado) => `<section class="pagina ${n % 2 ? 'derecha' : 'izquierda'} ${n === estado.pagina ? 'actual' : ''}" data-pagina="${n}" aria-label="${PAGINAS[n].titulo}">${contenido(n, d, estado.recien)}<span class="folio">${n + 1}</span></section>`;
export const punta = (sentido, texto, clase) => `<button class="punta ${clase}" data-a="pasar:${sentido}" aria-label="${texto}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${sentido < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;

/** El sobre cerrado, o las figuritas sueltas que quedaron de uno abierto. */
function sobre(d) {
  const [cerradas, sueltas] = [d.porAbrir.length, d.sueltas.length];
  if (!cerradas && !sueltas) return '';
  const texto = cerradas ? '¡Un sobre!' : plural(sueltas, 'suelta', 'sueltas');
  return `<button class="sobre-en-la-mesa ${cerradas ? '' : 'abierto'}" data-a="abrir:sobre">${cerradas ? `<img src="${SOBRE}" alt="">` : '<i></i><i></i><i></i>'}<b>${texto}</b></button>`;
}

export function vistaDelLibro(d, estado) {
  const izquierda = izquierdaDe(estado.pagina); const abierta = PAGINAS[estado.pagina].solapa; const vecina = PAGINAS[izquierda + 1].solapa;
  const solapas = SOLAPAS.map(([clave, texto]) => `<button class="solapa" data-a="ir:${primeraPaginaDe(clave)}" aria-current="${clave === abierta || (!celular.matches && clave === vecina)}">${texto}</button>`).join('');
  return `<nav class="solapas-del-album" aria-label="Partes del álbum">${solapas}</nav>
    <div class="libro">${pagina(izquierda, d, estado)}${pagina(izquierda + 1, d, estado)}
      ${paginaVecina(estado.pagina, -1) === null ? '' : punta(-1, 'Página anterior', 'atras')}${paginaVecina(estado.pagina, 1) === null ? '' : punta(1, 'Página siguiente', 'adelante')}</div>${sobre(d)}`;
}

const ESPERA_MAXIMA = 220;
/** Espera a que los dibujos estén listos para mostrarse y a que la hoja quieta ya se haya pintado, así el giro no se frena a mitad de camino. */
async function pintada(hoja) {
  const dibujos = Promise.allSettled([...hoja.querySelectorAll('img')].map((i) => i.decode()));
  await Promise.race([dibujos, new Promise((listo) => { setTimeout(listo, ESPERA_MAXIMA); })]);
  for (let cuadro = 0; cuadro < 2; cuadro += 1) await new Promise(requestAnimationFrame);
}

/** La hoja que se da vuelta: lleva la página que se va de un lado y la que llega del otro. `antes` son copias de las páginas de antes de dibujar. */
export function girarLaHoja(escena, antes, sentido) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const libro = escena.querySelector('.libro'); const una = celular.matches;
  const ahora = [...libro.querySelectorAll('.pagina')].map((p) => p.cloneNode(true));
  const [vieja, nueva] = una ? [antes.find((p) => p.matches('.actual')), ahora.find((p) => p.matches('.actual'))] : sentido > 0 ? [antes[1], ahora[0]] : [antes[0], ahora[1]];
  const quieta = una ? vieja.cloneNode(true) : sentido > 0 ? antes[0] : antes[1];
  const hoja = document.createElement('div');
  hoja.className = `hoja-que-gira ${una ? 'una' : sentido > 0 ? 'hacia-la-izquierda' : 'hacia-la-derecha'}`;
  hoja.innerHTML = '<div class="cara frente"></div><div class="cara dorso"></div>';
  hoja.firstChild.append(una && sentido < 0 ? nueva : vieja); if (!una) hoja.lastChild.append(nueva);
  const tapando = una && sentido > 0 ? [] : [quieta];
  for (const p of tapando) p.classList.add('tapando');
  libro.classList.add('girando');
  libro.append(...tapando, hoja);
  const giros = una ? (sentido > 0 ? [0, -92] : [-89, 0]) : [0, sentido > 0 ? -180 : 180];
  const giro = hoja.animate(giros.map((g) => ({ transform: `rotateY(${g}deg)` })), { duration: una ? 460 : 680, easing: 'cubic-bezier(.45,.05,.35,1)' });
  giro.onfinish = () => { hoja.remove(); for (const p of tapando) p.remove(); libro.classList.remove('girando'); };
  giro.pause();
  pintada(hoja).then(() => giro.play());
}

const DESLIZAR = 48;
/** Pasar la hoja con las flechas del teclado o deslizando el dedo. */
export function pasarLasHojas(senal) {
  const pasar = (sentido) => { if (!document.body.classList.contains('mirando')) document.querySelector(`[data-a="pasar:${sentido}"]`)?.click(); };
  addEventListener('keydown', ({ key }) => { if (key === 'ArrowRight') pasar(1); if (key === 'ArrowLeft') pasar(-1); }, { signal: senal });
  let dedo = null;
  addEventListener('touchstart', ({ touches: [t] }) => { dedo = [t.clientX, t.clientY]; }, { passive: true, signal: senal });
  addEventListener('touchend', ({ changedTouches: [t] }) => {
    const [x, y] = [t.clientX - dedo[0], t.clientY - dedo[1]];
    if (Math.abs(x) > DESLIZAR && Math.abs(x) > 1.6 * Math.abs(y)) pasar(x < 0 ? 1 : -1);
  }, { passive: true, signal: senal });
}
