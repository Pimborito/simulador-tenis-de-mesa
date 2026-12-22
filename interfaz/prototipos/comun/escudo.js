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

const NOMBRES_A_LA_VISTA = [['TMR Berazategui', NOMBRE_DEL_CLUB.tmr]];
/** El club del usuario se muestra con el nombre de la interfaz, también cuando es sede de un torneo. */
export const conAlias = (texto) => NOMBRES_A_LA_VISTA.reduce((t, [motor, vista]) => t.replaceAll(motor, vista), texto ?? '');
