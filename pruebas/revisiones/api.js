// Revisión de la API (v0.49): juega con el jugador de prueba (api/jugadorDePrueba.js) usando solo la puerta única.
// Uso: node pruebas/revisiones/api.js [semanas] [vidas] [semilla] [partidos en vivo: ninguno|importantes|todos]
// Tiene que dar: 0 errores, todos los frenos con la misma forma, todo JSON puro (sin funciones ni objetos del motor).
import { crearJuego } from '../../api/juego.js';
import { writeFileSync } from 'node:fs';
import { jugarConLaApi } from '../../api/jugadorDePrueba.js';

const [semanas = 300, vidas = 1, semilla = 7] = process.argv.slice(2, 5).map(Number);
const partidosEnVivo = process.argv[5] ?? 'ninguno';
let formas = 0;
const inicio = Date.now();
const juego = crearJuego();
const original = juego.enviar.bind(juego);
juego.enviar = (m) => {
  const r = original(m);
  const texto = JSON.stringify(r);
  if (JSON.parse(texto).ok !== r.ok) throw new Error('La respuesta no sobrevive a JSON');
  const f = r.estado?.freno;
  if (f && !(f.id && f.tipo && f.titulo && typeof f.texto === 'string' && Array.isArray(f.opciones) && f.opciones.length && f.opciones.some((o) => o.clave === f.porDefecto))) throw new Error(`Freno con forma rara: ${JSON.stringify(f).slice(0, 200)}`);
  if (f) formas += 1;
  return r;
};
const r = jugarConLaApi(juego, { partidosEnVivo, semanas, vidas, semilla, alMandar: (mensaje, estado) => { if (process.env.RASTRO) writeFileSync(process.env.RASTRO, JSON.stringify({ hora: new Date().toISOString(), mensaje, fecha: estado?.fechaEscrita, etapa: estado?.etapa, estado: estado?.estado, freno: estado?.freno ? { id: estado.freno.id, tipo: estado.freno.tipo, titulo: estado.freno.titulo } : null })); }, alTerminarSemana: ({ semana, estado }) => { if (semana % 100 === 0) console.log(`  semana ${semana}: ${estado.fechaEscrita}, ${estado.persona.rol}, ${estado.estado}`); } });
console.log(`semanas ${r.semanas}, vidas terminadas ${r.vidas}, frenos vistos ${formas}, ${((Date.now() - inicio) / 1000).toFixed(0)} s`);
for (const f of r.finesDeVida) {
  const t = f.retiro ?? {};
  console.log(`vida ${f.numero} (${f.nombre}, ${f.desde}-${f.hasta}, ${f.anios} años, puntaje ${f.puntaje}): terminó ${f.fecha} por '${t.motivo ?? '?'}' a los ${t.edad ?? '?'} años, patrimonio ${t.patrimonio ?? t.patrimonioTotal ?? '?'}`);
  for (const p of f.plata) console.log(`    ${p.fecha} ${p.rol} ${p.edad} años: saldo ${p.saldo}, deuda ${p.deuda}${p.enAjuste ? ', en ajuste' : ''}`);
}
console.log('frenos por tipo:', JSON.stringify(r.frenos));
const distintos = new Map();
for (const e of r.errores) distintos.set(e, (distintos.get(e) ?? 0) + 1);
if (r.cortadaPorErrores) console.log('LA PRUEBA SE CORTÓ por acumular errores: no llegó al final pedido');
console.log('errores:', r.errores.length, `(${distintos.size} distintos)`);
for (const [texto, veces] of distintos) console.log(`  ${veces} x ${texto}`);
process.exit(r.errores.length ? 1 : 0);
