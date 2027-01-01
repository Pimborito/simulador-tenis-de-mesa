// Los casos de la oficina son los de la pizarra (ayudante, principal y con problemas) y uno con familia, para el portarretratos.
import { CASOS as DE_LA_PIZARRA } from '../../pizarra-01/prueba/casos.js';
import { TRES } from '../../repisa-01/prueba/casos.js';

export const CASOS = [...DE_LA_PIZARRA, { clave: 'principalConFamilia', nombre: 'Con familia', texto: 'Principal con pareja y tres hijos.', situacion: 'principal', preparar: TRES }];
