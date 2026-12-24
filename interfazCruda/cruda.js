// Interfaz cruda de prueba (v0.49): recorre el juego entero hablando solo con la API (api/cliente.js, en un Web Worker).
// No tiene estilo ni arte. Hace tres cosas: (1) deja jugar a mano lo que la API ya tiene pensado para una pantalla, (2) deja
// mandar cualquier mensaje a mano (así se puede probar hasta lo que todavía no tiene pantalla de datos) y (3) anota qué partes del
// juego se recorrieron, para saber exactamente qué se probó. Después se construye la versión visual en interfaz/.
import { crearCliente } from '../api/cliente.js';

const juego = crearCliente();
const app = document.getElementById('app');

// Las pantallas de datos que existen (api/LEEME.md) y lo que hoy se maneja sin pantalla de datos.
const PANTALLAS = {
  jugador: ['inicioJugador', 'fichaJugador', 'plantilla', 'inscripciones', 'ranking', 'consejos', 'economia', 'redes', 'mundo', 'legado', 'cursos', 'torneosJugados', 'pruebas'],
  entrenador: ['inicio', 'plantel', 'ficha', 'torneos', 'presencia', 'club', 'scouting', 'tecnico', 'negocios', 'cursos', 'economia', 'redes', 'mundo', 'legado', 'pruebas'],
  retirado: ['legado'],
};
const SIN_PANTALLA = [];

const estadoDeLaPrueba = {
  estado: null, vista: null, log: [], ajustes: { partidosEnVivo: 'importantes', autoguardar: true }, parar: false, autoJugando: false,
  cobertura: { mensajes: {}, pantallas: {}, frenos: {}, acciones: {}, decisionesEnVivo: {}, decidirCrudo: {} },
};
const E = estadoDeLaPrueba;

// --- Hablar con el juego ------------------------------------------------------------------------------------------------
async function mandar(mensaje, { dibujar = true } = {}) {
  const r = await juego.enviar(mensaje);
  const c = E.cobertura;
  c.mensajes[mensaje.tipo] = (c.mensajes[mensaje.tipo] ?? 0) + 1;
  if (mensaje.tipo === 'ver' && r.ok) c.pantallas[mensaje.pantalla] = (c.pantallas[mensaje.pantalla] ?? 0) + 1;
  if (mensaje.tipo === 'accion' && r.ok) c.acciones[mensaje.id] = (c.acciones[mensaje.id] ?? 0) + 1;
  if (mensaje.tipo === 'decidir' && r.ok) for (const k of Object.keys(mensaje.decision ?? {})) c.decidirCrudo[k] = (c.decidirCrudo[k] ?? 0) + 1;
  if (mensaje.tipo === 'responder') {
    const f = E.estado?.freno;
    if (f) {
      c.frenos[f.tipo] = (c.frenos[f.tipo] ?? 0) + 1;
      if (f.tipo === 'partidoEnVivo') { const t = f.datos.decision.tipo; c.decisionesEnVivo[t] = (c.decisionesEnVivo[t] ?? 0) + 1; }
    }
  }
  E.log.unshift({ mensaje, ok: r.ok, motivo: r.motivo, resumen: resumir(r) });
  E.log.length = Math.min(E.log.length, 40);
  if (r.estado) E.estado = r.estado;
  if (mensaje.tipo === 'ver' && r.ok) E.vista = { pantalla: mensaje.pantalla, datos: r.datos, marco: r.marco };
  else if (!['ver', 'ajustes', 'arte', 'guardados'].includes(mensaje.tipo)) E.vista = null;
  if (dibujar) dibujarTodo();
  return r;
}
const resumir = (r) => JSON.stringify({ ...r, estado: r.estado?.estado }).slice(0, 300);

// --- Piezas ---------------------------------------------------------------------------------------------------------------
function h(tag, props = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k === 'onclick' || k === 'onchange') e[k] = v; else if (v !== false && v != null) e.setAttribute(k, v); }
  for (const x of hijos.flat()) e.append(x?.nodeType ? x : document.createTextNode(String(x ?? '')));
  return e;
}
const caja = (titulo, ...hijos) => h('fieldset', {}, h('legend', {}, titulo), ...hijos);
const json = (x) => h('pre', {}, JSON.stringify(x, null, 1));
const boton = (texto, alHacer, props = {}) => h('button', { ...props, onclick: alHacer }, texto);
const selector = (opciones, valor) => { const s = h('select', {}, opciones.map((o) => h('option', { value: o.clave }, o.texto))); if (valor) s.value = valor; return s; };

