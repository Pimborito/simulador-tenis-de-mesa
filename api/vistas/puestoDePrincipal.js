// Qué miran los clubes para ofrecerle ser principal (v0.140.0): por cada uno, si hoy lo podría llamar, qué pide y qué le falta, y por qué lo llaman en cada oferta. Solo lee: las
// reglas están en engine/entrenador/ofertas.js y los textos en data/puestoDePrincipal.js.

import { PUESTO_DE_PRINCIPAL, TEXTOS_DE_LO_QUE_PIDEN as T } from '../../data/puestoDePrincipal.js';
import { clubesQueLoMiran, comoVieneTrabajando, loQuePideElClub, semanasQueLeFaltan } from '../../engine/entrenador/ofertas.js';
import { principalDelClub } from '../../engine/entrenador/relacionConElPrincipal.js';
import { llenar } from '../../engine/textos.js';
import { cantidad } from '../formato.js';
import { delClub } from './clubes.js';

const unDecimal = (n) => Math.round(n * 10) / 10;
/** El número suyo, sin que el redondeo lo haga parecer cumplido. */
const loSuyo = ({ clave, tiene }) => (clave === 'relacion' ? Math.floor(tiene) : Math.floor(tiene * 10) / 10);

function requisitoEscrito(r) {
  const { pide, falta } = T[r.clave];
  const sinAlumnos = llenar(T.sinAlumnos, { semanas: cantidad(PUESTO_DE_PRINCIPAL.semanasParaContar, 'semana') });
  return {
    clave: r.clave, texto: llenar(pide, { n: r.pide }), cumple: r.cumple, pide: r.pide, tiene: r.tiene === null ? null : unDecimal(r.tiene),
    falta: r.cumple ? null : r.tiene === null ? sinAlumnos : llenar(falta, { tiene: String(loSuyo(r)).replace('.', ',') }),
  };
}

/** Lo que pide su propio club o cualquier otro, escrito. */
export function loQuePide(partida, club, como = comoVieneTrabajando(partida)) {
  const { tamano, conSuPrincipal, requisitos, cumple } = loQuePideElClub(partida, club, como);
  const principal = conSuPrincipal && principalDelClub(partida.mundo, club.id);
  return {
    tamano: { clave: tamano, nombre: PUESTO_DE_PRINCIPAL.tamanos[tamano].nombre }, cumple, texto: cumple ? T.teLlamaria : T.leFalta, pide: requisitos.map(requisitoEscrito),
    aclaracion: principal ? llenar(T.conSuPrincipal[conSuPrincipal], { principal: principal.nombre }) : null,
  };
}

/** Por qué lo llama el club de una oferta, o null si no hay nada para contar. */
export function porQueTeLlaman(partida, { clubId, rol, fija, conChicos }) {
  if (partida.etapa !== 'entrenador') return null;
  if (rol === 'ayudante') return T.porQueAyudante[fija ? 'fija' : conChicos ? 'conChicos' : 'otra'];
  if (!partida.entrenador.rol) return null;
  const { requisitos } = loQuePideElClub(partida, partida.mundo.clubes.find((c) => c.id === clubId), comoVieneTrabajando(partida));
  const motivos = requisitos.filter((r) => r.cumple).map((r) => (r.clave === 'merito' ? T.meritos[r.merito] : T[r.clave].porQue));
  return motivos.length ? llenar(T.porQueTeLlaman, { motivos: motivos.join(', ').replace(/, ([^,]*)$/, ' y $1') }) : null;
}

/**
 * Pantalla `puestoDePrincipal` (entrenador): qué club lo podría llamar. Primero el suyo y después los demás, de más chico a más grande. Con `disponible: false`, el `motivo` dice por qué.
 */
export function vistaDelPuestoDePrincipal(partida) {
  const { mundo, entrenador, club: propio } = partida;
  if (!entrenador.rol || propio) return { disponible: false, motivo: propio ? 'Tenés tu propio club.' : 'Todavía no trabajás en un club.', tiempo: null, clubes: [] };
  const como = comoVieneTrabajando(partida);
  const semanas = semanasQueLeFaltan(entrenador);
  const suyoPrimero = (a, b) => (b.id === entrenador.clubId) - (a.id === entrenador.clubId) || a.nivel - b.nivel;
  return {
    disponible: true, motivo: null,
    tiempo: { semanasQueFaltan: semanas, texto: semanas ? llenar(T.tiempo[entrenador.rol], { semanas: cantidad(semanas, 'semana') }) : null },
    clubes: clubesQueLoMiran(partida).sort(suyoPrimero).map((club) => {
      const pedido = loQuePide(partida, club, como);
      return { clubId: club.id, ...delClub(partida, club.id), esTuClub: club.id === entrenador.clubId, nivel: Math.round(club.nivel), podriaLlamarte: pedido.cumple && !semanas, ...pedido };
    }),
  };
}
