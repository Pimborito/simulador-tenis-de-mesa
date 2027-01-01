// El portarretratos de la familia, que está en la habitación y en la oficina: quiénes salen y cómo se pinta su foto. Aparece solo con pareja o hijos, y abre la repisa de los retratos.
import { conCara, ropaDeFamiliar } from '../../repisa-01/datos.js';
import { retratoDe } from '../persona/persona.js';
import { entrePuntas, foto, lienzo } from './armado.js';

const PAPEL = [253, 246, 226];
const FOTO = { ancho: 570, alto: 690, borde: 34, adentro: 510 };
const PROPORCION_DE_LA_CARA = 620 / 830; // el encuadre `cara` de las figuras

/** De la pantalla `familia` de la API: quiénes son, o `null` si no hay familia. */
export const deLaFamilia = ({ hayFamilia, pareja, hijos }) => (hayFamilia ? [pareja, ...hijos].filter(Boolean) : null);

/** Dónde va cada uno en la foto: los grandes atrás y los chicos adelante, centrados y apoyados abajo. */
function lugares(grandes, chicos) {
  const { ancho, borde, adentro } = FOTO; const piso = borde + adentro;
  const fila = (cuantos, alto, separados, suelo) => Array.from({ length: cuantos }, (_, i) => { const w = alto * PROPORCION_DE_LA_CARA; return [ancho / 2 + (i - (cuantos - 1) / 2) * separados - w / 2, suelo - alto, w, alto]; });
  return [...fila(grandes, 400, 220, chicos ? piso - 80 : piso), ...fila(chicos, 250, Math.min(165, 360 / Math.max(1, chicos - 1)), piso)];
}

/** La foto de todos juntos, en un lienzo con su marco de papel. */
async function fotoDeTodos(grandes, chicos) {
  const caras = await Promise.all([...grandes, ...chicos].map(async (q) => foto(await retratoDe({ aspecto: q.aspecto, sexo: q.sexo, edad: q.edad, ropa: q.ropa }, { encuadre: 'cara' }))));
  const { ancho, alto, borde, adentro } = FOTO; const l = lienzo(ancho, alto); const c = l.getContext('2d');
  c.fillStyle = `rgb(${PAPEL})`; c.fillRect(0, 0, ancho, alto);
  const cielo = c.createLinearGradient(0, borde, 0, borde + adentro); cielo.addColorStop(0, '#5f9ec2'); cielo.addColorStop(1, '#f2d9a4');
  c.fillStyle = cielo; c.fillRect(borde, borde, adentro, adentro);
  c.save(); c.beginPath(); c.rect(borde, borde, adentro, adentro); c.clip(); lugares(grandes.length, chicos.length).forEach((donde, i) => c.drawImage(caras[i], ...donde)); c.restore();
  return l;
}

/** La luz que le llega a la foto del cuadro, medida en su franja blanca de abajo: de 0 a 1 por color. */
function luzDelCuadro(c, [a, b, d, e]) {
  const entre = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const [x, y] = entre(entre(a, b, 0.5), entre(e, d, 0.5), 0.93); const lado = 5; const { data } = c.getImageData(Math.round(x - lado / 2), Math.round(y - lado / 2), lado, lado);
  return PAPEL.map((papel, k) => Math.min(1, data.reduce((suma, v, i) => (i % 4 === k ? suma + v : suma), 0) / (lado * lado) / papel));
}

/**
 * Pinta la foto de la familia entre las puntas del portarretratos, con la luz que ya tenía. Sale uno mismo con los que tienen cara; sin ninguna (todavía no se sabe cómo son), queda la lámina de siempre.
 * @param {CanvasRenderingContext2D} c el cuarto @param {number[][]} puntas
 * @param {{ aspecto: object, sexo: 'm'|'f', edad: number, ropa: [string, string] }} uno @param {object[]} familia de `deLaFamilia`
 */
export async function pintarRetrato(c, puntas, uno, familia) {
  const suyos = familia.filter(conCara).map((p) => ({ ...p, ropa: ropaDeFamiliar(p) })); if (!suyos.length) return;
  const esChico = (q) => q.edad !== undefined && q.edad < 13; const todos = [uno, ...suyos];
  const l = await fotoDeTodos(todos.filter((q) => !esChico(q)), todos.filter(esChico));
  const cl = l.getContext('2d'); cl.globalCompositeOperation = 'multiply'; cl.fillStyle = `rgb(${luzDelCuadro(c, puntas).map((v) => Math.round(v * 255))})`; cl.fillRect(0, 0, l.width, l.height);
  entrePuntas(c, l, puntas);
}
