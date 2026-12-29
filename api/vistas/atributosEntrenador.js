// Los 9 atributos del entrenador, para su ficha (v0.162.0; pantalla `atributosDelEntrenador`). Solo lectura.

import { ATRIBUTOS_DE_ENTRENADOR, GRUPOS_DE_ATRIBUTOS } from '../../data/atributosDeEntrenador.js';
import { atributoDelEntrenador, nivelSegunAtributos } from '../../engine/entrenador/atributosDelEntrenador.js';

export function vistaDeAtributosDelEntrenador({ entrenador }) {
  return {
    nivel: nivelSegunAtributos(entrenador),
    grupos: Object.entries(GRUPOS_DE_ATRIBUTOS).map(([clave, nombre]) => ({
      clave, nombre,
      atributos: Object.entries(ATRIBUTOS_DE_ENTRENADOR).filter(([, a]) => a.grupo === clave).map(([id, a]) => ({
        clave: id, nombre: a.nombre, valor: Math.round(atributoDelEntrenador(entrenador, id)),
        aprendido: Math.floor(entrenador.atributos?.[id]?.ganado ?? 0), seSube: a.seSube, pesaEn: a.pesaEn,
      })),
    })),
  };
}
