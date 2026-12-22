// Revisión de los textos que hablan de una persona (v0.84.1): engine/textos.js y los textos del profe, del plan de la semana, del centro, del principal y
// de la propuesta. Uso: node pruebas/revisiones/textos.js
// Qué tiene que dar: todo "ok"; cada línea empieza con "ok" o "MAL" y al final dice "errores 0". Mira que a una jugadora se le hable en femenino y a un
// jugador en masculino, que un rival y una rival concuerden, que no quede ninguna variable sin completar y que nada esté escrito fijo en masculino.
import { llenar, llenarOraciones, concordancia, concordanciaDeVarios } from '../../engine/textos.js';
import { TEXTOS, TEXTOS_DE_PARTIDO, TEXTOS_DE_DOBLES } from '../../data/consejos.js';
import { TEXTOS_DEL_PLAN, AVISOS_DEL_PLAN, SUGERENCIAS_DEL_PLAN } from '../../data/planDelProfe.js';
import { TEXTOS_DEL_CENTRO } from '../../data/semanaDelCentro.js';
import { TEXTOS_DEL_PRINCIPAL, DUDAS_DEL_PRINCIPAL } from '../../data/consejosDelPrincipal.js';
import { TEXTOS_DE_LA_PROPUESTA, PROPUESTA_DE_LA_SEMANA, MOTIVOS_AFUERA } from '../../data/propuestaDeLaSemana.js';
import { crearPartida } from '../../engine/carrera/partida.js';
import { consejosDeLaSemana, consejoDePartido, consejoDeDobles } from '../../engine/carrera/consejos.js';
import { planDelProfe, avisoDelPlan } from '../../engine/carrera/planDelProfe.js';
import { planDelCentro } from '../../engine/carrera/semanaDelCentro.js';

let errores = 0;
const verificar = (cond, texto) => { if (!cond) errores += 1; console.log(`   ${cond ? 'ok ' : 'MAL'} ${texto}`); };
const todos = (x) => (typeof x === 'string' ? [x] : Object.values(x ?? {}).flatMap(todos));
const MASCULINO = /\b(lesionad|cansad|agotad|fundid|estresad|descansad|recuperad|ocupad|cargad|pasad|tranquil|fresc|tens|bajonead|floj|sol)o\b|\bfrío\b/i;
const FEMENINO = /\b(lesionad|cansad|agotad|fundid|estresad|descansad|recuperad|ocupad|cargad|tranquil|fresc)a\b/i;

console.log('1. Los datos');
{
  const grupos = { TEXTOS, TEXTOS_DE_PARTIDO, TEXTOS_DE_DOBLES, TEXTOS_DEL_PLAN, AVISOS_DEL_PLAN, SUGERENCIAS_DEL_PLAN, TEXTOS_DEL_CENTRO, TEXTOS_DEL_PRINCIPAL, DUDAS_DEL_PRINCIPAL, TEXTOS_DE_LA_PROPUESTA, OJO: PROPUESTA_DE_LA_SEMANA.ojo, MOTIVOS_AFUERA };
  // "flojo" también se dice de un atributo o de un golpe ("tu revés está flojo", "lo más flojo"): ahí no habla de la persona (ni en "eso no se arregla solo").
  const fijos = Object.entries(grupos).flatMap(([nombre, g]) => todos(g).filter((t) => MASCULINO.test(t.replace(/(lo más|está|algo|nada) flojo|eso no se arregla solo/gi, ''))).map((t) => `${nombre}: ${t}`));
  verificar(fijos.length === 0, `ningún texto quedó fijo en masculino${fijos.length ? `: ${fijos.join(' / ')}` : ''}`);
  verificar(llenar('{alumno} está cansad{o}', { alumno: 'Ana', ...concordancia({ sexo: 'f' }) }) === 'Ana está cansada' && llenar('Jugale a {el}', concordancia({ sexo: 'm' })) === 'Jugale a él', 'las variables concuerdan');
  verificar(llenarOraciones('{x} va. {x} viene.', { x: 'ella' }) === 'Ella va. Ella viene.', 'y las oraciones empiezan con mayúscula');
}

