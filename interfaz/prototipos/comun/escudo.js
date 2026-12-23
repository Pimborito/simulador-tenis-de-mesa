// El escudo de Deportivo Berazategui (dibujo de GPT, `identidad.js` de Semana 13) y el nombre con que se muestra cada club en los prototipos.

const COLORES = ['#781535', '#ec4833', '#ffb83c', '#fff1d4'];
const path = (d, c) => `<path d="${d}" fill="${c}"/>`;
const circ = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

function dibujo() {
  const [a, b, c, d] = COLORES;
  const shape='M15 22L64 20L100 5L136 20L185 22V100Q185 159 100 197Q15 159 15 100Z'
  return path(shape,d)+'<g transform="translate(5 5) scale(.95)">'+path(shape,a)+'</g><g transform="translate(10 10) scale(.9)">'+path(shape,c)+'</g><g transform="translate(15 15) scale(.85)">'+path(shape,a)+'</g>'+path('M34 75L162 38L166 66L34 105ZM44 127L164 92L161 101L48 135Z',b)+path('M99 167C44 141 54 104 76 79L78 106C87 91 72 67 106 31C100 66 139 72 124 108Q142 98 139 78C163 125 130 152 99 167Z',a)+path('M99 161C44 135 64 104 70 99Q71 113 83 119C94 100 75 83 103 43C104 75 141 83 118 123Q136 114 141 99C148 133 119 152 99 161Z',c)+path('M99 160Q73 131 104 100Q103 119 118 129Q116 146 99 160Z',b)+circ(100,137,10,d)+circ(47,49,6,c)+circ(151,48,6,c)
}

export const ESCUDO = `<svg viewBox="0 0 200 200" aria-hidden="true">${dibujo()}</svg>`;
export const NOMBRE_DEL_CLUB = { tmr: 'Deportivo Berazategui' };

// Los demás clubes: un escudo provisorio con sus iniciales y dos colores que salen de su id, hasta tener el de cada uno.
const PARES = [['#14615c', '#f0a830'], ['#1c5f8e', '#f7f5ee'], ['#a3421a', '#ffd98a'], ['#4a3a7c', '#f0b7d0'], ['#2c6b3c', '#f7f5ee'], ['#1d2433', '#e8562a'], ['#8f1d3c', '#9fd3e8'], ['#6b4a1f', '#ffe3a8']];
const PALABRAS_SIN_INICIAL = /^(club|social|deportivo|atl[eé]tico|tenis|mesa|de|del|la|el|los|las|y|a|b)$/i;

/** @param {string} id @param {string} nombre */
export function escudoDe(id, nombre) {
  if (id === 'tmr') return ESCUDO;
  const [fondo, detalle] = PARES[[...id].reduce((suma, letra) => suma * 31 + letra.charCodeAt(0), 7) % PARES.length];
  const palabras = nombre.split(/\s+/).filter((p) => !PALABRAS_SIN_INICIAL.test(p));
  const iniciales = (palabras.length > 1 ? palabras.slice(0, 2).map((p) => p[0]).join('') : (palabras[0] ?? nombre).slice(0, 2)).toUpperCase();
  const forma = 'M15 22L64 20L100 5L136 20L185 22V100Q185 159 100 197Q15 159 15 100Z';
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><path d="${forma}" fill="${detalle}"/><path d="${forma}" fill="${fondo}" transform="translate(9 9) scale(.91)"/><path d="M24 128L176 84V112L24 156Z" fill="${detalle}" opacity=".28"/><circle cx="100" cy="164" r="11" fill="${detalle}"/><text x="97" y="126" text-anchor="middle" font-family="b" font-style="italic" font-size="96" fill="${detalle}">${iniciales}</text></svg>`;
}
