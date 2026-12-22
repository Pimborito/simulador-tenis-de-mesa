// Los turnos de entrenamiento de cada club (v0.75): en la realidad pocos clubes abren todos los días; cada uno tiene los suyos, de 3 a 6 por
// semana. Valen solo para el usuario: restringen cuándo puede poner `club` en su plantilla. Los jugadores del mundo siguen con su semana
// tipo (`plantillaTipica`), así que el balance del mundo no cambia. Los turnos de un club salen de su id (no se guardan, no cambian con los
// años); el dueño de un club propio puede elegir los suyos (`club.turnos`).

export const TURNOS = {
  minimo: 3, // ningún club ofrece menos
  maximo: 7, // lo más que puede abrir un club propio
  institucionales: { base: 5, variacion: 2 }, // los clubes institucionales abren 5 o 6 turnos
  privados: { base: 3, variacion: 3 }, // los demás, 3, 4 o 5
  // Los turnos de un club son los primeros de uno de estos órdenes, según su id. Franjas de la plantilla: manana, tarde y noche.
  ordenes: [
    [['lunes', 'tarde'], ['miercoles', 'tarde'], ['viernes', 'tarde'], ['martes', 'tarde'], ['jueves', 'tarde'], ['sabado', 'manana'], ['sabado', 'tarde']],
    [['martes', 'tarde'], ['jueves', 'tarde'], ['sabado', 'manana'], ['lunes', 'tarde'], ['miercoles', 'tarde'], ['viernes', 'tarde'], ['sabado', 'tarde']],
    [['lunes', 'tarde'], ['miercoles', 'tarde'], ['jueves', 'noche'], ['martes', 'tarde'], ['viernes', 'tarde'], ['sabado', 'manana'], ['domingo', 'manana']],
    [['martes', 'noche'], ['jueves', 'noche'], ['sabado', 'manana'], ['lunes', 'tarde'], ['miercoles', 'tarde'], ['viernes', 'tarde'], ['sabado', 'tarde']],
  ],
  // Lo que se entrena por cuenta propia cuando se pone `club` fuera de turno: sesión sin compañero, con ejercicios por defecto.
  ejerciciosFueraDeTurno: ['multibolaDerecha', 'multibolaReves'],
};
