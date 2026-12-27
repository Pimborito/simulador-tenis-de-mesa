// La página para elegir los sonidos: se escucha cada opción, se marca una por grupo y se prueba todo junto. Los grupos con una sola opción ya están elegidos.

import { GRUPOS } from './indice.js';
import { peloteo } from './muestra.js';
import { arrancar, elegida, tocar } from './sonidos.js';

const NINGUNA = 'ninguna'; const NADA = 'nada'; const DICEN = { [NINGUNA]: 'Ninguna me gusta', [NADA]: 'Mejor sin sonido' }; const LETRAS = ['A', 'B', 'C']; const DONDE = 'sonidos-del-partido.los-que-faltan'; const q = (s) => document.querySelector(s);
const faltan = Object.keys(GRUPOS).filter((g) => !elegida(g)); const estan = Object.keys(GRUPOS).filter(elegida); const elegidos = {};
try { const antes = JSON.parse(localStorage.getItem(DONDE) ?? '{}'); for (const g of faltan) if (DICEN[antes[g]] || GRUPOS[g].opciones.some((o) => o.clave === antes[g])) elegidos[g] = antes[g]; } catch { /* sin guardado arranca sin nada elegido */ }

let corte = null;
const callar = () => { corte?.abort(); corte = null; document.querySelectorAll('.suena').forEach((b) => b.classList.remove('suena')); };

/** Una opción sola: la pelota va y viene, el lápiz hace unas rayas, el corazón late y el resto suena una vez. */
async function escuchar(grupo, clave, boton) {
  callar(); boton.classList.add('suena'); corte = new AbortController(); const { signal } = corte; const pausa = (ms) => new Promise((si) => { setTimeout(si, ms); });
  const veces = async (n, cada, op) => { for (let i = 0; i < n && !signal.aborted; i++) { tocar(grupo, clave, op(i)); await pausa(typeof cada === 'function' ? cada(i) : cada); } };
  try {
    if (grupo === 'pelota') await veces(10, (i) => (i % 2 ? 210 : 360), (i) => ({ tipo: i % 2 ? 'mesa' : 'paleta', fuerza: 0.8 }));
    else if (grupo === 'lapiz') await veces(4, 620, (i) => ({ dura: [0.35, 0.5, 0.3, 0.55][i] }));
    else if (grupo === 'corazon') await veces(5, 850, () => ({}));
    else { const s = await tocar(grupo, clave, { repite: grupo === 'fondo' }); signal.addEventListener('abort', s.parar); await pausa(Math.min(6500, s.dura * 1000)); }
  } finally { if (!signal.aborted) callar(); }
}

const enPalabras = () => faltan.map((g) => { const { titulo, opciones } = GRUPOS[g]; const i = opciones.findIndex((o) => o.clave === elegidos[g]); return `${titulo}: ${i >= 0 ? `${LETRAS[i]} (${opciones[i].nombre})` : DICEN[elegidos[g]]?.toLowerCase() ?? 'sin elegir'}`; }).join('\n');
function pintar() {
  for (const b of document.querySelectorAll('[data-elige]')) b.setAttribute('aria-pressed', String(elegidos[b.dataset.grupo] === b.dataset.elige));
  q('.resumen').textContent = enPalabras(); try { localStorage.setItem(DONDE, JSON.stringify(elegidos)); } catch { /* se elige igual */ }
}

const circulo = (g, o) => `<button class="tocar" data-toca="${o.clave}" data-grupo="${g}" aria-label="Escuchar ${o.nombre}"><i></i></button>`; const nombre = (o) => `<span>${o.nombre}<small>${o.dice}</small></span>`;
q('.grupos').innerHTML = faltan.map((g) => `<section><h2>${GRUPOS[g].titulo}</h2>${GRUPOS[g].opciones.map((o, i) => `<div class="opcion">${circulo(g, o)}<button class="elegir" data-elige="${o.clave}" data-grupo="${g}"><b>${LETRAS[i]}</b>${nombre(o)}</button></div>`).join('')}<div class="otras">${Object.entries(DICEN).map(([clave, dice]) => `<button data-elige="${clave}" data-grupo="${g}">${dice}</button>`).join('')}</div></section>`).join('');
q('.estan').innerHTML = estan.map((g) => `<div>${circulo(g, GRUPOS[g].opciones[0])}<span>${GRUPOS[g].titulo}<small>${GRUPOS[g].opciones[0].nombre}</small></span></div>`).join('');
pintar();

const NO_CARGA = () => { q('.pasa').textContent = 'No se pudo cargar un sonido. Probá recargar la página.'; callar(); };
async function todoJunto(b) {
  if (b.classList.contains('suena')) { callar(); q('.pasa').textContent = ''; return; }
  callar(); b.classList.add('suena'); corte = new AbortController(); const { signal } = corte; const van = Object.fromEntries(Object.entries(GRUPOS).map(([g, { opciones }]) => [g, elegidos[g] === NADA ? null : opciones.find((o) => o.clave === elegidos[g])?.clave ?? opciones[0].clave]));
  await peloteo(van, (que) => { if (!signal.aborted) q('.pasa').textContent = que; }, signal); if (!signal.aborted) { callar(); q('.pasa').textContent = ''; }
}
document.addEventListener('click', async ({ target }) => {
  const b = target.closest('button'); if (!b) return; arrancar(); const { toca, elige, grupo } = b.dataset;
  if (toca) { if (b.classList.contains('suena')) callar(); else escuchar(grupo, toca, b).catch(NO_CARGA); }
  if (elige) { elegidos[grupo] = elige; pintar(); if (!DICEN[elige]) escuchar(grupo, elige, b.previousElementSibling).catch(NO_CARGA); }
  if (b.matches('.todo')) todoJunto(b).catch(NO_CARGA);
  if (b.matches('.copiar')) { try { await navigator.clipboard.writeText(enPalabras()); b.textContent = 'Copiado'; } catch { getSelection().selectAllChildren(q('.resumen')); b.textContent = 'Mantené apretado el texto para copiarlo'; } setTimeout(() => { b.textContent = 'Copiar lo que elegí'; }, 2500); }
});
