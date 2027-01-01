// De lo que contesta la API a lo que se ve en la oficina. Funciones puras: no tocan la pantalla.
import { clubDeHoy } from '../comun/europa/equipos.js';
import { conAlgoParaHacerElEntrenador } from '../comun/menu/pendientes.js';
import { deLaFamilia } from '../comun/pieza/familia.js';
import { nivelDeLaLata } from '../lata-01/datos.js';

/** En la pizarra de la pared: la cara de cada uno, el nivel y si necesita algo. */
const enLaPared = (f) => ({ id: f.id, nombre: f.nombre, nivel: f.nivel, aviso: f.avisos.length > 0, aspecto: f.aspecto, sexo: f.sexo, edad: f.edad, mano: f.mano });

/** El puesto llega escrito en masculino. */
const puestoDe = (rol, sexo) => (sexo === 'f' ? rol.replace(/^Entrenador /, 'Entrenadora ') : rol);

export function oficinaALaVista({ estado, inicio, plantel, fichas, economia, historial, tecnico, legado, redes, cursos, familia, bienes }) {
  const { persona, fechaEscrita: fecha } = estado;
  return {
    persona: { ...persona, completo: persona.nombre }, puesto: puestoDe(inicio.rol, persona.sexo), principal: persona.rol === 'principal', club: clubDeHoy(inicio), fecha: fecha.charAt(0).toUpperCase() + fecha.slice(1), saldo: economia.saldo,
    seleccion: tecnico.tiene, lata: nivelDeLaLata(economia, historial).nivel, alumnos: fichas.map(enLaPared), familia: deLaFamilia(familia), pendientes: conAlgoParaHacerElEntrenador({ plantel, inicio, economia, legado, redes, cursos, familia, bienes }),
  };
}
