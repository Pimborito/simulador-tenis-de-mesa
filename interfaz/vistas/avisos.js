import { utiles } from './utiles.js';

export function crearVista(contexto) {
  const { estado, ocupado } = contexto;
  const { e, boton, opcionesSelect } = utiles(ocupado);
const nombresBloqueo={preparador:'Preparador físico',nutricionista:'Nutricionista',psicologo:'Psicólogo',kinesiologia:'Kinesiología',clase:'Clase particular',campamento:'Campamento',curso:'Curso',inscripcion:'Inscripción',torneoInternacional:'Torneo internacional',amigos:'Salida con amigos'};
const textoBloqueo=b=>{if(typeof b==='string')return b;const nombre=b.texto||b.motivo||nombresBloqueo[b.concepto]||b.detalle||b.concepto||b.tipo||'Actividad';const monto=typeof b.monto==='number'?' · '+new Intl.NumberFormat('es-AR',{style:'currency',currency:'ARS',maximumFractionDigits:0}).format(b.monto):'';return nombre+monto};
function freno(){let f=estado.freno, bloqueos=f.datos?.bloqueos;
if(f.tipo==='partidoEnVivo'){let p=f.datos?.partido||{},d=f.datos?.decision||{},q=d.situacion||{};return `<div class="fondo"><section class="dialogo"><p class="etiqueta">Partido en vivo · ${e(p.torneo||'')}</p><h2>${e(f.titulo)}</h2><p>Rival · ${e(p.rival?.nombre||'')} · ${e(p.ronda||'')}</p>${q.marcador?`<p>Set ${e(q.set)} · Puntos <b>${e(q.marcador.join(' - '))}</b> · Sets ${e((q.sets||q.setsGanados||[]).join(' - '))}</p>`:''}${q.saque?`<p>Recibís ${e(q.saque.nombre)} a ${e(q.saque.zona)}</p>`:''}<p>${e(f.texto)}</p><div class="opciones">${f.opciones.map(o=>boton(o.texto,`responder:${encodeURIComponent(o.clave)}`,o.clave==='simular'?'principal':'')).join('')}</div></section></div>`}
return `<div class="fondo"><section class="dialogo"><p class="etiqueta">Semana · Aviso ${e(estado.frenosPendientes??'')}</p><h2>${e(f.titulo)}</h2><p>${e(f.texto)}</p>${Array.isArray(bloqueos)&&bloqueos.length?`<ul>${bloqueos.map(b=>`<li>${e(textoBloqueo(b))}</li>`).join('')}</ul>`:''}<div class="opciones">${f.opciones.map(o=>boton(o.texto,`responder:${encodeURIComponent(o.clave)}`,o.clave===f.porDefecto?'principal':'')).join('')}</div></section></div>`}
return { freno };
}
