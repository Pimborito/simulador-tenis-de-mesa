// Los textos y botones de la pantalla. Cada función recibe datos y devuelve HTML; ninguna guarda nada ni habla con la API.

import { aDonde, apellido, comoTermino, golpesVisibles, limpio, pelotaQueLlega, resumenDe, tendencia } from './relato.js';

const ESTILOS = { atacante: 'Atacante', allround: 'All-round', defensor: 'Defensor' };
const oro = (accion, texto) => `<button class="oro" data-a="${accion}">${texto}</button>`;
const etiqueta = (clase, texto) => `<span class="etiqueta ${clase}">${texto}</span>`;

export function marcador({ partido, tantos, sets, saca, peso, nombre }) {
  const lado = (quien, i, texto) => `<div class="jugador ${quien}"><b>${limpio(texto)}</b><span class="sets" aria-label="${sets[i]} sets ganados">${Array.from({ length: Math.ceil(partido.mejorDe / 2) }, (_, k) => `<i class="${k < sets[i] ? 'ganado' : ''}"></i>`).join('')}</span></div>`;
  const saque = (quien) => (saca === quien ? '<i class="al-saque" title="Al saque"></i>' : '');
  return `<div class="tantos">${lado('usuario', 0, nombre)}<div class="numeros" aria-label="Marcador: ${tantos[0]} a ${tantos[1]}">${saque('usuario')}<strong>${tantos[0]}</strong><em>:</em><strong>${tantos[1]}</strong>${saque('rival')}</div>${lado('rival', 1, apellido(partido.rival.nombre))}</div>
    <div class="debajo">${peso ? `<span class="peso ${peso.clave}">${peso.texto}</span>` : `<span>${limpio(partido.ronda)} · ${limpio(partido.torneo)}</span>`}</div>
    <button class="ajustes" data-a="ajustes" aria-label="Ajustes del partido"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/></svg></button>`;
}

/** El punto golpe por golpe. `anterior`: ya terminó, y se puede volver a ver. */
export function relato(golpes, { punto = null, rival } = {}) {
  if (!golpes.length) return '';
  const pasos = golpes.map((g) => `<li class="${g.quien} ${g.resultado === 'error' ? 'fallo' : ''}"><b>${limpio(g.nombre)}</b> <span>${g.resultado === 'error' ? 'error' : g.zona ? aDonde(g.zona, g.quien === 'usuario' ? 'rival' : 'usuario') : ''}</span></li>`).join('');
  const fin = punto && comoTermino(punto, rival);
  return `${fin ? `<div class="final ${punto.ganoElUsuario ? 'favor' : 'contra'}"><p><b>${limpio(fin.titulo)}</b> ${limpio(fin.texto)}</p><button data-a="repetir">Ver de nuevo</button></div>` : ''}<ol>${pasos}</ol>`;
}

const TITULOS = { saque: 'Tu saque', recepcion: 'Tu recepción', tercera: 'Tu tercera bola', peloteo: 'Tu golpe', abandono: 'Te lesionaste' };
const CONDICION = { buena: 'le va bien', mala: 'le va mal' };

function golpe(g, { elegido, delProfe }) {
  const notas = [delProfe === g.clave && etiqueta('profe', 'Profe'), g.enRango === false ? etiqueta('mala', 'mal ubicado') : CONDICION[g.condicion] && etiqueta(g.condicion, CONDICION[g.condicion])].filter(Boolean).join('');
  return `<button class="golpe" data-a="golpe:${g.clave}" aria-pressed="${elegido === g.clave}"><b>${limpio(g.nombre)}</b>${notas ? `<span class="notas">${notas}</span>` : ''}<i class="riesgo" style="--r:${g.riesgo}" title="Riesgo ${Math.round(g.riesgo * 100)} %"></i></button>`;
}

