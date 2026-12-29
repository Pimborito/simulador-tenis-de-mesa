// Cómo se cuenta un torneo por equipos en pantalla (v0.150.0): la Liga de Equipos y la Copa de Clubes. Lo usa api/vistas/torneosPorEquipos.js.

export const TORNEOS_POR_EQUIPOS = {
  liga: {
    tipo: 'ligaEquipos',
    etapas: { clasificacion: 'Zonas clasificación', campeonato: 'Zonas campeonato', playoff: 'Play-off' },
    motivos: {
      sinLista: 'No estás en la lista de ningún equipo este semestre',
      otraEdicion: 'No estuviste en ningún equipo en esta edición',
      delEntrenador: 'Tu club no tiene equipos en esta edición',
    },
  },
  copa: {
    tipo: 'copaClubes',
    etapas: { etapa1: 'Etapa 1, zonas geográficas', etapa2: 'Etapa 2, zonas A, B y C', reclasificacion: 'Reclasificación', playoff: 'Play-off' },
    motivos: {
      sinLista: 'Tu club no se anotó en la Copa de este año',
      otraEdicion: 'Tu club de ese año no se anotó en la Copa',
      delEntrenador: 'Tu club no se anotó en esta edición',
    },
  },
};

export const TEXTOS_POR_EQUIPOS = {
  sinEdicion: 'Todavía no se jugó ninguna edición',
  motivos: { sinFederacion: 'Para jugarla tenés que estar en FeTeMBA', viveAfuera: 'Vivís en Europa: jugás la liga de allá', concentrado: 'Estás en la concentración de la Selección, en Mirandela' },
  edicion: { liga: '{numero} semestre de {anio}', copa: 'Año {anio}', numeros: { 1: 'Primer', 2: 'Segundo' } },
  estados: { jugada: 'Terminada', enJuego: 'En juego', porJugar: 'Por jugar' },
  /** Hasta dónde llegó un equipo o cómo va. `{llave}` es ' de la Llave A' en la Copa y nada en la Liga. */
  lugar: {
    campeon: 'Campeón{llave}', subcampeon: 'Subcampeón{llave}', tercero: 'Tercero{llave}', cuarto: 'Cuarto{llave}',
    zona: 'Va {puesto}º en la {zona}', sinJugar: 'Está en la {zona}, que todavía no empezó', afueraEnLaZona: 'Terminó {puesto}º en la {zona} y quedó afuera',
    llave: 'Juega {ronda}{llave}', pasaSinJugar: 'Espera rival en el play-off{llave}', reclasifica: 'Reclasifica por un lugar en la Llave {letra}', perdio: 'Perdió en {ronda}{llave}', jugoElPlayoff: 'Jugó el play-off{llave}', primeraEtapa: 'Quedó afuera en la primera etapa',
  },
  rondas: { Final: 'la final', Semifinal: 'la semifinal', 'Cuartos de final': 'los cuartos de final', 'Octavos de final': 'los octavos de final', 'Tercer puesto': 'el partido por el tercer puesto', 'Reclasificación': 'la reclasificación' },
  destinos: { pasa: 'Pasa a la etapa siguiente', zona: 'Va a la Zona {letra}', playoff: 'Va al play-off de la Llave {letra}', reclasifica: 'Reclasifica por un lugar en la Llave {letra}', afuera: 'Queda afuera' },
  proxima: { conRival: '{cuando}, contra {rivales}', sinRival: '{cuando}, con rival a definir' },
  wo: { uno: 'No se presentó {equipo}', ambos: 'No se presentó ninguno' },
};
