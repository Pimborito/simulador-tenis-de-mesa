// Revisión del álbum y de la historia de la carrera (v0.101.0): engine/carrera/album.js y api/vistas/historia.js.
// Uso: node pruebas/revisiones/album.js [semilla]
// Qué tiene que dar: todo "ok" y al final "errores 0". Mira que lo ganado llegue en el sobre, se rompa y se pegue; que se guarde; que una partida anterior tenga
// todo pegado; que al renacer sigan los logros; y que la historia de cada año sume lo mismo que el legado y recuerde el nombre de un club que ya no existe.
import { crearPartida, retirarse } from '../../engine/carrera/partida.js';
import { revisarMetas } from '../../engine/metas.js';
import { retirarseDeEntrenador } from '../../engine/carrera/retiro.js';
import { renacer } from '../../engine/carrera/renacer.js';
import { jugarSemana } from '../../engine/carrera/semanaDelUsuario.js';
import { decisionesDeLaSemana, responderFrenos } from '../../engine/carrera/decisorAutomatico.js';
import { empaquetar, desempaquetar } from '../../guardado/formato.js';
import { crearJuego } from '../../api/juego.js';
import { argumento } from './comun.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const semilla = argumento(0, 7);
const copia = (p) => desempaquetar(JSON.parse(JSON.stringify(empaquetar(p))));

console.log('1. El sobre y las figuritas');
const p = crearPartida({ semilla, arranque: 'deGrande', edad: 20 });
const juego = crearJuego({ partida: p, autoguardar: false });
const legado = (j = juego) => j.enviar({ tipo: 'ver', pantalla: 'legado' }).datos;
const lugar = (id, j = juego) => [...legado(j).metas.lista, ...legado(j).logros.lista].find((x) => x.id === id).figurita;
verificar(legado().album.porAbrir.length === 0 && legado().album.pegadas === 0 && lugar('top100Mundial') === 'falta', 'una partida nueva tiene el álbum vacío');
verificar(!juego.enviar({ tipo: 'romperSobre' }).ok && !juego.enviar({ tipo: 'pegarFiguritas' }).ok, 'sin sobres no hay nada para abrir ni para pegar');
p.carrera.mejores.puestoMundial = 40;
revisarMetas(p);
const { porAbrir } = legado().album;
verificar(porAbrir.includes('top100Mundial') && porAbrir.includes('top50Mundial') && lugar('top50Mundial') === 'sobre', `lo que se gana llega en el sobre (${porAbrir.join(', ')})`);
verificar(!juego.enviar({ tipo: 'pegarFiguritas', ids: ['top100Mundial'] }).ok, 'sin romper el sobre no se puede pegar');
const roto = juego.enviar({ tipo: 'romperSobre' });
verificar(roto.ok && roto.figuritas.length === porAbrir.length && legado().album.sueltas.length === porAbrir.length && legado().album.porAbrir.length === 0, 'al romperlo quedan sueltas');
verificar(!juego.enviar({ tipo: 'pegarFiguritas', ids: ['top100Mundial', 'nada'] }).ok && lugar('top100Mundial') === 'suelta', 'si una no está suelta, no pega ninguna');
verificar(juego.enviar({ tipo: 'pegarFiguritas', ids: ['top100Mundial'] }).figuritas.join() === 'top100Mundial' && lugar('top100Mundial') === 'pegada' && lugar('top50Mundial') === 'suelta', 'se pega de a una');
const cargada = crearJuego({ partida: copia(p), autoguardar: false });
verificar(JSON.stringify(legado(cargada).album) === JSON.stringify(legado().album), 'el guardado recuerda dónde está cada una');
verificar(cargada.enviar({ tipo: 'pegarFiguritas' }).ok && legado(cargada).album.pegadas === porAbrir.length, 'y todas juntas');
const vieja = copia(p);
for (const m of vieja.metas.cumplidas) delete m.album;
verificar(legado(crearJuego({ partida: vieja, autoguardar: false })).album.pegadas === porAbrir.length, 'en una partida anterior, lo ganado ya está pegado');

