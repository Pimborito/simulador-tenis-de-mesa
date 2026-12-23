// Los escudos de los 21 clubes argentinos con que arranca el mundo, por su id. Los diseños los aprobó Román con GPT (`../identidad-clubes/`); acá están pasados a dibujo por código.
// Los tres primeros son los dibujos originales de GPT (`identidad.js` de Semana 13). Cada uno trae el recuadro donde entra: [x, y, lado].

const pieza = (d, color, mas = '') => `<path d="${d}" fill="${color}" ${mas}/>`;
const linea = (d, color, ancho, mas = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${ancho}" ${mas}/>`;
const marco = (d, fondo, color, ancho) => `<path d="${d}" fill="${fondo}" stroke="${color}" stroke-width="${ancho}" stroke-linejoin="miter" stroke-miterlimit="8"/>`;
const circulo = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const aro = (x, y, r, fondo, color, ancho) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fondo}" stroke="${color}" stroke-width="${ancho}"/>`;
const barra = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
const girado = (grados, x, y, dibujo) => `<g transform="rotate(${grados} ${x} ${y})">${dibujo}</g>`;
const ORO = '#e9b23c';

function berazategui() {
  const [bordo, fuego, ambar, crema] = ['#781535', '#ec4833', '#ffb83c', '#fff1d4']; const forma = 'M15 22L64 20L100 5L136 20L185 22V100Q185 159 100 197Q15 159 15 100Z';
  const capa = (corre, escala, color) => `<g transform="translate(${corre} ${corre}) scale(${escala})">${pieza(forma, color)}</g>`;
  return pieza(forma, crema) + capa(5, .95, bordo) + capa(10, .9, ambar) + capa(15, .85, bordo) + pieza('M34 75L162 38L166 66L34 105ZM44 127L164 92L161 101L48 135Z', fuego)
    + pieza('M99 167C44 141 54 104 76 79L78 106C87 91 72 67 106 31C100 66 139 72 124 108Q142 98 139 78C163 125 130 152 99 167Z', bordo) + pieza('M99 161C44 135 64 104 70 99Q71 113 83 119C94 100 75 83 103 43C104 75 141 83 118 123Q136 114 141 99C148 133 119 152 99 161Z', ambar)
    + pieza('M99 160Q73 131 104 100Q103 119 118 129Q116 146 99 160Z', fuego) + circulo(100, 137, 10, crema) + circulo(47, 49, 6, ambar) + circulo(151, 48, 6, ambar);
}
function remanso() {
  const [petroleo, agua, sol, marfil] = ['#074547', '#34d2af', '#ffe6a2', '#fff6d9'];
  return circulo(100, 100, 96, marfil) + circulo(100, 100, 90, petroleo) + circulo(100, 100, 81, agua) + circulo(100, 100, 75, petroleo) + circulo(109, 78, 48, sol) + pieza('M23 105Q54 82 93 103T177 104V124Q141 175 99 168T23 120Z', petroleo)
    + pieza('M52 127Q79 101 112 87L96 76Q83 66 96 53Q106 44 119 51L132 63L154 68L125 74L111 65L129 87Q139 104 123 122Q85 113 52 127Z', marfil) + pieza('M124 60L159 69L129 72Z', agua) + circulo(112, 57, 3.7, petroleo) + pieza('M43 128Q73 96 105 94Q92 115 70 121L114 111L106 119Z', agua)
    + pieza('M36 133Q62 116 101 128T165 119Q150 149 107 138T36 133M56 149Q77 137 104 146T144 147Q130 165 98 155T56 149', agua) + pieza('M44 118L33 77L49 94L52 76L63 101Z', agua);
}
function corteOeste() {
  const [indigo, violeta, lima, nieve] = ['#211d56', '#7762ed', '#cafa53', '#f5f4ff'];
  return pieza('M9 74L111 12L198 38L164 136L78 193L5 151L27 108Z', nieve) + pieza('M16 77L112 19L190 43L158 132L77 186L13 148L34 107Z', indigo) + pieza('M20 147L56 109L149 57L92 49L29 92L36 75L108 29L178 48L154 105L83 161L62 155L124 112L54 142Z', violeta)
    + pieza('M9 100L121 62L87 94L180 62L131 114L111 113L68 147L80 118L32 128L63 110Z', nieve) + pieza('M91 96L154 77L124 102L109 100L82 120L93 106L56 118Z', lima) + pieza('M83 164L155 117L150 129L80 177L58 163Z', lima) + circulo(130, 91, 4, indigo);
}
const horizonte = () => marco('M170 24L297 168L168 321L38 170Z', '#0e1650', '#ff7410', 11) + pieza('M206 136C150 144 102 163 79 187L64 206L78 219C108 181 150 156 206 136ZM203 142C152 164 113 190 84 224L101 243C124 202 160 167 203 142ZM200 147C162 180 133 206 106 249L125 269C135 225 160 182 200 147Z', '#ff7410') + pieza('M214 94L220 117L241 124L220 131L214 154L208 131L188 124L208 117Z', '#ffb813');
const espiral = () => marco('M161 38L273 105V240L161 308L47 240V105Z', '#7f1019', ORO, 11) + pieza('M51 180C66 112 106 84 147 83C194 84 222 118 221 154C220 184 200 203 174 202C196 194 205 174 201 152C195 124 170 106 140 105C104 107 74 134 51 180ZM272 160C262 212 236 242 200 242C164 241 143 214 143 188C144 178 147 172 151 170C148 196 172 222 206 223C238 222 258 196 272 160ZM184 296C132 290 91 252 91 208C92 170 120 146 150 146C168 147 180 154 184 164C172 156 158 155 146 159C124 167 112 186 112 208C112 250 140 282 184 296Z', ORO);
function encuentro() {
  const mitad = (color) => pieza('M35 88Q35 61 62 61H140C180 61 194 95 194 122C194 150 176 170 159 176C168 160 156 150 135 150C90 152 45 200 35 254Z', color);
  return `<rect x="34.500" y="60.500" width="232" height="229" rx="31" fill="#181d2c"/>${mitad('#d0112f')}${girado(180, 150.5, 175, mitad('#19b3aa'))}<rect x="34.500" y="60.500" width="232" height="229" rx="31" fill="none" stroke="#33dccf" stroke-width="8"/>`;
}
const impulso = () => marco('M154 45L286 134L227 291H71L17 134Z', '#2e1657', '#cd8d52', 11) + pieza('M244 111L233 149L104 222L67 267L91 213ZM231 172L219 197L113 236L70 274L104 229ZM218 219L197 246L113 248L74 280L115 238ZM112 252L183 260L151 274Z', '#dc9e62');
function ribera() {
  const rayos = Array.from({ length: 9 }, (_, i) => { const a = i * Math.PI / 8; const [c, s] = [Math.cos(a), Math.sin(a)]; const hasta = Math.min(90, 57 / Math.max(.01, Math.abs(c))); return `M${(193 + 47 * c).toFixed(1)} ${(181 - 47 * s).toFixed(1)}L${(193 + hasta * c).toFixed(1)} ${(181 - hasta * s).toFixed(1)}`; }).join('');
  const ola = (y) => linea(`M134 ${y}C148 ${y - 13} 160 ${y - 11} 173 ${y - 2}S200 ${y + 10} 213 ${y - 1}S238 ${y - 10} 251 ${y}`, '#74a3dc', 14);
  return marco('M193 34L306 67V198Q285 265 192 313Q100 265 78 198V67Z', '#15161b', ORO, 10) + pieza('M83 71L132 56V256Q93 228 83 198ZM252 56L301 71V198Q292 230 252 256Z', '#a81522') + ola(209) + ola(239) + linea(rayos, ORO, 8) + pieza('M154 185A39 39 0 0 1 232 185Z', ORO) + linea('M132 52V258M252 52V258', ORO, 5);
}
function anden() {
  const vias = barra(60, 121, 262, 24, '#74a3dc') + barra(56, 164, 270, 24, '#ffd21f') + barra(60, 208, 262, 24, '#74a3dc');
  const rayos = [0, 45, 90, 135].map((g) => girado(g, 191, 176, linea('M191 114V238', ORO, 7))).join('');
  return circulo(191, 176, 140, '#10264d') + vias + circulo(191, 176, 79, '#10264d') + aro(191, 176, 65, 'none', ORO, 11) + rayos + aro(191, 176, 12, '#10264d', ORO, 9) + aro(191, 176, 139, 'none', ORO, 11);
}
const tejados = () => marco('M132 38H248L319 108V226L244 302H135L59 226V108Z', '#0d4023', ORO, 11) + pieza('M64 171L133 128L196 168L246 144L314 184V224L242 297H137L64 224Z', '#b03520') + barra(158, 124, 20, 32, ORO) + barra(277, 142, 19, 32, ORO)
  + linea('M61 175L133 129L200 171M190 181L246 145L317 188', ORO, 9) + pieza('M110 232L187 184L265 232V270L241 296H138L112 269V232Z', '#b03520') + barra(220, 184, 19, 32, ORO) + linea('M112 268V233L187 186L263 233V270', ORO, 4) + linea('M107 235L187 186L268 235', ORO, 9);
