// Los 9 atributos del entrenador, para su ficha (v0.162.0; pantalla `atributosDelEntrenador`). Solo lectura.

import { pesosEnPantalla } from './comun.js';
import { ATRIBUTOS_DE_ENTRENADOR, GRUPOS_DE_ATRIBUTOS, TIPOS_DE_ENTRENADOR } from '../../data/atributosDeEntrenador.js';
import { atributoDelEntrenador, nivelSegunAtributos, tipoDelEntrenador, tipoNatural, topeDelAtributo } from '../../engine/entrenador/atributosDelEntrenador.js';

const dinero = (monto) => ({ valor: Math.round(monto), texto: pesosEnPantalla(monto) });

export function vistaDeAtributosDelEntrenador(partida) {
  const { entrenador } = partida;
  return {
    nivel: nivelSegunAtributos(entrenador),
    tipo: {
      clave: tipoDelEntrenador(entrenador), nombre: TIPOS_DE_ENTRENADOR[tipoDelEntrenador(entrenador)].nombre[entrenador.sexo === 'f' ? 'f' : 'm'],
      natural: tipoDelEntrenador(entrenador) === tipoNatural(entrenador), elegido: Boolean(entrenador.tipo),
    },
    grupos: Object.entries(GRUPOS_DE_ATRIBUTOS).map(([clave, nombre]) => ({
      clave, nombre,
      atributos: Object.entries(ATRIBUTOS_DE_ENTRENADOR).filter(([, a]) => a.grupo === clave).map(([id, a]) => ({
        clave: id, nombre: a.nombre, valor: Math.round(atributoDelEntrenador(entrenador, id)), tope: Math.round(topeDelAtributo(entrenador, id)),
        aprendido: Math.floor(entrenador.atributos?.[id]?.ganado ?? 0), seSube: a.seSube, pesaEn: a.pesaEn,
      })),
    })),
  };
}
