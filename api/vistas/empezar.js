// Empezar una vida (v0.116.0): las zonas con sus clubes, la familia que toca y cómo queda la plata en cada club. Los usan `estado.opciones`, el mensaje
// `proximaVida` y la acción `renacer`. Las cuentas están en engine/carrera/dondeEmpieza.js.

import { FAMILIAS } from '../../data/economia.js';
import { DE_AYUDANTE, EMPEZAR } from '../../data/carrera.js';
import { RITMOS } from '../../data/estudioYTrabajo.js';
import { llenar } from '../../engine/textos.js';
import { zonasParaEmpezar, tamanoDelClub, comoLeQueda, edadParaEmpezar, trabajoAlEmpezar, ahorrosParaEmpezar } from '../../engine/carrera/dondeEmpieza.js';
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

const textoDelAlcance = (clave, trabajo = 'nada') => {
  const { texto, trabajando = texto } = EMPEZAR.alcance.find((a) => a.clave === clave);
  return trabajo === 'nada' ? texto : trabajando;
};

const plataEnElClub = (club, persona) => {
  const { cuota, queda, alcance } = comoLeQueda(club, persona);
  return { cuota: dinero(cuota), queda: dinero(queda), alcance: { clave: alcance, texto: llenar(textoDelAlcance(alcance, persona.trabajo), { queda: enMiles(queda) }) } };
};

/** Las zonas que se ofrecen con todos sus clubes; con `persona` (`{ familia, edad, trabajo, indice }`), cada club dice además la cuota y cómo le queda la plata. */
export const zonasConSusClubes = (mundo, persona = null) => zonasParaEmpezar(mundo).map(({ clave, nombre, clubes }) => ({
  clave, texto: nombre, clubes: clubes.map((club) => ({ ...clubParaElegir(club), ...(persona ? plataEnElClub(club, persona) : {}) })),
}));

/** Lo que le toca a la próxima vida: su familia, con qué empieza (de grande, un trabajo y algo ahorrado) y las zonas con la plata que le queda en cada club. */
export function vistaDeLaProximaVida(mundo, { familia, arranque, edad, pasado, indice = 1 }) {
  const trabajo = trabajoAlEmpezar(arranque, edad);
  return {
    familia: familiaVista(familia), trabajo: trabajo === 'nada' ? null : { clave: trabajo, texto: RITMOS[trabajo].trabajo }, ahorros: dinero(ahorrosParaEmpezar(arranque, pasado) * indice),
    // De ayudante no hay cuota de jugador que comparar.
    zonas: zonasConSusClubes(mundo, arranque === DE_AYUDANTE.arranque ? null : { familia, edad: edadParaEmpezar(arranque, edad), trabajo, indice }),
  };
}
