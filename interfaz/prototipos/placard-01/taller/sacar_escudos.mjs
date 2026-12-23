// Deja en esta carpeta el escudo de cada club como s-<id>.svg, para los estampados y el parche del bolso: node sacar_escudos.mjs
import { writeFileSync } from 'node:fs';
import { ESCUDOS } from '../../comun/escudos.js';

const suelto = (svg) => svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
for (const [id, svg] of Object.entries(ESCUDOS)) writeFileSync(`s-${id}.svg`, suelto(svg));
writeFileSync('s-neutra.svg', suelto('<svg viewBox="0 0 200 200"></svg>')); // sin escudo: lo pone la página
