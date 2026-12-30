// Consejos del profe (v0.58): el profe del club le dice al jugador qué le conviene, y antes de un partido en vivo, cómo
// jugarlo. No ve el estado exacto: lo estima con ruido, que baja con la relación, con su nivel y cuando el tema es de su
// especialidad, y su carácter lo inclina (el exigente subestima el cansancio, el contenedor lo exagera). Seguir o no los
// consejos mueve la relación. Lo que hace el motor está en engine/carrera/consejos.js; los textos, acá.

export const CONSEJOS = {
  maximoPorSemana: 2,
  // Un torneo importante cuenta como "cerca" hasta estas semanas antes.
  semanasDeAnticipacion: 3,
  // Importancia de los torneos para el consejo (los que no están no cuentan; desde 2 son importantes).
  torneos: {
    grandSlam: 3, abiertoRepublica: 3, campeonatoArgentino: 3, grandPrix: 3,
    superSerieTC: 2, superSerieMenores: 2, superSerieMaxi: 2, regionalAbierto: 2, challenger: 2,
  },
  // Lo que el profe ve (ya con su ruido y su sesgo) para decir algo.
  umbrales: {
    cansancio: 55, cansancioMuyAlto: 75,
    estres: 55, estresMuyAlto: 70,
    ritmoBajo: 35, ritmoBajoExigente: 45,
    // Un atributo que su estilo valora (peso del estilo desde acá) y que está tantos puntos por debajo de su nivel.
    pesoMinimoDeDebilidad: 0.8, debilidad: 10, margenDelTecho: 5,
    // Semanas seguidas sin ir al club para que el profe lo diga.
    semanasSinClub: 2,
    // Edad desde la que se le habla de campamentos, y cuántos sueldos de campamento tiene que tener de saldo.
    saldoEnCampamentos: 3,
    // Edad desde la que el profe sugiere psicólogo (antes, una charla).
    edadPsicologo: 14, edadAnalisisDeVideo: 14,
  },
  // Cuánto se equivoca el profe: puntos de la escala 0 a 100 (como máximo) al estimar cansancio, estrés, ritmo y atributos.
  ruido: {
    porRelacion: [[0, 14], [50, 8], [100, 3]],
    // Multiplicador según el nivel del profe (el de un club grande ve mejor).
    porNivelDelProfe: [[20, 1.4], [50, 1], [90, 0.7]],
    // Si el tema es de su especialidad ve mejor; si no, igual.
    enSuEspecialidad: 0.7,
    // Cuánto del ruido va a los atributos (los ve más tiempo que el estado del día).
    enAtributos: 0.6,
    // Al estimar a un rival lo conoce menos: se suma esto al ruido (puntos) y se divide por la lectura táctica del profe.
    rivalBase: 9,
  },
  // Qué estado del jugador se le escapa o exagera cada carácter (puntos que suma a lo que ve).
  sesgoPorCaracter: {
    exigente: { cansancio: -8, estres: -6 },
    equilibrado: { cansancio: 0, estres: 0 },
    contenedor: { cansancio: 8, estres: 5 },
  },
  // En qué estimaciones es mejor cada especialidad (ruido × enSuEspecialidad).
  dominioDeLaEspecialidad: {
    fisico: ['cansancio', 'ritmo'],
    cabeza: ['estres'],
    tecnica: ['atributos'],
    tactica: ['rival', 'atributos'],
  },
  // En qué estimación se apoya cada tema (para ver si es de la especialidad del profe).
  temaDeEspecialidad: { descansarMucho: 'cansancio', llegarFresco: 'cansancio', ritmo: 'ritmo', estres: 'estres', afinar: 'atributos', debilidad: 'atributos', debilidadFisica: 'atributos', debilidadMental: 'atributos' },
  // Prioridad de cada tema (el profe dice los dos más altos). La especialidad y el carácter suman.
  prioridad: {
    lesionado: 100, volviendo: 90, descansarMucho: 85, llegarFresco: 80, estres: 70, afinar: 65, ritmo: 60,
    guardarPlata: 58, faltasAlClub: 55, debilidad: 50, campamento: 40, campamentoEnVacaciones: 52,
  },
  prioridadExtra: {
    especialidad: 15, // el tema es de lo suyo
    exigente: { ritmo: 15, faltasAlClub: 15, debilidad: 10 },
    contenedor: { estres: 10, descansarMucho: 10, volviendo: 5 },
  },
  // Seguir o ignorar un consejo y la relación con el profe.
  seguimiento: {
    // Chico a propósito: casi todo lo que aconseja se cumple solo en una semana normal, y a 0,4 la relación de un jugador que entrena
    // normal subía de 68 a 84 por esto; a 0,15 sube unos puntos.
    relacionSiLoSigue: 0.15,
    relacionSiLoIgnora: -0.3,
    // Jugar el plan que le armó el profe antes de un partido en vivo.
    relacionSiSigueElPlan: 0.2,
    // Solo se enoja si el tema pesa (prioridad desde acá) o si lo ignora esta cantidad de semanas seguidas.
    prioridadQueEnoja: 80,
    semanasSeguidasQueEnoja: 3,
  },
  // Qué tan seguro lo dice (0 a 1): con ruido hasta ruidoSeguro es 1 y baja en línea recta hasta 0 en ruidoInseguro. Por debajo
  // del umbral dice "creo que".
  seguridad: { ruidoSeguro: 3, ruidoInseguro: 17, umbralDeDuda: 0.55 },
  // Carga de la semana (pico = carga / habitual) que se toma como "bajó" o "subió" para saber si siguió el consejo.
  carga: { bajoHasta: 0.85, subioDesde: 1.0 },
  // Partido: cómo arma el profe el plan. diferencia = puntos del atributo del rival contra el otro lado.
  partido: {
    diferenciaDeLado: 8, // el revés (o la derecha) del rival está tantos puntos peor que el otro lado: se le juega ahí
    diferenciaParaApretar: 6, // el nivel propio supera al del rival en tanto o más: plan agresivo...
    ataqueParaApretar: 8, // ...si además ataca tanto mejor de lo que bloquea (v0.90.0: a los demás el plan agresivo les cuesta)
    diferenciaParaAsegurar: 8, // el nivel del rival supera al propio en tanto o más: plan seguro
    pesoDeLaRecepcionRival: 0.5, // cuánto del atributo del rival suma a su mejor recepción al elegir el saque
    pesoDelRiesgoDelSaque: 0.4, // cuánto resta de un saque su riesgo cuando el jugador tiene poco saque (v0.80.0)
    pesoDeLaEjecucion: 0.3, // cuánto suma de una tercera bola lo que el jugador domina el atributo del golpe
    pesoDeLaVentaja: 3, // cuánto pesa que su ataque supere (o no) el bloqueo del rival sobre los golpes de más o menos riesgo
    riesgoNeutro: 0.5, // el riesgo de un golpe que no sube ni baja con esa ventaja
    pesoDeLaDefensaRival: 1, // un defensor rival se ataca solo si el ataque propio lo supera por esto o más
  },
};

