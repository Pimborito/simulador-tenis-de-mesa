// El salón del club propio: el club por dentro, visto desde arriba. Cada mejora, las mesas y la gente se ven en su lugar, y al tocar algo se abre su ficha
// para hacerlo, renovarlo o venderlo. Se entra desde Mi club.

import { cartelito } from '../comun/objetos/cartelito.js';
import { crearPantalla } from '../comun/objetos/pantalla.js';
import { pesos } from '../comun/objetos/plata.js';
import { escudoDe } from '../comun/escudo.js';
import { decidirEnElClub } from '../club-01/datos-del-manejo.js';
import { accionesDelSalon } from './acciones.js';
import { salonALaVista } from './datos.js';
import { dibujarElSalon, vistaDeAhora, VISTA_PARADA } from './dibujo.js';
import { marcas } from './vistas/salon.js';
import { FICHAS } from './vistas/fichas.js';

const aca = (ruta) => new URL(ruta, import.meta.url);

async function leer({ enviar, ver }) {
  const [[inicio, club, centro], { estado }] = await Promise.all([Promise.all(['inicio', 'club', 'altoRendimiento'].map(ver)), enviar('estado')]);
  const salon = salonALaVista({ club, inicio, centro });
  const vista = vistaDeAhora();
  return {
    fecha: estado.fechaEscrita.replace(/^./, (c) => c.toUpperCase()), saldo: `Caja ${pesos(salon.plata.saldo)}`,
    salon, vista, lienzo: await dibujarElSalon(salon, vista), escudo: escudoDe(club.id, club.nombre, club.identidad), nuevo: salon.lugares.find((l) => l.zona === 'piso').estado === 'puesta',
    elClub: club, lugar: salon, mesas: salon, centro: salon, todo: salon,
  };
}

export const pantalla = crearPantalla({
  etapa: 'entrenador', lugar: { titulo: 'El salón', nombre: 'El salón de tu club' }, puerta: { pantalla: 'clubDeEntrenador', lugar: 'Mi club', adonde: 'a Mi club' },
  hojas: [aca('estilos/salon.css'), aca('estilos/fichas.css')],
  pie: cartelito({ dibujo: 'ajustes', texto: 'Todo el local', accion: 'abrir:todo' }),
  leer, vista: (datos) => marcas(datos), objetos: FICHAS,
  alDibujar: (escena, datos) => escena.prepend(datos.lienzo),
  alAbrir: () => ({ confirma: null }),
  // al girar el aparato cambia la forma del salón: se vuelve a dibujar
  alMontar(senal, { estado: s, dibujar }) {
    VISTA_PARADA.addEventListener('change', async () => { const vista = vistaDeAhora(); const lienzo = await dibujarElSalon(s.datos.salon, vista); Object.assign(s.datos, { vista, lienzo }); dibujar(); }, { signal: senal });
  },
  acciones: ({ estado, dibujar, decir, mandar }) => accionesDelSalon({ estado, dibujar, decir, mandar, decidirEnElClub }),
});
