// node juntar.mjs <caso> <semanas>: juega una vida y guarda la partida de justo antes de cada situación nueva
const R=new URL('../../../../../',import.meta.url).href;
const {crearJuego}=await import(R+'api/juego.js');const {crearPartida}=await import(R+'engine/carrera/partida.js');const {empaquetar}=await import(R+'guardado/formato.js');const {comprimir}=await import(R+'guardado/compresion.js');const {writeFileSync,appendFileSync,existsSync}=await import('node:fs');
const [,,caso,max]=process.argv; const C={chico:{semilla:11,arranque:'deChico',edad:10},fuerte:{semilla:3,arranque:'deAdolescente',edad:15,extra:45,plata:3e7,afuera:1},grande:{semilla:21,arranque:'deGrande',edad:20},medio:{semilla:8,arranque:'deAdolescente',edad:15,extra:24,plata:2e6,afuera:1},elite:{semilla:14,arranque:'deGrande',edad:20,extra:62,plata:5e7,afuera:1}}[caso];
const p=crearPartida({semilla:C.semilla,arranque:C.arranque,edad:C.edad}); const u=p.usuario;
if(C.extra){for(const k of Object.keys(u.atributos))u.atributos[k]=Math.min(96,u.atributos[k]+C.extra);for(const k of Object.keys(u.techos))u.techos[k]=Math.max(u.techos[k],Math.min(99,u.atributos[k]+3));} if(C.plata)p.economia.saldo=C.plata;
const j=crearJuego({partida:p});const e=(m)=>j.enviar(m);const ver=async(x,d={})=>(await e({tipo:'ver',pantalla:x,...d})).datos;await e({tipo:'ajustes',partidosEnVivo:'ninguno'});
const visto=new Set(); const cuenta={}; let turno=0; const t0=Date.now();
for(let i=0;i<+max;i++){
  if(C.plata&&p.economia.saldo<C.plata/3)p.economia.saldo=C.plata;
  if(u.edad>=11){const a=(await e({tipo:'estado'})).estado.acciones;for(const id of['pasarAFetemba','pedirClases'])if(a.find(x=>x.id===id)?.disponible)await e({tipo:'accion',id,parametros:{sigueEnTmt:'no'}});}
  await e({tipo:'decidir',automatico:true}); if(u.edad>=12&&i%37===20)for(const t of['tecnico','fisico'])if((await e({tipo:'campamento',tipoDeCampamento:t})).ok)break;
  if(C.afuera){const a=await ver('torneosDeAfuera');const t=a.torneos.find(x=>x.estaSemana&&x.puedeAnotarse);if(t)await e({tipo:'anotarseAfuera',id:t.id,anotado:true});}
  const ini=await ver('inicioJugador');const ins=await ver('inscripciones');const antes=empaquetar(p);const sem=`${p.mundo.anio}-${String(p.mundo.semana).padStart(2,'0')}`;const n0=p.carrera?.torneos?.length??u.carrera.torneos.length;const K=new Set();
  if(u.residencia)K.add('vive:'+u.residencia.tipo);if(ini.escuela?.deVacaciones)K.add('escuela:vacaciones');if(ini.escuela?.sePoneAlDia)K.add('escuela:ponerseAlDia');if(u.estado.lesion)K.add('lesionado');if(u.estado.volviendo)K.add('volviendo');if(p.economia.saldo<0)K.add('enRojo');if(ini.grupoDeCompetencia)K.add('grupo:'+ini.grupoDeCompetencia.clave);if(!u.clubId)K.add('sinClub');
  for(const c of ini.competenciasDeLaSemana)K.add('compite:'+c.tipo);
  let r=await e({tipo:'continuar'});let n=0;const fr=[];
  while(r.estado?.estado==='frenoPendiente'&&n++<25){const f=r.estado.freno;fr.push(f.tipo);K.add('freno:'+f.tipo);for(const a of f.datos?.avisos??[])if(a.clave)K.add(`freno:${f.tipo}:${String(a.clave).replace(/[^a-zA-Z:]/g,'')}`);if(f.opciones.length>3)K.add('freno:muchasOpciones:'+f.tipo);
    let clave='porDefecto';const o=f.opciones;if(['ofertaSponsor','cursoDisponible','ofertaEuropa'].includes(f.tipo)||(f.tipo==='ofertaClub'&&turno++%3===0))clave=o[0].clave;if(f.tipo==='eventoDeVida')clave=o[turno++%o.length].clave;if(f.tipo==='ofertaEntrenador')clave='rechazar';
    const q=await e({tipo:'responder',freno:f.id,clave});r=q.ok?q:await e({tipo:'responder',freno:f.id,clave:'porDefecto'});}
  const T=(p.carrera?.torneos??u.carrera.torneos).slice(n0);for(const t of T)K.add('juega:'+t.tipo+(t.division?'':''));if(T.length>1)K.add('torneosEnLaSemana:'+T.length);
  for(const t of T)if(!ins.torneos.some(x=>x.tipo===t.tipo)&&!ini.competenciasDeLaSemana.some(x=>x.tipo===t.tipo))K.add('juegaSinQueLaLaptopLoDiga:'+t.tipo);
  for(const k of K){cuenta[k]=(cuenta[k]??0)+1;if(visto.has(k))continue;visto.add(k);const a=`/tmp/vida/partidas/${caso}-${sem}.gz`;if(!existsSync(a))writeFileSync(a,Buffer.from(await new Response(await comprimir(antes)).arrayBuffer()));appendFileSync('/tmp/vida/situaciones.jsonl',JSON.stringify({caso,sem,edad:u.edad,k,archivo:`${caso}-${sem}`})+'\n');}
  if(r.estado?.etapa&&r.estado.etapa!=='jugador'){console.log('dejó de ser jugador',sem,u.edad,r.estado.etapa);break;}
}
console.log(caso,p.mundo.anio,p.mundo.semana,'edad',u.edad,Math.round((Date.now()-t0)/1000)+'s',JSON.stringify(cuenta));