// --- Paneles --------------------------------------------------------------------------------------------------------------
function panelMenu(estado) {
  const o = estado.opciones;
  const campos = { arranque: selector(o.arranques), zona: selector([{ clave: '', texto: '(al azar)' }, ...o.zonas]), estilo: selector([{ clave: '', texto: '(al azar)' }, ...o.estilos]),
    familia: selector(o.familias), sexo: selector([{ clave: '', texto: '(al azar)' }, ...o.sexos]) };
  const semilla = h('input', { type: 'number', placeholder: 'semilla (opcional)' });
  const nombre = h('input', { placeholder: 'nombre (opcional)' });
  const crear = () => {
    const m = { tipo: 'nuevaPartida' };
    for (const [k, s] of Object.entries(campos)) if (s.value) m[k] = s.value;
    if (semilla.value) m.semilla = Number(semilla.value);
    if (nombre.value) m.nombre = nombre.value;
    return mandar(m);
  };
  return caja('Empezar', h('div', {}, ...Object.entries(campos).flatMap(([k, s]) => [`${k}: `, s, ' '])), h('div', {}, semilla, ' ', nombre, ' ', boton('Crear partida', crear)));
}

function panelAcciones(estado) {
  if (!estado.acciones?.length) return null;
  return caja('Acciones de la carrera', estado.acciones.map((a) => {
    const params = {};
    const selectores = Object.entries(a.parametros ?? {}).filter(([, o]) => o.tipo !== 'aspecto').map(([k, opciones]) => { params[k] = Array.isArray(opciones) ? selector(opciones) : h('input', { type: opciones.tipo === 'numero' ? 'number' : 'text', placeholder: opciones.texto, min: opciones.minimo, max: opciones.maximo, size: 14 }); return h('span', {}, ` ${k}: `, params[k]); });
    const hacer = () => mandar({ tipo: 'accion', id: a.id, parametros: Object.fromEntries(Object.entries(params).map(([k, s]) => [k, s.value])) });
    return h('div', {}, boton(a.texto, hacer, { disabled: !a.disponible }), selectores, a.disponible ? '' : h('small', { class: 'mal' }, ` — ${a.motivo}`));
  }));
}

function panelSemana(estado) {
  const pantallas = PANTALLAS[estado.etapa] ?? [];
  const id = h('input', { placeholder: 'id del alumno (para "ficha")', size: 22 });
  return caja('La semana',
    boton('Decidir automático', () => mandar({ tipo: 'decidir', automatico: true })),
    estado.etapa === 'entrenador' ? boton('Ir a las competencias importantes', () => mandar({ tipo: 'presencia', importantes: true })) : null,
    boton('Continuar (pasar la semana)', () => mandar({ tipo: 'continuar' })),
    h('div', {}, 'Decisiones puestas: ', (estado.decisionesPuestas ?? []).join(', ') || '(ninguna)'),
    h('div', {}, 'Ver: ', pantallas.map((p) => boton(p, () => mandar({ tipo: 'ver', pantalla: p, ...(p === 'ficha' ? { id: id.value } : {}) })))), id);
}

function panelFreno(estado) {
  const f = estado.freno;
  if (f.tipo === 'partidoEnVivo') return panelEnVivo(estado, f);
  return caja(`Freno: ${f.titulo} (${f.tipo}) — quedan ${estado.frenosPendientes}`, h('p', {}, f.texto),
    f.opciones.map((o) => boton(`${o.texto}${o.costo ? ` ($${o.costo})` : ''}${o.clave === f.porDefecto ? ' *' : ''}`, () => mandar({ tipo: 'responder', freno: f.id, clave: o.clave }))),
    h('div', {}, boton('Responder todos por defecto', () => mandar({ tipo: 'responderTodos' }))), h('details', {}, h('summary', {}, 'datos del freno'), json(f.datos)));
}

