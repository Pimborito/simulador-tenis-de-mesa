// Los casos para probar los torneos de la laptop. `archivo` es una partida ya jugada (ver armar.mjs); sin él, es una carrera nueva.

export const NICO = { semilla: 3, zona: 'berazategui', estilo: 'atacante', arranque: 'deAdolescente', nombre: 'Nico', familia: 'media', sexo: 'm' };

export const CASOS = [
  { clave: 'temporada', nombre: 'Semana cargada', texto: 'Súper Serie, Regional, TMT y series con tu equipo.', archivo: 'temporada' },
  { clave: 'justo', nombre: 'Con la plata justa', texto: 'A unos torneos llegás, a otros guardando y a uno no.', archivo: 'temporada', saldo: 8000, preparar: ({ usuario }) => { usuario.plantilla.martes.tarde = { tipo: 'clase' }; } },
  { clave: 'nueva', nombre: 'Carrera nueva', texto: 'Todavía jugás solo el TMT.', saldo: 60000 },
  { clave: 'sinPlata', nombre: 'Sin plata', texto: 'No te alcanza para la inscripción.', saldo: 1500 },
  { clave: 'afuera', nombre: 'Un torneo de afuera', texto: 'Esta semana hay un WTT en Buenos Aires.', archivo: 'afuera' },
  { clave: 'anotadoAfuera', nombre: 'Anotado a uno de afuera', texto: 'Ya te anotaste al WTT de Buenos Aires.', archivo: 'afuera', mensajes: [{ tipo: 'anotarseAfuera', id: 'youthContender-9' }] },
  { clave: 'beca', nombre: 'Con la beca de proyección', texto: 'Titular de la Selección; ya usó un viaje de los cuatro.', archivo: 'afuera', saldo: 120000, preparar: ({ usuario, mundo }) => { Object.values(mundo.internacional.seleccion.porAnio[mundo.anio])[0].titulares.push(usuario.id); usuario.becaDeProyeccion = { desde: mundo.anio * 52 + mundo.semana - 12, merito: mundo.anio * 52 + mundo.semana - 12, motivo: 'la final de WTT Youth Contender Río de Janeiro', usados: 1, lejos: 0 }; } },
  { clave: 'acaYAfuera', nombre: 'Acá y afuera', texto: 'Anotado a un WTT y a la Súper Serie la misma semana.', archivo: 'temporada', saldo: 7000000, mensajes: [{ tipo: 'anotarseAfuera', id: 'contender-18' }, { tipo: 'inscribir', clave: 'superSerieTC' }] },
  { clave: 'equipos', nombre: 'La Liga y la Copa', texto: 'En semifinales de la Liga y jugando la Copa, con la edición anterior de las dos.', archivo: 'equipos' },
  { clave: 'argentino', nombre: 'Campeón argentino por equipos', texto: 'En Mis torneos y en el balance: las series del equipo y con quiénes.', archivo: 'argentino' },
  { clave: 'conPlanes', nombre: 'El profe elige el plan', texto: 'Acaba de jugar: en Mis torneos se ve con qué plan salió en cada partido.', archivo: 'temporada', saldo: 7000000, mensajes: [{ tipo: 'elegirPlanTactico', plan: 'profe' }, { tipo: 'inscribir', clave: 'superSerieTC' }, { tipo: 'inscribir', clave: 'tmt:tmt-5026' }, { tipo: 'jugarSemana' }] },
  { clave: 'lesionado', nombre: 'Lesionado, con fecha del equipo', texto: 'Juegan sin él, salvo que elija ir.', archivo: 'temporada', preparar: ({ usuario }) => { usuario.estado.lesion = { zona: 'codo', gravedad: 'media', semanasRestantes: 4, recaida: false }; } },
  { clave: 'lesionGrave', nombre: 'Con una lesión grave', texto: 'Su equipo juega sin él y no puede elegir.', archivo: 'temporada', preparar: ({ usuario }) => { usuario.estado.lesion = { zona: 'hombro', gravedad: 'grave', semanasRestantes: 12, recaida: false }; } },
  { clave: 'dobles', nombre: 'Con pareja de dobles', texto: 'Un Challenger con dobles.', archivo: 'dobles' },
  { clave: 'libre', nombre: 'Semana sin torneos', texto: 'No hay nada para anotarse.', archivo: 'libre' },
  { clave: 'europa', nombre: 'Viviendo en Europa', texto: 'Juega con su equipo de Portugal: la fecha y la tabla de su liga.', archivo: '../../../comun/prueba/partidas/europa' },
  { clave: 'adulto', nombre: 'Seis años de carrera', texto: 'Para ver los rankings, los clubes y los campeones.', archivo: '../../../comun/prueba/partidas/adulto' },
];
