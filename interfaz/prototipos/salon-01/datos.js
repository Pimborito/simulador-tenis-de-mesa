// De lo que contesta la API a lo que muestra el salón: qué tiene cada lugar, lo que se puede hacer y lo que ya quedó anotado para la semana. Funciones puras.
// Qué pieza se dibuja en cada caso está en `piezas.js`.

/** Cada lugar del salón: la mejora del motor que le toca y cómo se lo nombra. `zona` es su nombre en las medidas del dibujo. */
export const LUGARES = [
  { zona: 'vestuario', id: 'vestuario', corto: 'Vestuario', que: 'Lockers, duchas y un banco para cambiarse.' },
  { zona: 'video', id: 'salaDeVideo', corto: 'Video', que: 'Una pantalla para mirar partidos y analizarlos.' },
  { zona: 'cantina', id: 'cantina', corto: 'Cantina', que: 'El mostrador y las mesas: donde se queda la gente.' },
  { zona: 'visitantes', id: 'salaDeVisitantes', corto: 'Visitantes', que: 'Un lugar para los que vienen de afuera.' },
  { zona: 'kine', id: 'salaDeKinesiologia', corto: 'Kinesio', que: 'La camilla y los aparatos para recuperarse.' },
  { zona: 'gimnasio', id: 'gimnasio', corto: 'Gimnasio', que: 'Pesas, bicicleta y espejo para la parte física.' },
  { zona: 'lanzabolas', id: 'lanzabolas', corto: 'Lanzabolas', que: 'La máquina que tira pelotas, con su mesa aparte.' },
  { zona: 'piso', id: 'pisoYLuces', corto: 'Piso y luces', que: 'Goma deportiva, paredes pintadas y luces nuevas en todo el salón.' },
  { zona: 'calle', id: 'estacionamiento', corto: 'Estacionamiento', que: 'Asfalto adelante, para el que llega en auto.' },
];
const DE_LA_MEJORA = Object.fromEntries(LUGARES.map((l) => [l.id, l]));

/** Con menos que esto (en %) se ve que hay que renovar. */
const GASTADO = 60;
const CATEGORIAS = { tecnico: 'técnica', fisico: 'físico', mental: 'cabeza' };

/** Lo que hace una mejora, escrito. */
function loQueDa({ atractivo, ingresoPorSocio, calidad, videos, kinesiologia }) {
  return [
    atractivo ? 'Atrae más socios' : null,
    ingresoPorSocio ? `Deja ${ingresoPorSocio.texto} por socio cada semana` : null,
    ...Object.entries(calidad ?? {}).map(([cual, cuanto]) => `Los entrenamientos de ${CATEGORIAS[cual]} rinden un ${cuanto} % más`),
    videos ? `Los análisis de video rinden un ${videos} % más` : null,
    kinesiologia ? `El kinesiólogo del club recupera un ${kinesiologia.progreso} % más y protege ${kinesiologia.proteccion === 1 ? 'una semana más' : `${kinesiologia.proteccion} semanas más`}` : null,
  ].filter(Boolean);
}

/** Lo que ya está anotado para esta semana, con lo que falte en cero. */
function anotados(club) {
  const p = club.decisionesPuestas ?? {};
  return { mesas: p.mesas ?? 0, mesasDeTorneo: p.mesasDeTorneo ?? 0, venderMesas: p.venderMesas ?? 0, renovarMesas: Boolean(p.renovarMesas), mejorar: p.mejorar ?? [], renovarMejoras: p.renovarMejoras ?? [], venderMejoras: p.venderMejoras ?? [], financiar: Boolean(p.financiar) };
}

/** Lo que va a pedirle a la caja todo lo anotado. */
function loQueSaldra({ local }, puestas) {
  const precio = Object.fromEntries(local.catalogo.map((m) => [m.id, m.costo.valor])); const puesta = Object.fromEntries(local.mejoras.map((m) => [m.id, m.costoDeRenovar.valor]));
  return puestas.mesas * local.costoPorMesa.valor + puestas.mesasDeTorneo * local.costoDeSubirATorneo.valor + (puestas.renovarMesas ? local.costoDeRenovarMesas.valor : 0)
    + puestas.mejorar.reduce((s, id) => s + precio[id], 0) + puestas.renovarMejoras.reduce((s, id) => s + (puesta[id] ?? 0), 0);
}