function panelEnVivo(estado, f) {
  const { decision, partido } = f.datos;
  const s = decision.situacion;
  const responder = (clave) => mandar({ tipo: 'responder', freno: f.id, clave });
  const puntos = (partido?.ultimosPuntos ?? []).map((p) => (p.ganoElUsuario ? '●' : '○')).join('');
  const cuerpo = [];
  if (decision.tipo === 'saque' || decision.tipo === 'recepcion' || decision.tipo === 'tercera') {
    const golpe = selector(decision.elecciones.golpes.map((g) => ({ clave: g.clave, texto: `${g.nombre} (riesgo ${g.riesgo})` })));
    const zona = selector(decision.elecciones.zonas.map((z) => ({ clave: z.clave, texto: z.nombre })));
    cuerpo.push(h('div', {}, golpe, ' ', zona, ' ', boton('Jugar', () => responder(`${golpe.value}:${zona.value}`))));
  } else cuerpo.push(...f.opciones.filter((o) => o.clave !== 'simular').map((o) => boton(o.texto, () => responder(o.clave))));
  if (f.opciones.some((o) => o.clave === 'simular')) cuerpo.push(boton('Simular el resto', () => responder('simular')));
  return caja(`En vivo: ${f.titulo}`,
    partido ? h('p', {}, `Partido ${partido.numero} · ${partido.torneo} · ${partido.ronda} · contra ${partido.rival.nombre} (${partido.rival.estilo}, ${partido.rival.nivel}) · mejor de ${partido.mejorDe}`) : null,
    s.marcador ? h('p', {}, `Set ${s.set} · puntos ${s.marcador.join('-')} · sets ${(s.sets ?? s.setsGanados ?? []).join('-')}${s.puntoClave ? ' · PUNTO CLAVE' : ''}${s.sacaElUsuario ? ' · sacás vos' : ''}`) : null,
    s.saque ? h('p', {}, `Te sacaron: ${s.saque.nombre} a ${s.saque.zona}`) : null, s.tendenciasDelRival?.length ? h('p', {}, `Tendencias del rival: ${JSON.stringify(s.tendenciasDelRival)}`) : null,
    puntos ? h('p', {}, `Últimos puntos: ${puntos}`) : null, h('p', {}, f.texto), cuerpo, h('details', {}, h('summary', {}, 'datos'), json(f.datos)));
}

function panelFin(estado) {
  return caja('La vida terminó', json(estado.vida));
}

function panelVista() {
  if (!E.vista) return null;
  return caja(`Pantalla: ${E.vista.pantalla}`, json(E.vista.datos), E.vista.marco ? h('details', {}, h('summary', {}, 'marco'), json(E.vista.marco)) : null);
}

function panelManual() {
  const texto = h('textarea', {}, '{ "tipo": "decidir", "decision": { } }');
  const mandarManual = async () => {
    try { const r = await mandar(JSON.parse(texto.value)); salida.textContent = JSON.stringify(r, null, 1).slice(0, 6000); } catch (e) { salida.textContent = `JSON inválido: ${e.message}`; }
  };
  const salida = h('pre', {});
  return caja('Mensaje a mano (para probar lo que todavía no tiene pantalla de datos)', texto, boton('Enviar', mandarManual), salida);
}

function panelAtajos() {
  const modo = selector([{ clave: 'ninguno', texto: 'ninguno' }, { clave: 'importantes', texto: 'importantes' }, { clave: 'todos', texto: 'todos' }], E.ajustes.partidosEnVivo);
  const cantidad = h('input', { type: 'number', value: 52, style: 'width:5em' });
  return caja('Atajos',
    h('div', {}, 'Partidos en vivo: ', modo, boton('Aplicar', async () => { E.ajustes.partidosEnVivo = modo.value; await mandar({ tipo: 'ajustes', partidosEnVivo: modo.value }); })),
    h('div', {}, 'Jugar solo (decisor automático, frenos por defecto, partidos en vivo simulados): ', cantidad, ' semanas ',
      E.autoJugando ? boton('Parar', () => { E.parar = true; }) : boton('Jugar', () => autoJugar(Number(cantidad.value)))));
}

async function autoJugar(semanas) {
  E.autoJugando = true; E.parar = false;
  let hechas = 0;
  while (hechas < semanas && !E.parar) {
    const st = E.estado?.estado;
    if (st === 'frenoPendiente') await mandar({ tipo: 'responder', freno: E.estado.freno.id, clave: 'porDefecto' }, { dibujar: false });
    else if (st === 'decidiendoSemana') {
      await mandar({ tipo: 'decidir', automatico: true }, { dibujar: false });
      if (E.estado.etapa === 'entrenador') await mandar({ tipo: 'presencia', importantes: true }, { dibujar: false });
      const r = await mandar({ tipo: 'continuar' }, { dibujar: false });
      hechas += 1;
      if (!r.ok) break;
    } else break;
    if (hechas % 4 === 0) { dibujarTodo(); await new Promise((r) => setTimeout(r, 0)); }
  }
  E.autoJugando = false; E.parar = false;
  dibujarTodo();
}