const nexo = () => marco('M50 63H340L195 312Z', '#1d2026', '#f4681e', 11) + circulo(165, 146, 53, '#14a0a4') + circulo(230, 146, 50, '#f4681e') + pieza('M200 106A53 53 0 0 1 200 186A50 50 0 0 1 200 106Z', '#0b5558');
const cumbre = () => marco('M193 60L324 137V288L193 367L62 288V137Z', '#07444c', '#cf7740', 13) + pieza('M130 180L130 224L76 275ZM195 136V190L122 275ZM262 181V224L242 218Z', '#e59a66') + pieza('M130 180L152 222L140 233L130 224ZM195 136L281 275L195 190ZM262 181L312 270L262 224Z', '#bf6732');
const centella = () => marco('M305 34L255 282L144 380L98 350L95 99Z', '#760b24', '#bfc2c8', 11) + pieza('M253 58L200 182L254 163L126 362L178 214L121 232Z', '#ccced4');
function laureles() {
  const hoja = (x, y) => `<g transform="translate(${x} ${y})">${pieza('M0-56C18-35 40-18 40 8C40 35 18 52 4 58L3 77H-3L-4 58C-18 52-40 35-40 8C-40-18-18-35 0-56Z', '#e0ac38')}${linea('M0-26V56M0-2L16-18M0-2L-16-18M0 19L22-3M0 19L-22-3M0 40L20 20M0 40L-20 20', '#0c2a86', 4)}</g>`;
  return marco('M190 52Q240 88 323 85V170Q320 315 191 373Q60 315 56 170V88Q135 91 190 52Z', '#0d2d90', ORO, 11) + hoja(130, 155) + hoja(255, 155) + hoja(191, 252);
}
const barrilete = () => marco('M193 48L339 201L193 375L46 201Z', '#26282e', '#f7701d', 11) + pieza('M190 98V165H119ZM196 98L266 165H196ZM118 171H190V326ZM196 171H267L196 330Z', '#f7701d');
const albor = () => pieza('M194 27V400Q51 316 48 150V67Q143 70 194 27Z', '#650e26') + pieza('M194 27V400Q338 316 341 150V67Q245 70 194 27Z', '#0f2650') + [130, 191, 253].map((y) => barra(100, y, 189, 29, ORO)).join('') + marco('M194 27Q245 70 341 67V150Q338 316 194 400Q51 316 48 150V67Q143 70 194 27Z', 'none', ORO, 11);
const faro = () => marco('M193 31L339 71L322 277L194 398L67 277L46 71Z', '#08188c', '#f8b90a', 11) + pieza('M166 88H222L195 352ZM96 145L137 126L195 352ZM252 126L292 145L195 352ZM61 208L87 189L195 352ZM301 189L327 208L195 352Z', '#fdc010');
function trama() {
  // la cinta que se pliega y pasa por debajo de sí misma; cada tramo, del que queda más abajo al que queda más arriba
  const tramos = [
    ['M481 328L528 353V416L481 390Z', '#74777f'], ['M466 440V493L415 473Z', '#74777f'], ['M167 435L228 402V466Z', '#74777f'], ['M217 300L300 262L217 325Z', '#74777f'],
    ['M420 238L481 272V385L420 412Z', '#d3d5d9'], ['M217 258L337 190L420 238V316L330 262L217 322Z', '#e4e5e9'], ['M227 380L292 345V446L384 502L322 535L227 485Z', '#cfd1d6'],
    ['M528 353V416L432 471L362 437Z', '#e9eaed'], ['M330 262L384 293L228 386L167 435V353Z', '#f0f1f3'], ['M290 403L466 493L415 530L290 460Z', '#dcdde1'],
  ];
  const sombras = 'M384 256L420 276V316L362 281ZM420 372L481 341V385L420 412ZM227 386L287 351V376L227 412ZM400 455L432 471L380 446L362 437L385 425ZM290 460L330 484L320 486L287 468Z';
  return marco('M155 47.5Q187 15.5 219 47.5L347.5 176Q379.5 208 347.5 240L219 368.5Q187 400.5 155 368.5L26.5 240Q-5.5 208 26.5 176Z', '#920e25', '#bcbec4', 11)
    + `<g transform="translate(-16.6 -11.7) scale(.597)" stroke="#4c4f57" stroke-width="3" stroke-linejoin="round">${tramos.map(([d, color]) => pieza(d, color)).join('')}</g><g transform="translate(-16.6 -11.7) scale(.597)">${pieza(sombras, '#5b5e66', 'opacity=".45"')}</g>`;
}
const puente = () => marco('M22 78Q20 53 47 48Q190 24 335 48Q358 53 357 80Q344 206 211 374Q190 398 170 374Q38 208 22 100Z', '#262930', '#f7ae1e', 12) + linea('M38 167Q190 119 342 167', '#f7ae1e', 11) + pieza('M80 232L86 218Q134 149 190 149Q246 149 294 218L300 232H276Q240 168 190 168Q140 168 104 232Z', '#f7ae1e') + [[72, 158, 13, 66], [104, 148, 13, 40], [264, 148, 13, 40], [295, 158, 13, 66]].map((b) => barra(...b, '#f7ae1e')).join('');
function pasaje() {
  const [cobre, verde, sombra, oro] = ['#d0693a', '#0a4527', '#062a2d', '#f0a624']; const forma = 'M6 162A145 145 0 0 1 296 162V375A91 91 0 0 1 205 466H97A91 91 0 0 1 6 375Z';
  const espejo = (dibujo) => dibujo + `<g transform="translate(302 0) scale(-1 1)">${dibujo}</g>`;
  return pieza(forma, verde) + pieza('M74 420V200A77 77 0 0 1 228 200V420Z', sombra) + pieza('M104 330V250A47 47 0 0 1 198 250V330H178V268A27 27 0 0 0 124 268V330Z', '#12593a') + espejo(pieza('M12 372L66 346L128 318V336L41 441Q10 415 12 372Z', sombra)) + pieza('M133 324V289A18 18 0 0 1 169 289V324Z', '#ffc046')
    + pieza('M131 322H171L262 440Q244 460 205 460H97Q58 460 40 440Z', '#1a6b52') + espejo(barra(28, 198, 49, 12, oro) + barra(32, 214, 41, 13, oro) + barra(37, 231, 34, 126, oro) + barra(64, 340, 7, 70, oro)) + pieza('M38 199A113 113 0 0 1 264 199H228A77 77 0 0 0 74 199Z', oro) + marco(forma, 'none', cobre, 15);
}
function senderos() {
  const [coral, arena] = ['#e86c58', '#cba35a'];
  return circulo(234, 242, 212, '#0b264f') + pieza('M238 38L260 112V366L237 447L215 366V112Z', coral) + pieza('M404 128L420 160L70 356L52 326Z', coral) + pieza('M70 126L238 224V268L52 158ZM238 224L418 324L400 356L238 268Z', arena) + linea('M238 224V268', '#0b264f', 2) + aro(234, 242, 211, 'none', arena, 15);
}

