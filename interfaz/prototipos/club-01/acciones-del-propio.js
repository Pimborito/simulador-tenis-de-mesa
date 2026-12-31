// Los toques de «Uno mío»: armar el club, mirar academias y, al final, fundarlo o comprarlo.

import { camisetaDe } from '../comun/identidad/camiseta.js';
import { cambiarIdentidad, identidadAlAzar, paraLaApi } from '../comun/identidad/elegir.js';
import { cuentaDelClubPropio } from './datos-del-propio.js';

/** Lo que se va eligiendo en «Uno mío». Se conserva al cambiar de pestaña. */
export const empezarElPropio = () => ({ modo: 'inicio', paso: 1, nombre: '', zona: null, mesas: null, elegida: null, prenda: null, academia: null, cuotas: false, banco: 'nada', extra: 0.25 });

export function accionesDelPropio({ estado: s, dibujar, decir, mandar }) {
  const m = () => s.mio; const p = () => s.datos.mio;
  const pintar = async () => { m().prenda = await camisetaDe(paraLaApi(m().elegida, m().nombre).camiseta); };
  const ver = (arriba = true) => dibujar({ arriba });
  /** La pestaña deja de estar al tener el club: se pasa a «Mi club» antes de volver a leer. */
  async function tener(id, parametros, texto) {
    s.objeto = 'club';
    try { await mandar('accion', { id, parametros }, texto, { arriba: true }); s.mio = empezarElPropio(); } catch (error) { s.objeto = 'mio'; dibujar(); throw error; }
  }
  const pago = (costo, alVendedor = 0) => {
    const c = cuentaDelClubPropio({ costo, saldo: p().saldo, maximoDePrestamo: p().maximoDePrestamo, alVendedor }, m());
    return { aporte: c.aporte, prestamo: c.prestamo };
  };
  const HACER = {
    inicio() { m().modo = 'inicio'; },
    fundar() {
      Object.assign(m(), { modo: 'fundar', paso: 1 });
      m().zona ??= p().zonas[0].clave; m().mesas ??= p().mesas.minimo; m().elegida ??= identidadAlAzar();
    },
    comprar() { m().modo = 'comprar'; },
    async academia(id) {
      const c = p().enVenta.find((x) => x.id === id);
      Object.assign(m(), { modo: 'academia', academia: id, cuotas: false, prenda: c.identidad ? await camisetaDe(c.identidad.camiseta) : null });
    },
    async paso(n) {
      if (Number(n) > 1 && !m().nombre.trim()) { decir('Primero ponele nombre.', true); return false; }
      m().paso = Number(n); if (m().paso > 1) await pintar();
      return true;
    },
    mesas(n) { m().mesas = Number(n); }, extra(v) { m().extra = Number(v); }, banco(v) { m().banco = v; }, cuotas(v) { m().cuotas = v === 'si'; },
    async crear() {
      const { nombre, zona, mesas, elegida } = m(); const costo = p().zonas.find((z) => z.clave === zona).costos[mesas];
      await tener('fundarClub', { nombre: nombre.trim(), zona, mesas, identidad: paraLaApi(elegida, nombre), ...pago(costo) }, `${nombre.trim()} ya abrió sus puertas.`);
      return false;
    },
    async comprarla() {
      const c = p().enVenta.find((x) => x.id === m().academia); const alVendedor = m().cuotas ? c.enCuotas.maximo : 0;
      await tener('comprarClub', { clubId: c.id, alVendedor, ...pago(c.precio, alVendedor) }, `${c.nombre} ya es tuyo.`);
      return false;
    },
  };
  const ARRIBA = new Set(['inicio', 'fundar', 'comprar', 'academia', 'paso']);
  return {
    async mio(cual) {
      const [que, valor] = cual.split(':'); decir(''); s.confirma = null;
      if (await HACER[que](valor) !== false) ver(ARRIBA.has(que));
    },
    async identidad(cual) { const [parte, clave] = cual.split(':'); m().elegida = cambiarIdentidad(m().elegida, parte, clave); await pintar(); ver(false); },
    confirmar(cual) { s.confirma = cual || null; ver(false); },
  };
}
