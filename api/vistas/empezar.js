// Empezar una vida (v0.116.0): las zonas con sus clubes, la familia que toca y cómo queda la plata en cada club. Los usan `estado.opciones`, el mensaje
// `proximaVida` y la acción `renacer`. Las cuentas están en engine/carrera/dondeEmpieza.js.

import { FAMILIAS } from '../../data/economia.js';
import { EMPEZAR } from '../../data/carrera.js';
import { llenar } from '../../engine/textos.js';
import { zonasParaEmpezar, tamanoDelClub, comoLeQueda, edadParaEmpezar } from '../../engine/carrera/dondeEmpieza.js';
import { pesosEnPantalla } from './comun.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(Math.round(monto)) });
/** Un monto aproximado, para una frase: 25425 → "$ 25.000". */
const enMiles = (monto) => pesosEnPantalla(Math.round(monto / 1000) * 1000);

/** Una familia con su beneficio y su contra. */
export const familiaVista = (clave) => (FAMILIAS[clave] ? { clave, nombre: FAMILIAS[clave].nombre, beneficio: FAMILIAS[clave].beneficio, contra: FAMILIAS[clave].contra } : null);

const clubParaElegir = (club) => {
  const tamano = tamanoDelClub(club);
  return { id: club.id, nombre: club.nombre, identidad: club.identidad ?? null, tamano: { clave: tamano, texto: EMPEZAR.tamanos.find((t) => t.clave === tamano).nombre } };
};

const plataEnElClub = (club, persona) => {
  const { cuota, queda, alcance } = comoLeQueda(club, persona);
  return { cuota: dinero(cuota), queda: dinero(queda), alcance: { clave: alcance, texto: llenar(EMPEZAR.alcance.find((a) => a.clave === alcance).texto, { queda: enMiles(queda) }) } };
};

/** Las zonas que se ofrecen con todos sus clubes; con `persona` (`{ familia, edad, indice }`), cada club dice además la cuota y cómo le queda la plata. */
export const zonasConSusClubes = (mundo, persona = null) => zonasParaEmpezar(mundo).map(({ clave, nombre, clubes }) => ({
  clave, texto: nombre, clubes: clubes.map((club) => ({ ...clubParaElegir(club), ...(persona ? plataEnElClub(club, persona) : {}) })),
}));

/** Lo que le toca a la próxima vida: su familia y las zonas con la plata que le queda en cada club. */
export const vistaDeLaProximaVida = (mundo, { familia, arranque, edad, indice }) => ({
  familia: familiaVista(familia), zonas: zonasConSusClubes(mundo, { familia, edad: edadParaEmpezar(arranque, edad), indice }),
});
