export function utiles(ocupado) {
const e=(v)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const boton=(texto,accion,clase='')=>`<button class="${clase}" data-accion="${accion}" ${ocupado?'disabled':''}>${e(texto)}</button>`;
function opcionesSelect(lista,azar=false){return (azar?'<option value="">Al azar</option>':'')+lista.map(a=>`<option value="${e(a.clave)}">${e(a.texto)}</option>`).join('')}
return { e, boton, opcionesSelect };
}
