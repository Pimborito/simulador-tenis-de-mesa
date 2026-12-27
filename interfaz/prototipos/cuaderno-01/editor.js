// Elegir o cambiar lo que va en una franja. El diseño es el de Semana 13 (GPT); acá está reordenado en un módulo que solo recibe datos.

import { DIAS, FRANJAS, enElCatalogo, franjaDe, gastoDe, pesos } from './semana.js';
import { LAMINAS, figurita, icono, lamina, limpio } from './dibujos.js';

const GRUPOS = ['Entrenar', 'Tiempo libre', 'Salud y bienestar', 'Otras actividades'];
const GRUPO_DE = { entrenamiento: 0, analisis: 0, descanso: 1, hobby: 1, salud: 2, mental: 2 };
const LIMITES = { limiteTemporal: 'alcanzó su límite actual. Podrá volver a mejorar con la madurez.', limiteDefinitivo: 'alcanzó su límite definitivo.', gananciaMinima: 'todavía puede mejorar, pero el progreso de una sesión normal es muy pequeño.' };
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const oro = (accion, texto) => `<button class="goldbtn" data-a="${accion}">${texto}</button>`;
const lugar = ({ plan, elegida }) => `${plan.dias[Math.floor(elegida / FRANJAS)].nombre} · ${franjaDe(plan.dias, elegida).nombre}`;

/** `primero`: lo que va antes de los grupos. */
export function catalogo(datos, primero = '') {
  const { plan, elegida, escudo } = datos;
  const f = franjaDe(plan.dias, elegida);
  const sinTurno = plan.club && !f.turnoDelClub;
  const grupos = GRUPOS.map((nombre, g) => {
    const filas = plan.catalogo.map((x, i) => ((GRUPO_DE[x.categoria] ?? 3) !== g || x.tipo === 'libre' || (x.tipo === 'club' && sinTurno) || (x.tipo === 'estudiar' && !plan.estudio.faltan) ? '' : `<button data-a="elegir:${i}">${figurita(x, escudo)}<span>${limpio(x.nombre)}${x.costo ? `<small> · ${limpio(x.costo.texto)}</small>` : ''}</span></button>`)).join('');
    return filas ? `<h3>${nombre}</h3><div class="choices">${filas}</div>` : '';
  }).join('');
  return `<section class="inkpad"><div class="rail"><button data-a="cuaderno">${icono('volver', 18)} Mi semana</button><b>${lugar(datos)}</b></div><h2>Elegí una actividad</h2>${sinTurno ? '<p>El club no entrena en esta franja. Sus turnos están marcados en el cuaderno.</p>' : ''}${primero}${grupos}</section>`;
}

/** Qué mejora un ejercicio, y si hoy casi no le suma. */
export const loQueTrabaja = ({ atributos = [], conMargen = true }) => `<small>${limpio(mayuscula(atributos.map((a) => a.nombre.toLowerCase()).join(', ')))}</small>${conMargen ? '' : '<small class="sin-margen">Hoy casi no te suma</small>'}`;

const intensidades = (x, a) => (x.intensidades ? `<h3>Intensidad</h3><div class="intensity">${x.intensidades.map((n) => `<label><input type="radio" name="carga" value="${n}" ${n === (a.intensidad ?? 'normal') ? 'checked' : ''}><b>${mayuscula(n)}</b></label>`).join('')}</div>` : '');

/** Los otros días en que se puede poner lo mismo: los que tienen esa franja libre (y, si es el club, que sean turno). */
function repetir({ plan, elegida, escudo }, esClub) {
  return `<div class="copies">${plan.dias.map((d, i) => {
    const f = d.franjas[elegida % FRANJAS];
    const hoy = Math.floor(elegida / FRANJAS) === i;
    const ocupado = f.fija || (esClub ? !f.turnoDelClub || !['libre', 'club'].includes(f.actividad.tipo) : f.actividad.tipo !== 'libre');
    const marca = ocupado && !hoy ? (f.fija ? icono('candado', 17) : f.actividad.tipo === 'libre' ? '–' : figurita(f.actividad, escudo)) : '<span>+</span>';
    return `<label><input type="checkbox" name="rep" aria-label="${d.nombre}" value="${i}" ${hoy ? 'checked disabled' : ocupado ? 'disabled' : ''}><b>${d.nombre.slice(0, 3).toUpperCase()}</b><i>${marca}</i></label>`;
  }).join('')}</div>`;
}

function club(datos, x) {
  const { plan, elegida, clubNombre, inicio } = datos;
  const a = franjaDe(plan.dias, elegida).actividad;
  const va = a.tipo === 'club';
  return `<section class="inkpad venue"><div class="court"><button data-a="cuaderno" aria-label="Volver al cuaderno">${icono('volver', 20)}${limpio(clubNombre)}</button><span>${icono('energia', 20)}${inicio.estado.energia}</span></div><div class="brush"><h2>${limpio(x.nombre)}</h2></div>
    <section><p>${lugar(datos)} · Turno del club</p>${intensidades(x, a)}<h3>Aplicar a estos días</h3>${repetir(datos, true)}<span class="count">1 franja seleccionada</span><p class="explain">Los demás días siguen como están.</p>
    <div class="tools"><button data-a="catalogo">Otra actividad</button>${va ? '<button data-a="liberar">No asistir</button>' : ''}${oro('guardar', va ? 'Confirmar' : 'Asistir')}</div></section></section>`;
}