/** Por qué no se puede anotar ahora una mejora: lo que dice el motor y lo que ya se anotó esta semana. */
function motivo(local, m, puestas) {
  if (m.motivoDeNo) return m.motivoDeNo;
  const otras = puestas.mejorar.filter((id) => id !== m.id).map((id) => local.catalogo.find((c) => c.id === id));
  if (local.mejoras.length + local.obras.filter((o) => o.clave !== 'centroDeAltoRendimiento').length + otras.length >= local.topeDeMejoras) return `El local aguanta ${local.topeDeMejoras} mejoras con ${local.mesas} mesas`;
  if (m.obraGrande && otras.some((o) => o.obraGrande)) return 'Ya anotaste una obra grande: va de a una';
  return null;
}

/** Un lugar con todo lo suyo. `estado`: libre, anotada, obra o puesta. */
function lugarALaVista(local, lugar, puestas) {
  const m = local.catalogo.find((c) => c.id === lugar.id); const puesta = local.mejoras.find((c) => c.id === lugar.id) ?? null; const obra = local.obras.find((o) => o.clave === lugar.id) ?? null;
  const estado = puesta ? 'puesta' : obra ? 'obra' : puestas.mejorar.includes(lugar.id) ? 'anotada' : 'libre';
  return {
    ...lugar, nombre: m.nombre, estado, da: loQueDa(m.efectos), costo: m.costo.valor, mantenimiento: m.mantenimiento.valor, semanas: m.semanas, obraGrande: m.obraGrande, mesasMinimas: m.mesasMinimas,
    motivo: estado === 'libre' ? motivo(local, m, puestas) : null, quedan: obra?.quedan ?? null,
    condicion: puesta?.condicion ?? 100, gastada: Boolean(puesta) && puesta.condicion < GASTADO,
    costoDeRenovar: puesta?.costoDeRenovar.valor ?? 0, recupero: puesta?.recupero.valor ?? 0,
    renovar: puestas.renovarMejoras.includes(lugar.id), vender: puestas.venderMejoras.includes(lugar.id),
  };
}

function mesasALaVista(club, puestas) {
  const { local, socios } = club; const v = local.venta;
  return {
    hay: local.mesas, deTorneo: local.mesasDeTorneo, comunes: local.mesasComunes, maximo: local.maximoDeMesas, cupo: club.cupoDeSocios, socios: socios.cantidad,
    costo: local.costoPorMesa.valor, costoDeTorneo: local.costoDeSubirATorneo.valor, otra: local.otraMesa.texto,
    condicion: local.condicionDeMesas, gastadas: local.condicionDeMesas < GASTADO, costoDeRenovar: local.costoDeRenovarMesas.valor,
    sePuedenVender: v.mesasQueSePuedenVender, recupero: v.recuperoPorMesaComun.valor, seIrian: puestas.venderMesas ? v.sociosQueSeIrian[puestas.venderMesas - 1] ?? 0 : v.sociosQueSeIrian[0] ?? 0,
    anotadas: { mesas: puestas.mesas, torneo: puestas.mesasDeTorneo, vender: puestas.venderMesas, renovar: puestas.renovarMesas },
  };
}

/** El centro de alto rendimiento: sin abrir, en obra o abierto. */
const centroALaVista = (centro) => ({ ...centro, estado: centro.abierto ? 'puesta' : centro.enObra ? 'obra' : 'libre' });

/**
 * Todo lo que se ve en el salón.
 * @param {{ club: object, inicio: object, centro: object }} op lo que contestan las pantallas `club`, `inicio` y `altoRendimiento`
 */
export function salonALaVista({ club, inicio, centro }) {
  const puestas = anotados(club); const { local, caja } = club;
  const saldra = loQueSaldra(club, puestas);
  return {
    lugares: LUGARES.map((l) => lugarALaVista(local, l, puestas)),
    mesas: mesasALaVista(club, puestas),
    centro: centroALaVista(centro),
    plata: { saldo: caja.saldo.valor, saldra, falta: Math.max(0, saldra - Math.max(0, caja.saldo.valor)), maximo: caja.maximoDePrestamo.valor, financiar: puestas.financiar },
    acciones: club.gestionGastaAcciones ? { quedan: inicio.acciones.quedan, noEntran: inicio.acciones.noEntran } : null,
    tope: local.topeDeMejoras, puestasEnTotal: local.mejoras.length, mejorasEnObra: local.obras.filter((o) => o.clave !== 'centroDeAltoRendimiento' && local.catalogo.some((c) => c.id === o.clave)).length, avisoDeObra: local.avisoDeObra, mantenimiento: local.mantenimientoPorSemana.valor,
    seVende: club.decisionesPuestas?.salir ?? null,
    de: DE_LA_MEJORA,
  };
}
