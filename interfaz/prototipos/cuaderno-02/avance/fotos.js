// Las fotos de la semana: cuál queda de cada día y su recorte, listo antes de que se vea. Una por día, sin repetir mientras haya otra, y primero lo que menos veces hizo en la semana.

import { bajarFotos } from '../../comun/pantalla/fotos.js';
import { LAMINAS } from '../../cuaderno-01/dibujos.js';

const [DERECHA, SAQUE, REVES, TACTICA] = [0, 1, 2, 3].map((n) => ['golpes', n]);
const CON_EL_PROFE = ['gestos', 3];
/** La foto del entrenamiento en el club sale de lo que más trabajó. */
const DEL_ATRIBUTO = { derecha: DERECHA, saque: SAQUE, recepcion: SAQUE, reves: REVES, bloqueo: REVES, defensa: REVES, lecturaTactica: TACTICA, cabeza: TACTICA };
/** Las otras fotos que también cuentan una actividad. */
const TAMBIEN = { club: [CON_EL_PROFE, DERECHA, REVES, SAQUE, ['deporte', 1], TACTICA], porCuenta: [SAQUE, DERECHA, REVES], videojuegos: [['ocio', 2]], fisico: [['gestos', 0]] };

const actividadDe = ({ actividad }) => actividad.hobby ?? actividad.tipo;
const mismo = (lamina) => lamina.join();

function laminasDe(franja, sesiones) {
  const clave = actividadDe(franja); const sesion = sesiones.find((s) => s.franja === franja.franja);
  const [mejor] = [...(sesion?.ganancias ?? [])].sort((a, b) => b.valor - a.valor);
  return [clave === 'club' ? DEL_ATRIBUTO[mejor?.atributo] : LAMINAS[clave]?.slice(0, 2), ...(TAMBIEN[clave] ?? [])].filter(Boolean);
}

/** @returns {Array<{ lamina: Array, texto: string } | null>} una por día; `null` si ese día no hizo nada con foto */
export function fotosDeLaSemana(dias) {
  const veces = new Map(); for (const f of dias.flatMap((d) => d.franjas)) veces.set(actividadDe(f), (veces.get(actividadDe(f)) ?? 0) + 1);
  const usadas = new Set();
  return dias.map((d) => {
    const hechas = d.franjas.map((f) => ({ f, laminas: laminasDe(f, d.sesiones) })).filter((x) => x.laminas.length).sort((a, b) => veces.get(actividadDe(a.f)) - veces.get(actividadDe(b.f)));
    if (!hechas.length) return null;
    const nuevas = hechas.map((x) => ({ ...x, lamina: x.laminas.find((l) => !usadas.has(mismo(l))) })).filter((x) => x.lamina);
    const { f, lamina } = nuevas[0] ?? { f: hechas[0].f, lamina: hechas[0].laminas[0] };
    usadas.add(mismo(lamina)); return { lamina, texto: `${d.nombre} · ${f.texto}` };
  });
}

// Los recortes ---------------------------------------------------------------------------------------------------------------------

const ANCHOS = { grande: 768, chica: 240 };
const RECORTE = 0.004; // el borde de cada cuadrante, que en la lámina toca al de al lado
const abiertas = []; // retenidas: si no, el navegador las suelta y vuelven a aparecer en blanco
const laminas = new Map(); const recortes = new Map(); const listos = new Map();
const rutaDe = (archivo) => new URL(`../../semana-13/interfaz/inicio/${archivo}.webp`, import.meta.url).href;
const TODAS = new Map([...Object.values(LAMINAS).map((l) => l.slice(0, 2)), ...Object.values(TAMBIEN).flat(), ...Object.values(DEL_ATRIBUTO)].map((l) => [mismo(l), l]));
/** Las láminas de donde salen los recortes. */
export const archivosDeLasFotos = () => [...new Set([...TODAS.values()].map(([archivo]) => rutaDe(archivo)))];
const lamina = (archivo) => {
  if (!laminas.has(archivo)) laminas.set(archivo, fetch(rutaDe(archivo)).then((r) => { if (!r.ok) throw new Error(`No está la foto ${archivo}`); return r.blob(); }).then(createImageBitmap).catch((e) => { laminas.delete(archivo); throw e; }));
  return laminas.get(archivo);
};
/** Abrir y achicar se hace fuera del hilo de la pantalla: con `drawImage` sobre la foto entera, el celular se trababa. */
async function recortar([archivo, cuadrante]) {
  const i = await lamina(archivo); const entera = cuadrante === null || cuadrante === undefined; const [w, h] = entera ? [i.width, i.height] : [i.width / 2, i.height / 2];
  const [x, y] = entera ? [0, 0] : [(cuadrante % 2) * w, (cuadrante > 1) * h]; const [bx, by] = [w * RECORTE, h * RECORTE];
  return Object.fromEntries(await Promise.all(Object.entries(ANCHOS).map(async ([cual, ancho]) => {
    const alto = Math.round(ancho * 2 / 3); const chico = await createImageBitmap(i, Math.round(x + bx), Math.round(y + by), Math.round(w - 2 * bx), Math.round(h - 2 * by), { resizeWidth: ancho, resizeHeight: alto, resizeQuality: 'high' });
    const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto }); lienzo.getContext('bitmaprenderer').transferFromImageBitmap(chico);
    const url = URL.createObjectURL(await new Promise((listo) => { lienzo.toBlob(listo, 'image/jpeg', 0.88); })); const abierta = new Image(); abierta.src = url; await abierta.decode(); abiertas.push(abierta); return [cual, url];
  })));
}
const recorteDe = (cual) => { const clave = mismo(cual); if (!recortes.has(clave)) { const r = recortar(cual); recortes.set(clave, r); r.then((urls) => listos.set(clave, urls), () => recortes.delete(clave)); } return recortes.get(clave); };
/** Las direcciones de un recorte, si ya está hecho. */
export const recorteListo = (cual) => listos.get(mismo(cual.slice(0, 2)));
const unRatoLibre = () => new Promise((listo) => { (globalThis.requestIdleCallback ?? setTimeout)(listo); });
/** Baja y recorta todas, de a una y en los ratos libres, mientras se arma la semana. Las láminas enteras también quedan abiertas: las usa el editor de cada franja. */
export async function adelantarFotos() {
  if (listos.size === TODAS.size) return; const enteras = bajarFotos(archivosDeLasFotos());
  for (const cual of TODAS.values()) { await unRatoLibre(); await recorteDe(cual).catch(() => {}); }
  for (const l of laminas.values()) l.then((foto) => foto.close(), () => {}); laminas.clear(); await enteras; // recortadas ya no hacen falta y ocupan mucha memoria
}
/** Deja listas las fotos de una semana. La que no se pudo bajar no se muestra. */
export const prepararFotos = (dias) => Promise.all(dias.map(async (d) => {
  if (!d.foto) return d;
  try { return { ...d, foto: { ...d.foto, urls: await recorteDe(d.foto.lamina) } }; } catch { return { ...d, foto: null }; }
}));