export function decision({ decision: d, elegido, profe, nombres }) {
  if (d.tipo === 'abandono') return null;
  const { situacion, elecciones } = d;
  const llega = situacion.puntoEnCurso.at(-1);
  const pelota = llega && pelotaQueLlega(llega, situacion.posicion);
  const vistas = situacion.tendenciasDelRival.filter((t) => t.tipo === (d.tipo === 'saque' ? 'recepciones' : 'saques'));
  return `<div class="situacion"><h2>${TITULOS[d.tipo]}</h2>${pelota ? `<p><b>${limpio(pelota.titulo)}.</b> ${limpio(pelota.texto)} ${pelota.cuerpo ? `<span class="cuerpo">${pelota.cuerpo}</span>` : ''}</p>` : ''}</div>
    <p class="paso" aria-live="polite">${elegido ? `<b>${limpio(elecciones.golpes.find((g) => g.clave === elegido).nombre)}:</b> tocá en la mesa a dónde va` : 'Elegí el golpe y después tocá la mesa'}</p>
    <div class="golpes ${elecciones.golpes.length > 8 ? 'muchos' : ''}">${elecciones.golpes.map((g) => golpe(g, { elegido, delProfe: profe[d.tipo] })).join('')}</div>
    <p class="referencia"><i class="riesgo" style="--r:.6"></i> La barra es el riesgo</p>
    ${vistas.length ? `<div class="visto"><h3>Le viste</h3>${vistas.map((t) => `<p>${limpio(tendencia(t, nombres))}</p>`).join('')}</div>` : ''}`;
}

/** Las decisiones sin golpe ni zona (abandonar por una lesión). */
export const opciones = (freno) => `<div class="situacion"><h2>${limpio(freno.titulo)}</h2><p>${limpio(freno.texto)}</p></div><div class="planes">${freno.opciones.map((o) => `<button class="plan" data-a="contestar:${encodeURIComponent(o.clave)}"><b>${limpio(o.texto)}</b></button>`).join('')}</div>`;

export function plan({ freno, textos }) {
  const { partido, decision: d } = freno.datos;
  const { rival, planPropio } = partido;
  const consejo = d.consejoDelProfe;
  return `<div class="previa"><div class="lamina"></div><div class="rival"><h1>${limpio(rival.nombre)}</h1><p>${ESTILOS[rival.estilo] ?? limpio(rival.estilo)} · Mano ${rival.mano === 'zurda' ? 'izquierda' : 'derecha'} · Nivel ${rival.nivel}</p><p class="donde">${limpio(partido.ronda)} · Al mejor de ${partido.mejorDe}</p></div></div>
    ${consejo ? `<blockquote><b>El profe</b> ${limpio(consejo.texto)}</blockquote>` : ''}
    <h2>¿Cómo lo jugás?</h2><div class="planes">${d.elecciones.planes.map((p) => `<button class="plan" data-a="contestar:plan:${p.clave}"><b>${limpio(p.nombre)}</b>${consejo?.plan?.clave === p.clave ? etiqueta('profe', 'Profe') : ''}${planPropio?.clave === p.clave ? etiqueta('tuyo', 'Tu plan') : ''}<small>${limpio(textos[p.clave] ?? '')}</small></button>`).join('')}</div>
    <button class="suelto" data-a="contestar:simular">Simular el partido</button>`;
}

export function entreSets({ set, sets, parciales, consejo, rival, nombre, nombres }) {
  const gane = set.marcador[0] > set.marcador[1];
  return `<div class="situacion centrado"><h2>Set ${set.numero} para ${gane ? 'vos' : limpio(apellido(rival.nombre))}</h2><p class="grande">${set.marcador.join(' - ')}</p><p>${limpio(nombre)} ${sets[0]} · ${sets[1]} ${limpio(apellido(rival.nombre))}${parciales.length > 1 ? ` · ${parciales.map((p) => p.join('-')).join(' / ')}` : ''}</p></div>
    ${consejo ? `<blockquote><b>El profe</b> ${limpio(consejo.texto)}${nombres[consejo.saque] ? `<small>Ese saque: ${limpio(nombres[consejo.saque].toLowerCase())}</small>` : ''}</blockquote>` : '<p class="nota">El profe no te marca ningún cambio.</p>'}${oro('seguir', 'Seguir')}`;
}

