// Borrador quieto de crear al jugador: muestra los dos pasos con una jugadora de ejemplo y no elige nada. `?paso=2` muestra el segundo.
import { escudoDe } from '../comun/escudo.js';

const paso = new URLSearchParams(location.search).get('paso') === '2' ? 2 : 1;
const JUGADORA = { nombre: 'Valentina Echeverría', clubId: 'tmr', club: 'Club Deportivo Berazategui' };

const foto = (pieza, i, texto, elegida) => `<button class="copia${elegida ? ' elegida' : ''}"><img src="imagenes/${pieza}-${i}.webp" alt=""><span>${texto}</span></button>`;
const fotos = (pieza, textos, elegida) => textos.map((t, i) => foto(pieza, i, t, i === elegida)).join('');
const PIELES = ['ffd9b8', 'ffc18d', 'e89a60', 'd17d4c', 'b36540', '7a4029'];
const GRUPOS = [
  { clave: 'pelo', texto: 'Pelo', piezas: fotos('pelo', ['Puntas', 'Rodete', 'Rulos', 'Canas', 'Copete', 'Cola'], 1) },
  { clave: 'cuerpo', texto: 'Cuerpo', piezas: fotos('cuerpo', ['Delgado', 'Normal', 'Atlético', 'Robusto'], 1) },
  { clave: 'cara', texto: 'Cara', piezas: fotos('cara', ['Fina', 'Media', 'Ancha'], 1) },
  { clave: 'piel', texto: 'Piel', piezas: PIELES.map((c, i) => `<button class="tono${i === 1 ? ' elegida' : ''}" style="--tono: #${c}" aria-label="Tono ${i + 1}"></button>`).join('') },
  { clave: 'anteojos', texto: 'Anteojos', piezas: fotos('anteojos', ['Sin', 'Con'], 0) },
];

const carnet = `<section class="carnet"><header>${paso === 1 ? '' : escudoDe(JUGADORA.clubId, JUGADORA.club)}<div><small>Carnet de jugadora</small><b>${paso === 1 ? 'Una Vida de Mesa' : JUGADORA.club}</b></div></header>
  <div class="retrato"><img src="imagenes/${paso === 1 ? 'jugadora' : 'foto'}.webp" alt=""></div>
  ${paso === 1 ? '<div class="sexo"><button>Varón</button><button class="elegida">Mujer</button></div>' : `<div class="datos"><h2>${JUGADORA.nombre}</h2><p>15 años</p><p>All-round</p><p>Berazategui</p></div>`}</section>`;
const comoEs = `<section class="copias"><nav>${GRUPOS.map((g, i) => `<button${i ? '' : ' class="elegida"'}>${g.texto}</button>`).join('')}</nav>
  ${GRUPOS.map((g) => `<div class="grupo" data-grupo="${g.clave}"><h3>${g.texto}</h3><div>${g.piezas}</div></div>`).join('')}</section>`;

const opcion = ([texto, detalle], elegida) => `<button class="opcion${elegida ? ' elegida' : ''}"><b>${texto}</b><small>${detalle}</small></button>`;
const pregunta = (texto, opciones, elegida) => `<div class="pregunta"><h3>${texto}</h3><div>${opciones.map((o, i) => opcion(o, i === elegida)).join('')}</div></div>`;
const quienEs = `<section class="planilla"><h2>Planilla de inscripción</h2>
  <div class="renglones"><label><span>Nombre y apellido</span><b>${JUGADORA.nombre}</b></label><label><span>Zona</span><b>Berazategui <i>▾</i></b><small>Arranca en el ${JUGADORA.club}</small></label></div>
  ${pregunta('Cómo empieza', [['De chica, 10 años', 'El camino más largo y el techo más alto'], ['De adolescente, 15 años', 'Aprende rápido, con un techo algo más bajo'], ['De grande, 20 o más', 'Sabe jugar un poco, pero tiene menos por crecer']], 1)}
  ${pregunta('Estilo', [['Atacante', 'Busca definir el punto'], ['All-round', 'Hace de todo un poco'], ['Defensor', 'Devuelve hasta que el otro falle']], 1)}
  ${pregunta('Familia', [['Con lo justo', 'Cada viaje cuesta'], ['Clase media', 'Ayuda con lo de todos los días'], ['Buena situación', 'La plata casi no preocupa']], 1)}</section>`;

document.body.dataset.paso = paso;
document.querySelector('main').innerHTML = `<h1>${paso === 1 ? '¿Cómo es?' : '¿Quién es?'}</h1>${carnet}${paso === 1 ? comoEs : quienEs}
  <footer><button class="chico">Volver</button><button class="chico">Al azar</button><button class="oro">${paso === 1 ? 'Seguir' : 'Empezar'}</button></footer>`;
