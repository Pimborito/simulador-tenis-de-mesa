// El paso al avance en PC: gira la hoja derecha y queda, a la izquierda, su dorso con los días y, a la derecha, la de abajo con las barras. Lo que llevan esas dos hojas es provisorio.
import { ver } from '../cuaderno-01/servicio.js';
import { hojaQueGira } from '../comun/libro/hoja.js';
import { barras, dias } from '../giro-01/contenido.js';
import { capa } from './vista.js';

const DURA = 1250; const suave = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export async function girar(mesa, d) {
  const ficha = await ver('fichaJugador'); const atributos = ficha.grupos.flatMap((g) => g.atributos).slice(0, 12);
  const libro = mesa.querySelector('.libro'); const [izquierda, derecha] = ['izquierda', 'derecha'].map((l) => libro.querySelector(`.pagina.${l}`)); const papel = (lado) => `<div class="papel ${lado}">${capa('hoja-suelta')}</div>`;
  const deLosDias = `<section class="pagina izquierda del-avance">${dias(d)}</section>`;
  const hoja = hojaQueGira({ frente: papel('derecha') + derecha.outerHTML, dorso: papel('izquierda') + deLosDias }); await Promise.all([...hoja.pieza.querySelectorAll('.papel img')].map((i) => i.decode().catch(() => {})));
  libro.querySelector('.giro').append(hoja.pieza); derecha.className = 'pagina derecha del-avance'; derecha.innerHTML = `${barras({ atributos })}<button class="goldbtn" data-a="cuaderno">Volver a armar</button>`;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((listo) => {
    let inicio; const cuadro = (ahora) => { inicio ??= ahora; const t = Math.min(1, (ahora - inicio) / DURA); const p = suave(t); hoja.poner(p); libro.style.setProperty('--levantada', Math.sin(Math.PI * p)); if (t < 1) requestAnimationFrame(cuadro); else listo(); }; requestAnimationFrame(cuadro);
  });
  izquierda.outerHTML = deLosDias; hoja.pieza.remove(); libro.style.setProperty('--levantada', 0);
}