function panelGuardado() {
  const ranura = h('input', { value: 'manual1', size: 10 });
  const base64 = h('textarea', { placeholder: 'copia de seguridad (base64) para importar' });
  const salida = h('pre', {});
  const y = async (m) => { const r = await mandar(m); salida.textContent = JSON.stringify(r, (k, v) => (k === 'base64' ? `(${v.length} caracteres)` : v), 1).slice(0, 3000); return r; };
  return caja('Guardado', h('div', {}, 'ranura: ', ranura, boton('Guardar', () => y({ tipo: 'guardar', ranura: ranura.value })), boton('Cargar', () => y({ tipo: 'cargar', ranura: ranura.value })),
    boton('Cargar la última', () => y({ tipo: 'cargarUltima' })), boton('Borrar', () => y({ tipo: 'borrarGuardado', ranura: ranura.value })), boton('Ver ranuras', () => y({ tipo: 'guardados' }))),
  h('div', {}, boton('Exportar', async () => { const r = await y({ tipo: 'exportar' }); if (r.base64) base64.value = r.base64; }), boton('Importar', () => y({ tipo: 'importar', base64: base64.value })),
    boton('Catálogo de arte', async () => { const r = await mandar({ tipo: 'arte' }); salida.textContent = Object.entries(r.arte.grupos).map(([k, v]) => `${k}: ${v.length}`).join('\n'); })), base64, salida);
}

function panelCobertura() {
  const c = E.cobertura;
  const linea = (nombre, obj) => h('div', {}, `${nombre}: `, Object.entries(obj).map(([k, n]) => `${k} (${n})`).join(', ') || '(nada todavía)');
  return caja('Qué se recorrió en esta sesión', linea('Mensajes', c.mensajes), linea('Pantallas de datos', c.pantallas), linea('Frenos contestados', c.frenos), linea('Acciones de la carrera', c.acciones),
    linea('Decisiones de partidos en vivo', c.decisionesEnVivo), linea('Decisiones puestas a mano con "decidir"', c.decidirCrudo),
    SIN_PANTALLA.length ? h('div', { class: 'mal' }, 'Sin pantalla de datos (solo se pueden manejar con "decidir" a mano y con los frenos): ', SIN_PANTALLA.join('; '), '.') : h('div', {}, 'Todas las áreas con decisiones tienen pantalla de datos.'),
    h('div', {}, 'Los partidos en vivo en una carrera larga completa: probar con "Jugar solo" en modo "importantes" o "todos" (todavía no se hizo una corrida larga así).'));
}

function panelLog() {
  return caja('Últimos mensajes', E.log.map((l) => h('div', { class: l.ok ? 'ok' : 'mal' }, `${l.mensaje.tipo}${l.mensaje.pantalla ? ':' + l.mensaje.pantalla : ''}${l.mensaje.id ? ':' + l.mensaje.id : ''} → ${l.ok ? 'ok' : l.motivo}`)));
}

// --- Dibujo ---------------------------------------------------------------------------------------------------------------
function dibujarTodo() {
  const e = E.estado;
  app.replaceChildren(
    h('p', {}, e ? `Estado: ${e.estado}${e.etapa ? ` · ${e.etapa} · ${e.fechaEscrita} · ${e.persona.nombre}, ${e.persona.edad} años, ${e.persona.club ?? 'sin club'} (${e.persona.rol}) · vidas completadas ${e.vidasCompletadas}` : ''}` : 'Sin estado'),
    e?.estado === 'menu' ? panelMenu(e) : null,
    e?.estado === 'frenoPendiente' ? panelFreno(e) : null,
    e?.estado === 'decidiendoSemana' ? panelSemana(e) : null,
    e?.estado === 'finDeVida' ? panelFin(e) : null,
    e ? panelAcciones(e) : null,
    panelVista(), panelAtajos(), panelManual(), panelGuardado(), panelCobertura(), panelLog(),
  );
}

await mandar({ tipo: 'ajustes', partidosEnVivo: E.ajustes.partidosEnVivo }, { dibujar: false });
await mandar({ tipo: 'estado' });
