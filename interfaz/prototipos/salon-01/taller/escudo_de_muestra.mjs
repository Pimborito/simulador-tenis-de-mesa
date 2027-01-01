// El escudo del club de las imágenes de muestra, armado con las mismas piezas que usa el juego.
//     node escudo_de_muestra.mjs <carpeta>   → <carpeta>/escudo.svg
import { writeFileSync } from 'node:fs';
import { escudoArmado, FORMAS, FONDOS } from '../../comun/identidad/escudo.js';
const svg = escudoArmado({ forma: Object.keys(FORMAS)[0], fondo: Object.keys(FONDOS)[1], dibujo: 'paleta', colores: ['bordo', 'ambar', 'marfil'] });
writeFileSync(`${process.argv[2]}/escudo.svg`, svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" '));