console.log('2. Al terminar la vida');
retirarse(p);
p.usuario.edad = 66;
verificar(retirarseDeEntrenador(p).ok && p.etapa === 'retirado', 'se retira');
const fin = crearJuego({ partida: p, autoguardar: false });
verificar(legado(fin).album.porAbrir.includes('primeraVida') && fin.enviar({ tipo: 'romperSobre' }).ok && fin.enviar({ tipo: 'pegarFiguritas', ids: ['primeraVida'] }).ok, 'ya retirado se abre el último sobre');
verificar(p.vidas[0].metas.every((m) => !('album' in m)), 'el resumen de la vida no guarda lo del álbum');
renacer(p, {});
verificar(lugar('primeraVida', crearJuego({ partida: p, autoguardar: false })) === 'pegada' && p.metas.cumplidas.length === 0, 'al renacer el logro sigue pegado y las metas empiezan de nuevo');

console.log('3. La historia');
const c = crearPartida({ semilla, arranque: 'deChico', edad: 12 });
for (let s = 0; s < 110; s += 1) responderFrenos(c, jugarSemana(c, decisionesDeLaSemana(c)).frenos);
const jc = crearJuego({ partida: c, autoguardar: false });
const h = () => jc.enviar({ tipo: 'ver', pantalla: 'historia' }).datos;
const { anios, rivales, club } = h();
verificar(anios.length === 2 && anios.every((a) => a.club.nombre && a.division && a.partidos >= a.ganados), `dos años: ${anios.map((a) => `${a.anio}, ${a.edad} años, ${a.club.nombre}, ${a.division}, ${a.ganados} de ${a.partidos}, ${a.titulos.map((t) => `${t.texto} ×${t.veces}`).join(' y ') || 'sin títulos'}`).join(' | ')}`);
const enLosAnios = (clave) => anios.reduce((s, a) => s + (a.titulos.find((t) => t.clave === clave)?.veces ?? 0), 0);
const antesDeHoy = { ...c.carrera.ultimosTitulos, nacionales: c.carrera.ultimosContadores.titulosNacionales, abiertos: c.carrera.ultimosContadores.titulosAbiertos };
verificar(Object.entries(antesDeHoy).every(([clave, n]) => enLosAnios(clave) === n), 'los títulos de los años suman los de la carrera hasta el último cierre');
verificar(anios.reduce((s, a) => s + a.partidos, 0) === c.carrera.ultimosContadores.partidos, 'y los partidos también');
const cruces = Object.values(c.usuario.cruces).map((x) => x.partidos);
verificar(rivales.length === Math.min(7, cruces.length) && rivales[0].partidos === Math.max(...cruces) && rivales.every((r, i) => r.nombre && (i === 0 || r.partidos <= rivales[i - 1].partidos)), `los rivales, del más jugado al menos: ${rivales.slice(0, 3).map((r) => `${r.nombre} (${r.ganados} de ${r.partidos}, ${r.club?.nombre ?? 'sin club'}, ${r.edad ?? '?'} años)`).join('; ')}`);
verificar(club.id === c.usuario.clubId, 'y el club de hoy');
const elClub = c.carrera.anios[0].clubId;
const nombre = c.mundo.clubes.find((x) => x.id === elClub).nombre;
c.mundo.clubes = c.mundo.clubes.filter((x) => x.id !== elClub);
verificar(h().anios[0].club.nombre === nombre, `si el club desaparece, la historia recuerda "${nombre}"`);
for (const a of c.carrera.anios) delete a.club;
verificar(/ya cerró/.test(h().anios[0].club.nombre), 'y si no se había guardado, lo dice sin mostrar el código');

console.log(`\nerrores ${errores}`);
process.exitCode = errores ? 1 : 0;
