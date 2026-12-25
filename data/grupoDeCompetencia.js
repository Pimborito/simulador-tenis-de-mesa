// El grupo de competencia de cada club (v0.120.0; ver engine/carrera/grupoDeCompetencia.js): los mejores entrenan entre ellos. Es lo que da un club grande a
// quien ya tiene nivel. Vale solo para el jugador del usuario: los del mundo entrenan con el nivel de todo su club.

export const GRUPO_DE_COMPETENCIA = {
  integrantes: 8, // los de mejor nivel del club; entra el que llega al nivel del último
  margenParaSalir: 2, // ya adentro, sale recién cuando queda tantos puntos por debajo del último: una mala racha corta no lo deja afuera
  textos: {
    adentro: 'Entrenás con el grupo de competencia: los {integrantes} mejores del club.',
    afuera: 'Para entrar al grupo de competencia te faltan {puntos} de nivel.',
    entraria: 'Con tu nivel entrarías al grupo de competencia.',
    entraste: 'Te ganaste el lugar: desde ahora entrenás con los {integrantes} mejores de {club}.',
    saliste: 'Los {integrantes} mejores de {club} te sacaron ventaja: volvés a entrenar con el resto del club hasta alcanzarlos.',
  },
};
