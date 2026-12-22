// Los casos para probar la pantalla de partido. Cada uno juega de verdad hasta el momento que interesa, contestando solo.

const puntos = ({ marcador: [a, b] = [0, 0] }) => Math.max(a, b);

export const CASOS = [
  { clave: 'nuevo', nombre: 'Partido nuevo', texto: 'Desde la elección del plan.', semilla: 5, hasta: (d) => d.tipo === 'plan' },
  { clave: 'peloteo', nombre: 'En medio de un punto', texto: 'Con el peloteo abierto.', semilla: 5, intervencion: 'todo', hasta: (d) => d.tipo === 'peloteo' && d.situacion.puntoEnCurso.length >= 5 },
  { clave: 'cierre', nombre: 'Final de set', texto: 'Marcador ajustado, punto importante.', semilla: 8, intervencion: 'todo', hasta: (d) => d.situacion.puntoClave && puntos(d.situacion) >= 9 },
  { clave: 'pausa', nombre: 'Último punto del set', texto: 'Para ver la pausa y el ajuste del profe.', semilla: 11, hasta: (d) => d.tipo === 'saque' && puntos(d.situacion) >= 10 },
  { clave: 'visto', nombre: 'Rival ya leído', texto: 'Con lo que le descubriste.', semilla: 3, hasta: (d) => d.situacion.tendenciasDelRival?.length >= 1 },
  { clave: 'zurdo', nombre: 'Jugador zurdo', texto: 'Su derecha queda a la izquierda.', semilla: 3, hasta: (d) => d.tipo === 'recepcion' },
];
