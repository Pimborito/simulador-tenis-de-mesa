// le agrega a cada partida las decisiones de la semana (inscripciones incluidas), como las guarda el juego
const R=new URL('../../../../../',import.meta.url).href;const {crearJuego}=await import(R+'api/juego.js');const {crearGuardado}=await import(R+'guardado/guardado.js');const A=await import(R+'guardado/almacen.js');const {readFileSync,writeFileSync}=await import('node:fs');
const cubre=JSON.parse(readFileSync('/tmp/vida/cubre.json'));const s=crearGuardado({almacen:(A.crearAlmacenEnMemoria??A.crearAlmacenMemoria)()});const lista=[];
for(const [a,k] of Object.entries(cubre)){const x=k.filter(q=>/^juega:|torneosEnLaSemana|inscripcionesSinJugar|torneosDeAfuera|cursoCompleto|campamento/.test(q));if(!x.length)continue;
 const p=await s.importar(new Uint8Array(readFileSync(`/tmp/vida/partidas/${a}.gz`)));const j=crearJuego({partida:p.partida??p,guardado:s});await j.enviar({tipo:'ajustes',partidosEnVivo:'ninguno'});const r1=await j.enviar({tipo:'decidir',automatico:true});
 const af=(await j.enviar({tipo:'ver',pantalla:'torneosDeAfuera'})).datos;const t=af?.torneos?.find(x=>x.estaSemana&&x.puedeAnotarse);if(t)await j.enviar({tipo:'anotarseAfuera',id:t.id,anotado:true});
 const e=await j.enviar({tipo:'exportar'});if(!e.ok){console.log(a,e.motivo);continue;}writeFileSync(`/tmp/vida/partidas/D-${a}.gz`,Buffer.from(e.base64,'base64'));lista.push('D-'+a);console.log(a,x.join(' '));}
writeFileSync('/tmp/vida/lista2.txt',lista.join('\n'));
