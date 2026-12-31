// Las cuatro pestañas de Mi club. Viviendo en Europa son las mismas con lo de allá: el contrato, el cuerpo técnico, el equipo personal y el club que lo espera acá.

import { CENTRO } from '../../comun/europa/equipos.js';
import { conPestanas, deCuerpoEntero } from '../../comun/objetos/ficha.js';
import { aMano, datosAMano, limpio } from '../../comun/objetos/piezas.js';
import { camiseta, encabezado } from './camiseta.js';
import { clubDeAca, miContrato } from './contrato.js';
import { comoEntreno } from './entreno.js';
import { equipoPersonal } from './equipo.js';
import { clases, profe } from './profe.js';
import { pase, paseAbierto } from './pase.js';

/** El jugador con la remera del club que está mirando; si no mira ninguno, con la suya. */
const probandose = (figura, probada) => deCuerpoEntero(probada ? { ...figura, foto: probada.foto } : figura, probada ? `<div class="el-otro-club">${probada.escudo}<b class="cartel">Así te<br>quedaría</b></div>` : '');

const delClub = ({ zona, nivel, socios, mesas, cuota }) => datosAMano(aMano('Zona', zona), aMano('Nivel del club', nivel), aMano('Socios', socios), aMano('Mesas', mesas), aMano('Mi cuota por semana', cuota && (cuota.valor ? cuota.texto : 'No pago')));
const segun = (aca, alla) => ({ club: { europa } }) => (europa ? alla : aca);

export const PESTANAS = conPestanas({
  club: { nombre: segun('Mi club', 'Mi contrato'), alLado: camiseta, ficha: (d, { confirma }) => `${encabezado(d)}${d.europa ? miContrato(d, confirma) : delClub(d)}${comoEntreno(d)}`, avisa: ({ europa }) => europa?.renovar && !europa.renovar.pedido && !europa.volver.pedido },
  profe: { nombre: segun('Mi profe', 'Cuerpo técnico'), alLado: ({ figura }, { datos }) => (figura ? deCuerpoEntero(figura) : camiseta(datos.club)), ficha: (d, { datos: { club: { europa } } }) => (europa ? `<h2>Cuerpo técnico</h2>${profe({ ...d, nombre: CENTRO })}` : `<h2>Mi profe</h2>${profe(d)}<h2>Clases particulares</h2>${clases(d)}`) },
  equipo: { nombre: 'Equipo personal', alLado: (d, { datos: { figura } }) => deCuerpoEntero(figura), ficha: equipoPersonal },
  pase: { nombre: segun('Pase', 'En Argentina'), alLado: ({ figura }, { probada }) => probandose(figura, probada), ficha: (d, s) => (s.datos.club.europa ? clubDeAca(d.deAca) : pase(d, s)), avisa: paseAbierto },
});
