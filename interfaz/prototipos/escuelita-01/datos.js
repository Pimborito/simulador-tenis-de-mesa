// De lo que contesta la API a lo que muestra la escuelita. Funciones puras: no tocan la pantalla.

const ESTILOS = { atacante: 'Atacante', allround: 'All-round', defensor: 'Defensor' };
const MANOS = { m: { diestra: 'Diestro', zurda: 'Zurdo' }, f: { diestra: 'Diestra', zurda: 'Zurda' } };

export const comoJuega = ({ estilo, mano, sexo }) => [ESTILOS[estilo] ?? estilo, MANOS[sexo]?.[mano]].filter(Boolean).join(' · ');
export const deLaSemana = (n) => `${n} ${n === 1 ? 'semana' : 'semanas'}`;
export const losDias = (n) => `${n} ${n === 1 ? 'día' : 'días'} por semana`;

/** @param {object} vista la pantalla `escuelita` de la API */
export function escuelitaALaVista({ abierta, dias, abrir, escuelita: e, talento, talentos, anteriores }) {
  const elegidos = dias.find((d) => d.elegido) ?? null;
  return {
    abierta, dias, abrir, talento,
    escuelita: e && { ...e, dias: elegidos.dias, costoSemanal: elegidos.costoSemanal },
    /** Lo que se dibuja en el patio. */
    patio: e && { nombre: e.nombre, chicos: e.chicos, renombre: e.renombre.valor },
    pasaron: { total: e?.pasaron ?? 0, talentos, anteriores },
    avisa: Boolean(talento) || Boolean(e?.sinClases),
  };
}