// Las variantes que usa cada frase se elige al azar (determinista) entre las de la lista. {x} se reemplaza.
const dudas = ['Creo que', 'Me parece que', 'No estoy seguro, pero creo que'];
export const FRASES_DE_DUDA = dudas;

// Por tema: { titulo, caracter: [variantes] }. {cuando} cuándo es el torneo, {sinClub} semanas sin ir al club, {torneo} su nombre, {atributo} el atributo,
// {ejercicio} el ejercicio que sugiere, {zona} la zona lesionada. {o} concuerda con el jugador o la jugadora (o/a).
export const TEXTOS = {
  lesionado: {
    titulo: 'Cuidá la lesión',
    exigente: ['Con la lesión no hay vuelta: kinesiología y nada de apurarte, que después es peor.', 'Te lesionaste, toca paciencia. Hacé la kine en serio y volvemos cuando el cuerpo diga.'],
    equilibrado: ['Estás lesionad{o}: lo mejor es hacer kinesiología y dejar que pase el tiempo.', 'Con la lesión de {zona}, kine y descanso; no apures la vuelta.'],
    contenedor: ['No te preocupes por entrenar: lo que importa es que te recuperes. Kinesiología y a descansar tranquil{o}.', 'Cuidate la {zona}, el resto puede esperar. Hacé kine y no te exijas.'],
  },
  volviendo: {
    titulo: 'Volvé de a poco',
    exigente: ['Ya estás para volver, pero sin pasarte: sesiones suaves y kine hasta que el cuerpo responda.', 'Volvés de la lesión: vamos a ir de menos a más, sin saltear la kine.'],
    equilibrado: ['Estás volviendo de la lesión: conviene bajar la carga unas semanas y seguir con la kine.', 'Todavía estás volviendo; mejor entrenar liviano y cuidarte para no recaer.'],
    contenedor: ['Todavía estás volviendo, así que nada de forzar: poca carga y kine, ya vas a llegar.', 'No te apures en la vuelta; un poco menos de carga y seguimos con la kine.'],
  },
  descansarMucho: {
    titulo: 'Descansá',
    exigente: ['Se te nota el cansancio. Bajá un poco la carga esta semana, así rendís mejor después.', 'Estás fundid{o}; hay que descargar esta semana, no queda otra.'],
    equilibrado: ['Te veo cansad{o}: conviene bajar la carga y meter un par de descansos esta semana.', 'Venís con mucha carga; descansá más esta semana para no lesionarte.'],
    contenedor: ['Estás muy cansad{o}, descansá esta semana y no te preocupes por entrenar de más.', 'Te veo agotad{o}. Esta semana, descanso y poca carga; lo demás espera.'],
  },
  llegarFresco: {
    titulo: 'Llegá fresc{o} al torneo',
    exigente: ['El {torneo} es {cuando}: no llegues con las piernas cargadas, bajá el volumen.', 'Falta poco para el {torneo}. Hay que llegar descansad{o}, así que bajá la carga.'],
    equilibrado: ['Con el {torneo} cerca conviene bajar la carga y llegar fresc{o}.', 'Descarguemos un poco para llegar bien: el {torneo} es {cuando}.'],
    contenedor: ['El {torneo} se acerca, así que descansá y llegá tranquil{o}; con lo que hiciste alcanza.', 'Para el {torneo} lo mejor es llegar descansad{o}: bajá la carga esta semana.'],
  },
  estres: {
    titulo: 'Despejate',
    exigente: ['Se te nota la cabeza saturada. Hablá con un psicólogo o con alguien: así no rendís.', 'Estás pasad{o} de rosca; hay que despejar la cabeza esta semana.'],
    equilibrado: ['Te noto con estrés; conviene hablar con el psicólogo o con el profe esta semana.', 'Venís estresad{o}: dedicale una franja a despejarte, psicólogo o una charla.'],
    contenedor: ['Te veo con la cabeza llena. Charlemos o andá al psicólogo; lo importante sos vos, no el entrenamiento.', 'Estás estresad{o}, y eso pesa. Una charla o el psicólogo esta semana te va a hacer bien.'],
  },
  afinar: {
    titulo: 'Afiná para el torneo',
    exigente: ['Llegás bien al {torneo}. Aprovechá para repasar {ejercicio}, que ahí se ganan puntos.', 'Estás en forma para el {torneo}; no aflojes, pedime {ejercicio}.'],
    equilibrado: ['Llegás bien al {torneo}: pedime {ejercicio} para afinar los detalles.', 'Con el {torneo} cerca y el cuerpo bien, repasemos {ejercicio}.'],
    contenedor: ['Vas bien para el {torneo}; con tranquilidad repasemos {ejercicio} y listo.', 'Estás bien para el {torneo}. Pedime {ejercicio} sin presión, así afinás.'],
  },
  ritmo: {
    titulo: 'Te falta ritmo',
    exigente: ['Te falta ritmo de juego y el {torneo} se acerca. Hay que entrenar más, no te quedes.', 'Estás frí{o}: subí la carga, sumá sesiones y partidos antes del {torneo}.'],
    equilibrado: ['Te veo con poco ritmo para lo que viene; sumá un par de sesiones esta semana.', 'Con el torneo cerca te falta ritmo: entrená un poco más.'],
    contenedor: ['Si te sentís bien, podés sumar algo de entrenamiento: te falta un poco de ritmo.', 'Te falta ritmo, nada grave: unas sesiones más y llegás.'],
  },
  faltasAlClub: {
    titulo: 'Venís faltando',
    exigente: ['Hace {sinClub} semanas que no aparecés por el club. Así no se progresa: venite.', 'No venís al club; no se puede mejorar sol{o}. Esta semana te quiero ver.'],
    equilibrado: ['Hace unas semanas que casi no venís al club. Volvé a entrenar con el grupo.', 'Te estás alejando del club; tratá de venir al menos un par de veces esta semana.'],
    contenedor: ['Hace tiempo que no te veo por el club; si estás ocupad{o} lo entiendo, pero te extraño. Pasá cuando puedas.', 'Venite al club esta semana, aunque sea un rato; el grupo te hace bien.'],
  },
  debilidad: {
    titulo: 'A trabajar: {atributo}',
    exigente: ['Tu {atributo} está flojo para tu nivel y los rivales lo van a ver. Pedime {ejercicio}.', 'Hay que mejorar el {atributo}; es lo que más te frena. Vamos con {ejercicio}.'],
    equilibrado: ['Tu {atributo} está por debajo del resto; pedime {ejercicio} para trabajarlo.', 'Conviene trabajar el {atributo}, que quedó atrás. Probemos con {ejercicio}.'],
    contenedor: ['Podemos ir mejorando de a poco el {atributo}, que quedó un poco atrás. Si querés, pedime {ejercicio}.', 'Sin apuro, pero el {atributo} se puede reforzar con {ejercicio}.'],
  },
  debilidadFisica: {
    titulo: 'A trabajar: {atributo}',
    exigente: ['Te falta {atributo}. Un preparador físico te vendría muy bien.', 'Con ese {atributo} no llegás lejos: andá con el preparador.'],
    equilibrado: ['Tu {atributo} está por debajo de tu nivel; un preparador físico te puede ayudar.', 'Conviene trabajar el {atributo} con un preparador.'],
    contenedor: ['Podrías reforzar el {atributo} con un preparador físico, de a poco.', 'Si te animás, un preparador físico te ayudaría con el {atributo}.'],
  },
  debilidadMental: {
    titulo: 'A trabajar: {atributo}',
    exigente: ['Se te cae el {atributo} en los puntos clave. Hay que trabajarlo, no es negociable.', 'El {atributo} te está costando partidos.'],
    equilibrado: ['Tu {atributo} es lo que más te limita; conviene trabajarlo con ayuda.', 'Hay que mejorar el {atributo}: te puede ayudar un espacio para eso.'],
    contenedor: ['El {atributo} es algo que se va construyendo; podés apoyarte en alguien para trabajarlo.', 'Con paciencia vamos a mejorar tu {atributo}.'],
  },
  guardarPlata: {
    // {torneo} y {Torneo} traen su artículo: 'el Regional Abierto', 'la Súper Serie Menores'.
    titulo: 'Guardá para el torneo',
    exigente: ['{Torneo} es {cuando} y sale {costo}. Si querés estar, {tope}.', '{Cuando} se juega {torneo}: son {costo}. No te lo pierdas por no guardar: {tope}.'],
    equilibrado: ['{Cuando} se juega {torneo} y sale {costo}. Para llegar, {tope}.', 'Ojo con la plata: {torneo} es {cuando} y cuesta {costo}. Hasta ahí, {tope}.'],
    contenedor: ['Me gustaría que juegues {torneo}, que es {cuando} y sale {costo}. Si podés, {tope}.', '{Torneo} es {cuando} y sale {costo}. Para que no te quedes afuera, {tope}.'],
  },
  campamento: {
    titulo: 'Un campamento te haría bien',
    exigente: ['No tenés torneos cerca: aprovechá y andá a un campamento {tipo}, que ahí se progresa.', 'Con tiempo libre, un campamento {tipo} te viene perfecto. Aprovechalo.'],
    equilibrado: ['Sin torneos a la vista, un campamento {tipo} te puede servir para dar un salto.', 'Es buen momento para un campamento {tipo}: no tenés competencias cerca.'],
    contenedor: ['Si podés, un campamento {tipo} te vendría bien para cambiar de aire; no tenés torneos cerca.', 'Un campamento {tipo} es una linda opción ahora que estás tranquil{o}.'],
  },
};