export function final({ resultado, puntos, nombre, hayOtro }) {
  const r = resumenDe(puntos);
  const rival = apellido(resultado.rival.nombre);
  const fila = (x, texto, cuantos) => (x ? `<p>${texto}: <b>${limpio(x.nombre)}</b> (${x[cuantos]})</p>` : '');
  const repeticiones = [...r.clave.map((p) => [p, `Cierre del set ${p.set}`]), ...(r.largo && !r.clave.includes(r.largo) ? [[r.largo, `El más largo: ${golpesVisibles(r.largo).length} golpes`]] : [])];
  return `<div class="situacion centrado"><h2 class="${resultado.ganoElUsuario ? 'favor' : 'contra'}">${resultado.ganoElUsuario ? 'Ganaste' : `Ganó ${limpio(rival)}`}</h2><p class="grande">${resultado.sets.map((s) => s.join('-')).join('  ')}</p>${resultado.abandono ? '<p>Por abandono</p>' : ''}</div>
    <table><thead><tr><th scope="col">${limpio(nombre)}</th><td></td><th scope="col">${limpio(rival)}</th></tr></thead><tbody>${r.numeros.map(([que, a, b]) => `<tr><td>${a}</td><th scope="row">${que}</th><td>${b}</td></tr>`).join('')}</tbody></table>
    <div class="visto">${fila(r.ganadoras, 'Tu golpe con más ganadoras', 'ganados')}${fila(r.errores, 'Tu golpe con más errores', 'errores')}</div>
    <div class="repeticiones"><h3>Volver a ver</h3>${repeticiones.map(([p, texto]) => `<button data-a="revivir:${p.id}"><b>${texto}</b><span>${limpio(comoTermino(p, resultado.rival).texto)}</span></button>`).join('')}</div>
    ${oro('seguir', hayOtro ? 'Siguiente partido' : 'Terminar')}`;
}

export const jornada = () => `<div class="situacion centrado"><h2>Terminó la jornada</h2><p>En el juego, acá sigue la semana.</p></div>${oro('casos', 'Probar otro caso')}`;

const elegir = (nombre, lista, valor) => `<fieldset><legend>${nombre.titulo}</legend>${lista.map((o) => `<label><input type="radio" name="${nombre.clave}" value="${o.clave}" ${o.clave === valor ? 'checked' : ''}><span><b>${o.nombre}</b>${o.texto ? `<small>${o.texto}</small>` : ''}</span></label>`).join('')}</fieldset>`;
export const RITMOS = [{ clave: 'normal', nombre: 'Normal' }, { clave: 'rapido', nombre: 'Rápida' }, { clave: 'quieto', nombre: 'Quieta', texto: 'Sin movimiento: solo la línea del recorrido.' }];

export const ajustes = ({ ritmo, ajustes: a, puedeSimular }) => `<h2 id="titulo-dialogo">Ajustes del partido</h2>${elegir({ clave: 'ritmo', titulo: 'La pelota' }, RITMOS, ritmo)}
  <p class="nota">Decidís: <b>${a.intervenciones.find((x) => x.clave === a.intervencion).nombre.toLowerCase()}</b>. Dificultad: <b>${a.dificultades.find((x) => x.clave === a.dificultad).nombre.toLowerCase()}</b>. Por ahora se eligen antes de empezar la semana.</p>
  ${puedeSimular ? '<button class="renglon" data-a="contestar:simular"><b>Simular el resto</b><small>Lo termina la IA con tu plan.</small></button>' : ''}<button class="renglon" data-a="casos"><b>Casos de prueba</b><small>No es parte del juego.</small></button><button class="cerrar" data-a="cerrar">Cerrar</button>`;

export const casos = ({ casos: lista, caso, ajustes: a }) => `<h2 id="titulo-dialogo">Casos de prueba</h2><p class="nota">Esto no es parte del juego. Cada caso empieza de nuevo.</p>
  ${elegir({ clave: 'intervencion', titulo: 'Cuánto decidís' }, a.intervenciones, a.intervencion)}${elegir({ clave: 'dificultad', titulo: 'Dificultad' }, a.dificultades.map(({ clave, nombre }) => ({ clave, nombre })), a.dificultad)}
  ${lista.map((c) => `<button class="renglon" data-a="caso:${c.clave}" aria-current="${c.clave === caso}"><b>${c.nombre}</b><small>${c.texto}</small></button>`).join('')}<button class="cerrar" data-a="cerrar">Cerrar</button>`;