console.log('\n2. Lo que se le dice al jugador');
{
  const estados = [
    (e) => { e.cansancio = 100; }, (e) => { e.estres = 100; }, (e) => { e.cansancio = 60; },
    (e) => { e.lesion = { zona: 'hombro', gravedad: 'media', semanasRestantes: 5 }; }, (e) => { e.volviendo = { zona: 'hombro', semanasRestantes: 3 }; },
  ];
  for (const sexo of ['f', 'm']) {
    const dichos = [];
    for (const [i, cambiar] of estados.entries()) {
      const p = crearPartida({ semilla: 7, arranque: 'deAdolescente', sexo });
      const profes = p.mundo.clubes.find((c) => c.id === p.usuario.clubId).profes;
      Object.assign(p.usuario.estado, { cansancio: 10, estres: 10 });
      cambiar(p.usuario.estado);
      for (const caracter of ['exigente', 'equilibrado', 'contenedor']) for (let semana = 1; semana <= 12; semana++) {
        for (const x of profes) x.caracter = caracter;
        p.mundo.semana = semana;
        dichos.push(...consejosDeLaSemana(p).consejos.flatMap((c) => [c.titulo, c.texto]));
        for (const plan of [planDelProfe(p), planDelCentro(p)]) dichos.push(plan.texto, ...plan.motivos.map((m) => m.texto), ...plan.sugerencias.map((s) => s.texto));
        for (const antes of ['normal', 'cansado', 'fundido', 'lesionado']) { const aviso = avisoDelPlan(p, antes); if (aviso) dichos.push(aviso.texto); }
        const rival = p.mundo.jugadores.find((j) => j.sexo === (i % 2 ? 'f' : 'm') && j.id !== p.usuario.id);
        dichos.push(consejoDePartido(p, p.usuario, rival).texto);
      }
    }
    const texto = [...new Set(dichos)];
    const mal = texto.filter((t) => (sexo === 'f' ? MASCULINO : FEMENINO).test(t.replace(/(lo más|está|algo|nada) flojo|(piernas|cabeza) \w+a/gi, '')) || /[{}]|undefined/.test(t));
    verificar(mal.length === 0 && texto.some((t) => (sexo === 'f' ? FEMENINO : MASCULINO).test(t)), `a ${sexo === 'f' ? 'una jugadora' : 'un jugador'} (${texto.length} textos distintos)${mal.length ? `: ${mal.join(' / ')}` : `: "${texto.find((t) => (sexo === 'f' ? FEMENINO : MASCULINO).test(t))}"`}`);
  }
}

console.log('\n3. Lo que se dice del rival');
{
  const p = crearPartida({ semilla: 7, arranque: 'deAdolescente' });
  const deTodos = (sexo) => p.mundo.jugadores.filter((j) => j.sexo === sexo && j.id !== p.usuario.id).map((j) => consejoDePartido(p, p.usuario, j).texto).join(' ');
  verificar(/\b(ella|dejala|la dejes|sacala)\b/.test(deTodos('f')) && !/\b(él|dejalo|lo dejes|sacalo|lo conozco)\b/.test(deTodos('f')), 'de una rival se habla en femenino');
  verificar(/\b(dejalo|lo dejes|sacalo)\b|él/.test(deTodos('m')) && !/\b(ella|dejala|la dejes|sacala|la conozco)\b/.test(deTodos('m')), 'y de un rival en masculino');
  p.usuario.atributos.bloqueo = 5; // que ataque mejor de lo que bloquea: así también salen las frases de ir al ataque (v0.90.0)
  const deParejas = (...sexos) => {
    const [companero, ...otros] = p.mundo.jugadores.filter((j) => j.id !== p.usuario.id);
    const tomar = (sexo, k) => { const lista = otros.filter((j) => j.sexo === sexo); return lista[k % lista.length]; };
    return Array.from({ length: 60 }, (_, k) => consejoDeDobles(p, p.usuario, companero, [tomar(sexos[0], k), tomar(sexos[1], k + 1)]).texto).join(' ');
  };
  const [ellas, ellos, mixta] = [deParejas('f', 'f'), deParejas('m', 'm'), deParejas('f', 'm')];
  verificar(/\b(ellas|las conozco|las dejen|sacalas)\b/.test(ellas) && !/\b(ellos|los conozco|los dejen|sacalos)\b/.test(ellas), 'de una pareja de mujeres, en femenino');
  verificar([ellos, mixta].every((t) => /\b(ellos|los conozco|los dejen|sacalos)\b/.test(t) && !/\b(ellas|las conozco|las dejen|sacalas)\b/.test(t)) && ![ellas, ellos, mixta].some((t) => /[{}]|undefined/.test(t)), 'y de una de varones o mixta, en masculino');
  verificar(concordanciaDeVarios([{ sexo: 'f' }, { sexo: 'm' }]).ellos === 'ellos', 'una mixta concuerda en masculino');
}

console.log(`\nerrores ${errores}`);
process.exit(errores ? 1 : 0);
