// Revisión de la beca de proyección (v0.159.0): engine/carrera/becaDeProyeccion.js. Uso: node pruebas/revisiones/beca-de-proyeccion.js
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira quién la gana, con qué, la renovación, que se termine y lo que descuenta cada viaje.
import { revisarLaBeca, laBecaCubre, usarLaBeca } from '../../engine/carrera/becaDeProyeccion.js';
import * as comun from './enVivoComun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };

const p = comun.figura({ semilla: 3, edad: 20 });
p.usuario.edad = 17;
const { id } = p.usuario;
const anio = p.mundo.anio;
p.mundo.internacional.seleccion.porAnio[anio] = {};
const titular = (si) => { p.mundo.internacional.seleccion.porAnio[anio]['sub19-m'] = { titulares: si ? [id] : [], suplentes: [] }; };
const medalla = { continentales: [{ nombre: 'el Sudamericano Juvenil', competencias: [{ prueba: 'individual', argentinos: [{ ids: [id], nivel: 2, llave: 'A' }] }] }] };
const equipos = { continentales: [{ nombre: 'el Sudamericano Juvenil', competencias: [{ prueba: 'equipos', argentinos: [{ ids: [id], nivel: 1, llave: 'A' }] }] }] };
const revisar = (r, semana, a = anio) => revisarLaBeca(p, r, a, semana).map((x) => x.que);

titular(false);
verificar(revisar(medalla, 10).length === 0, 'sin ser titular no la gana');
titular(true);
verificar(revisar({}, 10).length === 0, 'ni sin mérito');
verificar(revisar(equipos, 10).length === 0, 'la de equipos no alcanza');
verificar(revisar(medalla, 10).join() === 'ganada' && /Sudamericano/.test(p.usuario.becaDeProyeccion.motivo), 'titular con final individual: la gana');
verificar(!laBecaCubre(p.usuario, 'local') && laBecaCubre(p.usuario, 'america'), 'cubre los de afuera');
verificar(usarLaBeca(p.usuario, 'otroContinente') && !usarLaBeca(p.usuario, 'otroContinente') && [1, 2, 3].every(() => usarLaBeca(p.usuario, 'america')) && !usarLaBeca(p.usuario, 'america'), '4 viajes, 1 fuera de América');
verificar(revisar(medalla, 30).length === 0 && p.usuario.becaDeProyeccion.usados === 4, 'otra medalla en el año no le devuelve viajes');
p.mundo.internacional.seleccion.porAnio[anio + 1] = p.mundo.internacional.seleccion.porAnio[anio];
verificar(revisar({}, 10, anio + 1).join() === 'renovada' && p.usuario.becaDeProyeccion.usados === 0, 'si volvió a rendir, al año se renueva');
p.mundo.internacional.seleccion.porAnio[anio + 2] = p.mundo.internacional.seleccion.porAnio[anio];
verificar(revisar({}, 10, anio + 2).join() === 'perdida' && !p.usuario.becaDeProyeccion, 'si no, se termina');
p.usuario.edad = 22;
verificar(revisar(medalla, 20).length === 0, 'desde los 22 no la gana');
console.log(`\nerrores ${errores}`);