// Partido en vivo: lo que dice el profe antes de salir y entre sets. {el} y {lo} concuerdan con el rival o la rival.
export const TEXTOS_DE_PARTIDO = {
  titulo: 'Plan del profe',
  plan: {
    atacarReves: ['Su revés es lo más flojo: jugale ahí.', 'Mandale a la zona del revés, que ahí sufre.'],
    atacarDerecha: ['Su derecha es lo más flojo: jugale ahí.', 'Mandale a la derecha, que ahí le cuesta.'],
    agresivo: ['Sos mejor que {el}: salí a atacar y no {lo} dejes pensar.', 'Hoy hay que ir al frente; tenés con qué.'],
    seguro: ['Está por encima tuyo: sin arriesgar, que se equivoque {el}.', 'No regales puntos; con orden, y deja{lo} que falle.'],
    equilibrado: ['Es parejo: jugá tu partido sin cambiar nada.', 'Parejo: sin sorpresas, a lo tuyo.'],
  },
  saque: {
    cortoAbajo: 'Sacale corto cortado.', cortoSinEfecto: 'Sacale corto sin efecto.', largoRapido: 'Sacale largo y rápido.', lateral: 'Sacale lateral.',
    penduloCortoCortado: 'Sacale péndulo corto cortado.', penduloInverso: 'Sacale péndulo inverso: no lo lee.', tomahawk: 'Sacale tomahawk, largo y con velocidad.', largoCortado: 'Sacale largo cortado.',
  },
  mezclaElSaque: 'Mezclalo con otros: si lo repetís siempre, se lo va a esperar.',
  tercera: {
    atacarFuerte: 'En la tercera bola, ataque fuerte: no puede con tu golpe.', topSeguro: 'En la tercera bola, top seguro: su bloqueo es bueno.', colocar: 'En la tercera bola, colocá: {el} cierra bien los espacios.',
    salidaConEfecto: 'En la tercera bola, salida con efecto: levantá la pelota cortada con mucho giro.', toqueCorto: 'En la tercera bola, toque corto: saca{lo} de la mesa.',
    flip: 'En la tercera bola, si te la deja corta, flip.', banana: 'En la tercera bola, si te la deja corta, banana.', empujarLargo: 'En la tercera bola, si te la deja corta, empujá largo.',
  },
  // El ajuste entre sets nombra el saque que repite el rival y cómo recibirlo (v0.168.1).
  ajuste: 'Ajuste: usa mucho {saque}; recibilo {recepcion}.',
  ajusteEnDobles: 'Ajuste: {nombre} usa mucho {saque}; recibilo {recepcion}.', // en dobles hay que decir cuál de los dos
  saqueDelRival: {
    cortoAbajo: 'el saque corto cortado', cortoSinEfecto: 'el saque corto sin efecto', largoRapido: 'el saque largo y rápido', lateral: 'el saque lateral',
    penduloCortoCortado: 'el péndulo corto cortado', penduloInverso: 'el péndulo inverso', tomahawk: 'el tomahawk', largoCortado: 'el saque largo cortado',
  },
  recibilo: {
    tocarCorto: 'tocando corto', flip: 'con flip', empujarLargo: 'empujando largo', top: 'con top',
    banana: 'con banana', cortePesado: 'con corte pesado', bloqueoRecepcion: 'bloqueando', contraataque: 'contraatacando',
  },
  ajusteDeSet: 'Vamos {sets}: ',
  // Entre sets, mirando el partido (v0.168.0), cuando no tiene nada que corregir: según cómo van los sets.
  sinAjuste: {
    arriba: ['Vas bien: seguí igual.', 'Así, sin cambiar nada.'],
    abajo: ['Tranquilidad: punto a punto.', 'Jugá tu juego, que esto sigue.'],
    parejo: ['Está parejo: con la cabeza fría.', 'Set a set: seguí metido.'],
    rivalAUnSet: ['No hay margen: jugá cada punto como el último.', 'Ahora es este set: soltate.'],
    usuarioAUnSet: ['Falta un set: no te apures.', 'Lo tenés cerca: jugá igual que hasta acá.'],
  },
  dudaDelPartido: 'No {lo} conozco bien, pero ',
};