/** El dibujo de cada escudo y su recuadro. */
const DISENIOS = {
  tmr: [berazategui, 0, 0, 200], gtm: [remanso, 0, 0, 200], studio: [corteOeste, 0, 0, 200], astros: [horizonte, 9, 14, 318], spin: [espiral, 14, 27, 292], tomodachi: [encuentro, 22, 46, 257], fenix: [impulso, 4, 24, 296], river: [ribera, 42, 24, 300],
  ferro: [anden, 41, 26, 300], 'jorge-newbery': [tejados, 49, 30, 280], nikkei: [nexo, 34, 32, 320], 'banco-nacion': [cumbre, 25, 45, 336], 'la-legion': [centella, 17, 22, 372], atlanta: [laureles, 17, 41, 344], porteno: [barrilete, 12, 30, 362], 'san-lorenzo': [albor, -2, 18, 392],
  'bar-nte': [faro, -1, 21, 388], aguero: [trama, 0, 21, 374], yabrudense: [puente, 0, 21, 380], alvear: [pasaje, -84, 7, 470], versailles: [senderos, 12, 20, 444],
};
export const ESCUDOS = Object.fromEntries(Object.entries(DISENIOS).map(([id, [dibujo, x, y, lado]]) => [id, `<svg viewBox="${x} ${y} ${lado} ${lado}" aria-hidden="true">${dibujo()}</svg>`]));