/** `foto`: cómo se pone el dibujo de la actividad. */
export function actividad(datos, i, foto = lamina) {
  const { plan, elegida } = datos;
  const x = plan.catalogo[i];
  if (x.tipo === 'club') return club(datos, x);
  const f = franjaDe(plan.dias, elegida);
  const previa = enElCatalogo(plan.catalogo, f.actividad) === x ? f.actividad : {};
  const pide = x.pideEjercicios;
  const dibujo = LAMINAS[x.hobby ?? x.tipo];
  const consigna = pide && (pide.maximo === 1 ? 'Elegí un ejercicio' : pide.maximo === 2 ? 'Elegí uno o dos ejercicios' : `Elegí entre ${pide.minimo} y ${pide.maximo} ejercicios`);
  const ejercicios = pide && `<h3>${consigna}</h3><div class="ejercicios ${pide.opciones.length > 2 ? 'varios' : ''}">${pide.opciones.map((o) => `<label><input type="${pide.maximo === 1 ? 'radio' : 'checkbox'}" name="ej" value="${o.clave}" ${previa.ejercicios?.includes(o.clave) ? 'checked' : ''}><b><span>${limpio(mayuscula(o.nombre.replace(/^Físico: /, '')))}${loQueTrabaja(o)}</span></b></label>`).join('')}</div><div class="consejo-ejercicio" role="status"></div>`;
  return `<section class="inkpad venue gym ${pide ? 'rutina' : 'simple'}">${dibujo ? foto(dibujo) : ''}<div class="brush"><h2>${limpio(x.nombre)}</h2></div>
    <section><div class="gline"><button data-a="cuaderno">${icono('volver', 18)} Mi semana</button><strong>${lugar(datos)}</strong></div>
    ${intensidades(x, previa)}${ejercicios ?? `<p class="relato">${dibujo?.[2] ?? ''}</p>`}<h3>Repetir en horarios libres</h3>${repetir(datos, false)}
    <p class="costo"></p><p class="gasto-semanal" aria-live="polite"></p>${x.costo ? '<p class="aviso">Si al simular la semana no alcanza la plata, el horario queda libre.</p>' : ''}
    <div class="tools"><button data-a="catalogo">Otra actividad</button>${f.actividad.tipo !== 'libre' ? '<button data-a="liberar">Dejar libre</button>' : ''}${oro('guardar', 'Confirmar')}</div></section></section>`;
}

const marcadas = (raiz, nombre) => [...raiz.querySelectorAll(`[name=${nombre}]:checked`)].map((x) => x.value);

/** Pone al día lo que depende de lo marcado: los ejercicios que todavía se pueden sumar, el costo, el gasto de la semana y el consejo por ejercicio. */
export function ponerAlDia(raiz, { plan, elegida, inicio }, i) {
  const x = plan.catalogo[i];
  const completo = x.pideEjercicios?.maximo > 1 && marcadas(raiz, 'ej').length >= x.pideEjercicios.maximo; for (const e of raiz.querySelectorAll('[name=ej]')) e.disabled = completo && !e.checked;
  const dias = marcadas(raiz, 'rep').map(Number);
  const cuenta = raiz.querySelector('.count');
  if (cuenta) cuenta.textContent = dias.length === 1 ? '1 franja seleccionada' : `${dias.length} franjas seleccionadas`;
  const liberar = raiz.querySelector('[data-a=liberar]');
  if (liberar) liberar.disabled = dias.length > 1;
  const costo = raiz.querySelector('.costo');
  if (!costo) return;
  const precio = x.costo?.valor ?? 0;
  costo.innerHTML = precio ? `<span>${dias.length} ${dias.length === 1 ? 'sesión' : 'sesiones'} con cargo</span><span>${limpio(x.costo.texto)} por sesión · ${pesos(precio * dias.length)} esta selección</span>` : `<span>${dias.length === 1 ? `Solo el ${plan.dias[dias[0]].nombre.toLowerCase()}` : `${dias.length} días seleccionados`}</span>`;
  const anterior = dias.reduce((n, d) => n + (enElCatalogo(plan.catalogo, plan.dias[d].franjas[elegida % FRANJAS].actividad)?.costo?.valor ?? 0), 0);
  raiz.querySelector('.gasto-semanal').textContent = `Semana con esta selección · ${pesos(gastoDe(plan.dias, plan.catalogo) + precio * dias.length - anterior)} · Saldo ${inicio.saldo}`;
  const consejo = raiz.querySelector('.consejo-ejercicio');
  if (!consejo) return;
  const avisos = marcadas(raiz, 'ej').map((c) => x.pideEjercicios.opciones.find((o) => o.clave === c)).flatMap((o) => (o.atributos ?? []).filter((a) => a.estado !== 'conMargen').map((a) => `<p>${limpio(o.nombre)} · ${limpio(a.nombre)} ${limpio(LIMITES[a.estado] ?? a.estadoTexto)}</p>`));
  consejo.innerHTML = avisos.length ? `<strong>Consejo del profe</strong>${avisos.join('')}` : '';
}

/** Lo elegido, listo para mandar: la actividad y las casillas donde va. Tira un error si faltan o sobran ejercicios. */
export function leerSeleccion(raiz, plan, elegida, i) {
  const { tipo, hobby, pideEjercicios: pide } = plan.catalogo[i];
  const ejercicios = marcadas(raiz, 'ej');
  if (pide && (ejercicios.length < pide.minimo || ejercicios.length > pide.maximo)) throw new Error(pide.maximo === 1 ? 'Elegí un ejercicio.' : `Elegí entre ${pide.minimo} y ${pide.maximo} ejercicios.`);
  const [intensidad] = marcadas(raiz, 'carga');
  const casillas = [...Array(DIAS).keys()].filter((d) => marcadas(raiz, 'rep').includes(String(d))).map((d) => d * FRANJAS + (elegida % FRANJAS));
  return { actividad: { tipo, ...(hobby ? { hobby } : {}), ...(intensidad ? { intensidad } : {}), ...(pide ? { ejercicios } : {}) }, casillas };
}