// El mismo plan para un partido de dobles o mixto (v0.86.0): habla de los dos rivales y le habla a la pareja. {los} y {ellos} concuerdan con los rivales o
// las rivales. Los saques y las recepciones son los de TEXTOS_DE_PARTIDO: le hablan de su propio golpe.
export const TEXTOS_DE_DOBLES = {
  plan: {
    atacarReves: ['El revés es lo más flojo de esa pareja: jueguen ahí.', 'Por el revés sufren: mándenles la pelota a esa zona.'],
    atacarDerecha: ['La derecha es lo más flojo de esa pareja: jueguen ahí.', 'Por la derecha les cuesta: insistan de ese lado.'],
    agresivo: ['Son mejores que {ellos}: salgan a atacar y no {los} dejen pensar.', 'Hoy la pareja tiene con qué: vayan al frente.'],
    seguro: ['Están por encima de ustedes: sin arriesgar, que se equivoquen {ellos}.', 'No regalen puntos; con orden, y que {los} apure el partido.'],
    equilibrado: ['Es parejo: jueguen lo suyo y dejen lugar rápido.', 'Parejo: pegar, salir y dejarle la mesa a tu pareja.'],
  },
  tercera: {
    atacarFuerte: 'Si te toca la tercera bola, ataque fuerte: no pueden con tu golpe.', topSeguro: 'Si te toca la tercera bola, top seguro: bloquean bien.', colocar: 'Si te toca la tercera bola, colocá: cierran bien los espacios.',
    salidaConEfecto: 'Si te toca la tercera bola, salida con efecto: levantá la pelota cortada con mucho giro.', toqueCorto: 'Si te toca la tercera bola, toque corto: saca{los} de la mesa.',
    flip: 'Si te toca la tercera bola y te la dejan corta, flip.', banana: 'Si te toca la tercera bola y te la dejan corta, banana.', empujarLargo: 'Si te toca la tercera bola y te la dejan corta, empujá largo.',
  },
  dudaDelPartido: 'No {los} conozco bien, pero ',
};
