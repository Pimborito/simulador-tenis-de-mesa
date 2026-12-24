// Las dos páginas del cuaderno abierto: a la izquierda, la semana; a la derecha, la franja elegida, el plan del profe y la plata.
import { casilla, icono, LAMINAS, lamina, limpio } from '../cuaderno-01/dibujos.js';
import { detalleDe, diaDe, enElCatalogo, FRANJAS, franjaDe, gastoDe, pesos } from '../cuaderno-01/semana.js';

const DEL_CLUB = ['gestos', 3]; // la charla con el profe junto a la mesa: la del turno del club

export function semana({ dias, elegida, inicio, escudo }) {
  const filas = dias.map((d, i) => `<div class="fila"><strong>${d.nombre.slice(0, 3).toUpperCase()}</strong>${d.franjas.map((f, k) => { const c = i * FRANJAS + k; return `<button class="casilla" data-a="casilla:${c}" aria-pressed="${c === elegida}" aria-label="${limpio(`${d.nombre} ${f.nombre}: ${f.texto}${f.fija ? ', fijo' : ''}`)}">${casilla(f, escudo)}</button>`; }).join('')}</div>`).join('');
  return `<header><button class="volver" data-a="salir" aria-label="Volver a la habitación"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5l-7 7 7 7"/></svg></button><img src="imagenes/mi-semana.webp" alt="Mi semana"><p class="fecha">${limpio(inicio.fecha)}</p></header>
    <div class="columnas"><b></b>${[['amanecer', 'Mañana'], ['tarde', 'Tarde'], ['noche', 'Noche']].map(([i, t]) => `<span>${icono(i, 24)}${t}</span>`).join('')}</div><div class="grilla">${filas}</div>`;
}

export const lugar = ({ dias, elegida }) => `${diaDe(dias, elegida).nombre} · ${franjaDe(dias, elegida).nombre}`;

function franja(datos) {
  const { dias, elegida, plan } = datos; const f = franjaDe(dias, elegida); const a = f.actividad; const libre = a.tipo === 'libre';
  const dibujo = a.tipo === 'club' ? DEL_CLUB : LAMINAS[a.hobby ?? a.tipo]; const costo = f.fija ? null : enElCatalogo(plan.catalogo, a)?.costo;
  const que = f.fija ? 'Horario fijo' : f.turnoDelClub ? (a.tipo === 'club' ? 'Turno del club: vas a ir' : 'Turno del club: no vas') : libre ? 'No tenés nada en este horario' : '';
  return `<section class="franja"><div><h2 class="marcado">${lugar(datos)}</h2><h3>${libre ? 'Libre' : limpio(f.texto)}</h3>${[que, detalleDe(plan.catalogo, a), costo && `Sale ${limpio(costo.texto)}`].filter(Boolean).map((t) => `<p>${t}</p>`).join('')}
    ${f.fija ? '' : `<button class="goldbtn" data-a="editar">${libre ? 'Elegir actividad' : 'Cambiar'}</button>`}</div>${dibujo ? `<figure>${lamina(dibujo)}</figure>` : ''}</section>`;
}

const papelDelProfe = ({ texto, boton, llamado }) => `<aside class="profe ${llamado ? 'llamado' : ''}"><h2>Plan del profe</h2><p>${limpio(texto)}</p>${boton ? `<button class="goldbtn" data-a="plan">${boton}</button>` : ''}</aside>`;

export const pie = ({ dias, plan, inicio }) => `<footer><dl><div><dt>Gasto en actividades</dt><dd>${pesos(gastoDe(dias, plan.catalogo))}</dd></div><div><dt>Tengo</dt><dd>${limpio(inicio.saldo)}</dd></div></dl><button class="goldbtn avanzar" data-a="avanzar">Avanzar semana</button></footer>`;

export const resumen = (datos) => franja(datos) + papelDelProfe(datos.nota) + pie(datos);
