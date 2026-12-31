// Ajustes en vivo del movimiento (31/12/2026). No toca los datos ni el resto de la página: corrige cada pose al leerla.
// Se ve en ajustes.html; index.html sigue mostrando lo aprobado.
import { Movimiento } from './figura.js';
import { corregir } from './correcciones.js';

const ORIGINAL = { rebote: 100, agachado: 0, pies: 100, paleta: 0, giro: 0, rodilla: 0, separa: 0 };
// con lo que arranca: lo que eligió Román para los cuatro primeros y una propuesta para los tres arreglos
const INICIAL = { rebote: 30, agachado: 4, pies: 100, paleta: 10, giro: 35, rodilla: 100, separa: 2 };
const valores = { ...INICIAL };
try { Object.assign(valores, JSON.parse(localStorage.getItem('ajustes-golpes'))); } catch {}
let version = 0, verOriginal = false;

const base = Movimiento.prototype.hueso;
Movimiento.prototype.hueso = function (fase, h, p, q) {
  if (verOriginal) return base.call(this, fase, h, p, q);
  if (this.cache?.fase !== fase || this.cache.version !== version) this.cache = { fase, version, ...corregir(this, base, fase, valores, version) };
  p.copy(this.cache.P[h]);
  q.copy(this.cache.Q[h]);
};

// ---- los controles
const texto = { rebote: (n) => `${n} %`, agachado: (n) => `${n} cm`, pies: (n) => `${n} %`, paleta: (n) => (+n ? `${n} cm` : 'sin tope'), giro: (n) => `${n}°`, rodilla: (n) => `${n} %`, separa: (n) => (+n ? `${n} cm` : 'sin separar') };
const mostrar = () => {
  for (const k in ORIGINAL) {
    document.getElementById('a-' + k).value = valores[k];
    document.getElementById('v-' + k).textContent = texto[k](valores[k]);
  }
  document.getElementById('resumen').textContent = `Rebote ${valores.rebote} · Agachado ${valores.agachado} · Pies ${valores.pies} · Paleta ${valores.paleta} · Giro ${valores.giro} · Rodilla ${valores.rodilla} · Brazo ${valores.separa}`;
};
const cambiar = () => {
  version++;
  try { localStorage.setItem('ajustes-golpes', JSON.stringify(valores)); } catch {}
  mostrar();
};
for (const k in ORIGINAL) document.getElementById('a-' + k).addEventListener('input', (e) => { valores[k] = +e.target.value; cambiar(); });
document.getElementById('volver').onclick = () => { Object.assign(valores, ORIGINAL); cambiar(); };
const comparar = document.getElementById('comparar');
comparar.onclick = () => {
  verOriginal = !verOriginal;
  version++;
  comparar.setAttribute('aria-pressed', verOriginal);
  comparar.textContent = verOriginal ? 'Estás viendo el original' : 'Ver el original';
};
mostrar();
await import('./principal.js');
