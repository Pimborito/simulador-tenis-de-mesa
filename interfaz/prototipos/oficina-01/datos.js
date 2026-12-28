// De lo que contesta la API a lo que se ve en la oficina. Funciones puras: no tocan la pantalla.
import { clubDeHoy } from '../comun/europa/equipos.js';
import { nivelDeLaLata } from '../lata-01/datos.js';

/** Qué tiene algo para hacer, de lo que ya anda: un alumno que necesita algo y acciones sin usar. */
const pendientes = ({ plantel, inicio }) => [...(plantel.conAviso ? ['pizarra'] : []), ...(inicio.acciones.quedan > 0 ? ['tablilla'] : [])];

/** En la pizarra de la pared: la cara de cada uno, el nivel y si necesita algo. */
const enLaPared = (f) => ({ id: f.id, nombre: f.nombre, nivel: f.nivel, aviso: f.avisos.length > 0, aspecto: f.aspecto, sexo: f.sexo, edad: f.edad, mano: f.mano });

export function oficinaALaVista({ estado, inicio, plantel, fichas, economia, historial, tecnico }) {
  const { persona, fechaEscrita: fecha } = estado;
  return {
    persona: { ...persona, completo: persona.nombre }, puesto: inicio.rol, principal: persona.rol === 'principal', club: clubDeHoy(inicio), fecha: fecha.charAt(0).toUpperCase() + fecha.slice(1), saldo: economia.saldo,
    seleccion: tecnico.tiene, lata: nivelDeLaLata(economia, historial).nivel, alumnos: fichas.map(enLaPared), pendientes: pendientes({ plantel, inicio }),
  };
}
