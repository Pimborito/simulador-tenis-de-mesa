// La página para elegir los sonidos: se escucha cada opción, se marca una por grupo y se prueba todo junto.

import { GRUPOS } from './indice.js';
import { peloteo } from './muestra.js';
import { arrancar, eco, tocar } from './sonidos.js';

const NINGUNA = 'ninguna'; const DONDE = 'sonidos-del-partido.elegidos'; const q = (s) => document.querySelector(s);
const elegidos = Object.fromEntries(Object.entries(GRUPOS).map(([g, { opciones }]) => [g, opciones[0].clave])); let cuantoEco = 'poco'; const ECOS = { nada: [0, 'Sin eco'], poco: [0.35, 'Un poco'], mucho: [0.8, 'Mucho'] };
try { const antes = JSON.parse(localStorage.getItem(DONDE) ?? '{}'); for (const g in elegidos) if (antes[g] === NINGUNA || GRUPOS[g].opciones.some((o) => o.clave === antes[g])) elegidos[g] = antes[g]; if (ECOS[antes.eco]) cuantoEco = antes.eco; } catch { /* sin guardado arranca con la primera de cada uno */ }

let suena = null; let peloteando = null;
const callar = () => { suena?.parar(); suena = null; peloteando?.abort(); peloteando = null; document.querySelectorAll('.suena').forEach((b) => b.classList.remove('suena')); };

/** Una opción sola: la pelota va y viene, el lápiz hace unas rayas, el corazón late y el resto suena una vez. */
async function escuchar(grupo, clave, boton) {
  callar(); boton.classList.add('suena'); const corte = new AbortController(); peloteando = corte; const { signal } = corte; const pausa = (ms) => new Promise((si) => { setTimeout(si, ms); }); const veces = async (n, cada, que) => { for (let i = 0; i < n && !signal.aborted; i++) { que(i); await pausa(cada); } };
  try {
    if (grupo === 'pelota') await veces(8, 430, (i) => tocar(grupo, clave, { tipo: i % 2 ? 'mesa' : 'paleta', fuerza: 0.8 }));
    else if (grupo === 'lapiz') await veces(4, 620, (i) => tocar(grupo, clave, { dura: [0.35, 0.5, 0.3, 0.55][i] }));
    else if (grupo === 'corazon') await veces(5, 850, () => tocar(grupo, clave));
    else if (grupo === 'fondo') { suena = await tocar(grupo, clave, { repite: true }); await pausa(6500); } else { suena = await tocar(grupo, clave); await pausa(suena.dura * 1000); }
  } finally { if (!signal.aborted) callar(); }
}

const LETRAS = ['A', 'B', 'C'];
const enPalabras = () => [...Object.entries(GRUPOS).map(([g, { titulo, opciones }]) => { const i = opciones.findIndex((o) => o.clave === elegidos[g]); return `${titulo}: ${i < 0 ? 'ninguna' : `${LETRAS[i]} (${opciones[i].nombre})`}`; }), `Eco: ${ECOS[cuantoEco][1].toLowerCase()}`].join('\n');
function pintar() {
  for (const b of document.querySelectorAll('[data-elige]')) b.setAttribute('aria-pressed', String(elegidos[b.dataset.grupo] === b.dataset.elige)); for (const b of document.querySelectorAll('[data-eco]')) b.setAttribute('aria-pressed', String(b.dataset.eco === cuantoEco));
  q('.resumen').textContent = enPalabras(); try { localStorage.setItem(DONDE, JSON.stringify({ ...elegidos, eco: cuantoEco })); } catch { /* se elige igual */ }
}

q('.grupos').innerHTML = Object.entries(GRUPOS).map(([g, { titulo, opciones }]) => `<section><h2>${titulo}</h2>${opciones.map((o, i) => `<div class="opcion"><button class="tocar" data-toca="${o.clave}" data-grupo="${g}" aria-label="Escuchar ${LETRAS[i]}, ${o.nombre}"><i></i></button><button class="elegir" data-elige="${o.clave}" data-grupo="${g}"><b>${LETRAS[i]}</b><span>${o.nombre}<small>${o.dice}</small></span></button></div>`).join('')}<button class="ninguna" data-elige="${NINGUNA}" data-grupo="${g}">Ninguna me gusta</button></section>`).join('');
q('.ecos').innerHTML = Object.entries(ECOS).map(([clave, [, nombre]]) => `<button data-eco="${clave}">${nombre}</button>`).join('');
pintar();

document.addEventListener('click', async ({ target }) => {
  const b = target.closest('button'); if (!b) return; arrancar(); eco(ECOS[cuantoEco][0]); const { toca, elige, grupo } = b.dataset;
  if (toca) { if (b.classList.contains('suena')) callar(); else escuchar(grupo, toca, b).catch(() => { q('.pasa').textContent = 'No se pudo cargar ese sonido. Probá recargar la página.'; }); }
  if (elige) { elegidos[grupo] = elige; pintar(); if (elige !== NINGUNA) escuchar(grupo, elige, b.previousElementSibling); }
  if (b.dataset.eco) { cuantoEco = b.dataset.eco; eco(ECOS[cuantoEco][0]); pintar(); }
  if (b.matches('.todo')) {
    if (b.classList.contains('suena')) { callar(); q('.pasa').textContent = ''; return; }
    callar(); b.classList.add('suena'); const corte = new AbortController(); peloteando = corte; const conAlgo = Object.fromEntries(Object.entries(elegidos).map(([g, o]) => [g, o === NINGUNA ? GRUPOS[g].opciones[0].clave : o]));
    try { await peloteo(conAlgo, (que) => { if (!corte.signal.aborted) q('.pasa').textContent = que; }, corte.signal); } finally { if (!corte.signal.aborted) { callar(); q('.pasa').textContent = ''; } }
  }
  if (b.matches('.copiar')) { try { await navigator.clipboard.writeText(enPalabras()); b.textContent = 'Copiado'; } catch { getSelection().selectAllChildren(q('.resumen')); b.textContent = 'Mantené apretado el texto para copiarlo'; } setTimeout(() => { b.textContent = 'Copiar lo que elegí'; }, 2500); }
});
