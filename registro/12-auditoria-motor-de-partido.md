# Auditoría del motor de partido (17/12/2026)

Pedido: evaluar si el jugador puede construir el punto completo, golpe a golpe, con la animación 3D que se detiene antes de cada golpe suyo. Solo investigación: no se cambió nada del motor. Todo lo medido está en el anexo y se puede repetir (los números salen de simular partidos de 5 sets con el motor de la v0.58.3).

## Conclusión corta

1. **El motor de hoy no tiene con qué sostener un punto interactivo con profundidad.** Cada golpe es una tirada de error que depende de la habilidad, de un número de dificultad de la pelota anterior (`calidad`) y del riesgo del golpe elegido. No hay efecto, velocidad, altura, profundidad ni posición de los jugadores. La zona (derecha, medio, revés) casi no cuenta.
2. **La repetición que se siente tiene causas medibles**, no solo de interfaz: el jugador decide 1,35 veces por punto (saque o recepción, y a veces la tercera bola) entre opciones que cambian poco el resultado; hay opciones que nunca conviene y estrategias seguras que casi siempre ganan; la zona "medio" es siempre la mejor; y la IA rival no se adapta nunca.
3. **Lo bueno:** la estructura del punto (saque, recepción, tercera, peloteo), el registro de golpes, la interfaz de decisores y el sistema de partido en vivo por repetición determinista aguantan decidir golpe a golpe sin cambiar de arquitectura. Cuesta poco (milésimas de segundo).
4. **Recomendación:** no tocar el motor que simula al resto del mundo (61 % del tiempo de un año simulado se va en partidos). Armar un **motor de punto detallado**, aparte, para los partidos del usuario, con estado de pelota, catálogo ampliado, posicionamiento e IA que se adapta, calibrado para dar las mismas probabilidades de ganar por diferencia de nivel que el motor rápido. En etapas, con una primera muy barata que ya permite probar el circuito de animación y decisión.

## 1. Resolución de los puntos

**Cómo se calcula hoy un golpe** (`engine/partido/punto.js`, `habilidad.js`, `data/golpes.js`):

- Un punto es una cadena: saque → recepción → tercera bola → peloteo libre (hasta 40 golpes). El encabezado del archivo habla de una "cuarta", pero el código no la distingue: desde el golpe 4 todo es peloteo.
- El saque falla con una probabilidad propia (`sigmoide` de la habilidad de saque y el riesgo del saque). Los demás golpes fallan con `probabilidadError`: un sigmoide de la habilidad del que pega, la dificultad de la pelota que le llegó (×3), el riesgo del golpe elegido (×2,2), una constante (−3,4) y un ajuste.
- Si no falla, deja una pelota de calidad `calidadBase` del golpe, más un poco por la habilidad, menos un 22 % de la dificultad que recibió, más ruido. Esa calidad es la dificultad que recibe el rival.
- La habilidad efectiva (`habilidadEfectiva`) mezcla el atributo del golpe, las piernas (peso 0,18 en singles), la forma del día, el cansancio por sets jugados (según resistencia), los nervios en puntos clave (según cabeza y estrés), las lesiones y el empuje del coucheo.

**Qué información pasa de un golpe al siguiente:** solo tres cosas: la `calidad` (un número), la `zona` y si la pelota viene cortada (`cortada`, un booleano). Más, para la recepción, el tipo de saque (que entra en una tabla de efectividad de 4×4). El tipo de golpe anterior no pasa, ni el efecto, ni la altura, ni dónde quedó cada jugador.

**Qué decide la duración y el final del punto:** nada más que quién falla primero. No hay golpes imposibles: con la dificultad al máximo la probabilidad de error sigue en el orden de 55 a 65 %, según el golpe. Un "ganador" (`final: 'ganador'`) es solo un error del rival ante una pelota de calidad 0,66 o más; es una etiqueta, no un mecanismo. Si el punto llega a 40 golpes lo define la resistencia (pasa en menos de 1 % de los puntos).

**Cómo se ven los puntos hoy** (partidos parejos, 400 por fila):

| | Parejos 60 | Parejos 80 | Parejos 40 | 75 contra 60 |
|---|---|---|---|---|
| Golpes por punto | 4,5 | 4,6 | 4,5 | 4,5 |
| Terminan en error de recepción | 28,5 % | 30,6 % | 25,4 % | 29,6 % |
| Terminan en error de tercera | 15,8 % | 15,2 % | 17,1 % | 16,3 % |
| Terminan en error de peloteo | 54,5 % | 53,9 % | 54,4 % | 53,1 % |
| Puntos con "ganador" | 15,9 % | 30,8 % | 10,6 % | 25,9 % |
| Gana el que saca | 60,8 % | 63,0 % | 58,0 % | 60,9 % |

Lo que dicen: **el largo del punto no cambia con el nivel** (4,5 golpes con jugadores de 40 o de 80), así que un partido de élite se juega igual de largo que uno de principiantes; casi todo punto es un error (69 a 86 %); y el que saca gana 61 % de los puntos (en el tenis de mesa real la ventaja del que saca es bastante menor; no está medido acá y conviene confirmarlo con datos reales antes de recalibrar).

- **Existe y es aprovechable:** la cadena de fases, el registro `golpes` (quien, pegador, fase, golpe, zona, calidad, resultado), `habilidadEfectiva` (forma, cansancio, nervios, lesiones), la regla real de sets, saque y puntos clave. Nada fuera de `engine/partido/` y de las pruebas lee `golpes`, `puntos` o `estadisticas`, así que el formato del registro se puede cambiar sin romper nada.
- **Hay que ampliar:** que el punto termine por algo más que "fallar" (pelotas ganadoras de verdad, errores forzados distinguidos de los no forzados, pelotas que obligan a un golpe defensivo).
- **Habría que rediseñar:** la "calidad" como un solo número (ver apartado 2).

## 2. Características de la pelota

| Característica | Hoy | Falta |
|---|---|---|
| Efecto (tipo) | Solo implícito en el nombre del saque (`cortoAbajo`) y un booleano `cortada` tras un corte. Alimenta una tabla de efectividad saque × recepción y un −0,06 al atacar una cortada. | Efecto como dato de la pelota: sin efecto, abajo (backspin), arriba (topspin), lateral, mixto. |
| Intensidad del efecto | No existe. | Un valor continuo (0 a 1) que condicione qué golpes sirven y cuánto cuesta cada uno. |
| Velocidad | Implícita en `riesgo` y `calidadBase` del golpe. | Valor propio: determina el tiempo para reaccionar y la dificultad. |
| Altura | No existe. | Pelota alta (se puede rematar), a la altura de la red, rasante (hay que levantarla). |
| Profundidad | Solo en los nombres ("corto", "largo") y en la tabla saque × recepción. No es un dato de la pelota. | Corta / media / larga: decide si se puede atacar con fuerza o hay que tocar. |
| Dirección | Tres zonas (derecha, medio, revés) y nada más. | Zonas más finas (codo, ángulo abierto) y su sentido relativo al que recibe y a su mano. |
| Calidad | Un número de 0,05 a 1,2. Es la única medida de qué tan difícil es devolver la pelota. | Pasa a ser una consecuencia de las demás características, no el dato principal. |
| Trayectoria | No existe (se resuelve por probabilidad, no por física). | Para la animación 3D hace falta un origen, un destino y un punto más alto; se pueden derivar de las demás características. |

**La zona casi no cuenta.** Solo la usa quien devuelve con un golpe de "lado" (top, ataque, tercera fuerte o segura): si la pelota va a su derecha usa el atributo derecha, si va a su revés usa el revés, y si va al medio usa el menor de los dos menos 2. Para bloqueo, corte, juego corto y recepción la zona no cuenta. Y no cambia la dificultad de la pelota ni el lugar del próximo golpe.

- **Existe y es aprovechable:** `calidad` como resumen, la tabla `EFECTIVIDAD_RECEPCION` (es un anticipo de "golpe condicionado por la pelota recibida"), el booleano `cortada`.
- **Hay que ampliar:** todo lo de la tabla en "Falta".
- **Habría que rediseñar:** pasar de `calidad` escalar a una pelota con estado. Es lo que cambia más cosas.

## 3. Posicionamiento

**No existe.** Los jugadores no tienen lugar en la mesa, ni equilibrio, ni recuperación, ni "espacios descubiertos". Lo más cercano: las piernas pesan 18 % en la habilidad del golpe (más en dobles) y hay una penalidad por lesión.

Consecuencias: un golpe fuerte no deja al que pega fuera de posición; mandar la pelota lejos no obliga a correr; no hay defensores que se ubiquen lejos de la mesa y atacantes que jueguen cerca; no existe "dejarlo descubierto y cerrar el punto".

- **Existe y es aprovechable:** el atributo `piernas`, el estilo del jugador (atacante, allround, defensor), la mano (`mano`, hoy solo se usa en dobles).
- **Hay que ampliar:** nada: no hay base.
- **Habría que rediseñar:** el punto pasa a tener estado por jugador (distancia a la mesa, desplazamiento lateral, equilibrio de 0 a 1) que se actualiza golpe a golpe, depende de `piernas` y de la dificultad de la pelota, y condiciona qué golpes están disponibles y cuánto cuestan. Es el módulo más nuevo y el que más aporta a la profundidad táctica.

## 4. Variedad técnica y táctica

El catálogo tiene **15 golpes**: 4 saques, 4 recepciones, 3 terceras bolas y 4 de peloteo. Sus diferencias reales son tres números (riesgo, calidad base, atributo que usan) y, para la recepción, la tabla contra cada saque.

- Los 4 saques usan el mismo atributo (`saque`) y difieren solo en riesgo y calidad base.
- `top` existe como recepción y como peloteo, y `topSeguro` como tercera: casi lo mismo con otro nombre y otros números.
- Los golpes no están agrupados por función. Se pueden reconocer así: **construcción** (top, topSeguro, tocarCorto, colocar, empujarLargo), **definición** (ataque, atacarFuerte, flip), **transición** (bloqueo, flip) y **defensa** (corte, bloqueo), pero el motor no lo sabe: no hay una función para cada golpe.

**¿Hay opciones que dominen?** Sí. Medido forzando una sola opción para el jugador contra la IA en partidos parejos (500 partidos cada una, puntos ganados / partidos ganados):

| Fase | Opción forzada | Puntos | Partidos |
|---|---|---|---|
| (referencia) | Lo que elige la IA | 50,0 % | 49 % |
| Saque | `largoRapido` siempre | 51,4 % | 60 % |
| Saque | `cortoSinEfecto` siempre | 48,4 % | 40 % |
| Recepción | `top` siempre | 45,8 % | 22 % |
| Recepción | `flip` siempre | 47,7 % | 33 % |
| Tercera | `atacarFuerte` siempre | 48,2 % | 38 % |
| Tercera | `colocar` siempre | 50,2 % | 49 % |
| Peloteo | `bloqueo` siempre | 51,6 % | 63 % |
| Peloteo | `ataque` siempre | 47,3 % | 31 % |

Lectura: hay **opciones que nunca conviene** (recepción top, ataque siempre) y una **estrategia segura que gana** (bloquear todo). Como la mayoría de los puntos se pierden por error, jugar seguro siempre es casi lo mejor. Y la diferencia entre la mejor y la peor opción de una fase es de 2 a 4 puntos porcentuales por punto, o sea de 20 a 30 puntos en el partido: pesa mucho, pero siempre en la misma dirección, así que no hay dilema.

**La zona, además, tiene una trampa.** Con un rival cuyo revés es 20 puntos más flojo (45 contra 65): mandar todo al revés da 71 % de partidos ganados, pero mandar todo **al medio** da 76 %, porque el medio siempre usa "el menor de los dos lados menos 2". El medio es siempre la mejor zona contra cualquiera. Mandar a la derecha (el lado fuerte) da 49 %, o sea que elegir bien entre los dos lados sí importa, pero el medio le gana a los dos.

- **Existe y es aprovechable:** los 15 golpes y sus números sirven de punto de partida para balancear un catálogo más grande; los planes tácticos (`PLANES_TACTICOS`).
- **Hay que ampliar:** más golpes (ejemplos: toque corto y largo con efecto, flip, remate, contraataque, bloqueo activo y pasivo, defensa alta, saques con distintos efectos y ubicaciones) y que cada uno tenga **condiciones de uso según la pelota recibida** (por ejemplo, no se puede rematar una pelota baja y corta; contra una pelota con mucho efecto abajo el top es muy arriesgado).
- **Habría que rediseñar:** el balance. Para que no haya una opción que gane siempre, cada golpe necesita un costo y un beneficio que dependan del contexto (pelota, posición, rival).

## 5. Inteligencia artificial

- **Cómo juega:** `crearDecisorIA` elige golpe y zona al azar con pesos. Los pesos salen de un **perfil táctico** que se sortea una vez por jugador (cuánto saca corto, cuánto usa el flip, y qué zonas) y de un **plan** (equilibrado, agresivo, seguro, atacar revés, atacar derecha). El estilo suma peso a algunos golpes (el defensor corta y empuja más, el atacante busca top y flip).
- **Lo que usa para ser más inteligente:** la recepción se adapta al saque recibido (con la lectura táctica, usando la misma tabla de efectividad). La zona: con probabilidad `lecturaTactica/180` ataca el lado débil del rival (lo lee de sus atributos reales, no de lo observado). La tercera y el peloteo se adaptan a la dificultad de la pelota.
- **Qué no hace:** no mira lo que el rival hizo en el partido. El motor sí **anota** los saques y recepciones de cada jugador (`ctx.observaciones`) y la API se las muestra al usuario como "tendencias del rival", pero **la IA no lee las del usuario**. Tampoco registra el peloteo. No cambia de táctica durante el partido (salvo los entrenadores con `planDelEntrenador`, que cambian el plan entre sets a quienes tienen entrenador). No recuerda partidos anteriores contra el mismo jugador (hay un registro de cruces, `engine/carrera/rivales.js`, que hoy no usa).
- **Consecuencia:** cualquier patrón que funcione una vez (saque largo rápido, bloqueo, al medio) funciona siempre. Es una de las causas de la repetición.

- **Existe y es aprovechable:** el perfil táctico, los planes, `tendenciasDescubiertas`, los registros de observaciones, el sistema de planes del entrenador y los consejos del profe (v0.58), que ya miran tendencias.
- **Hay que ampliar:** que la IA lea sus propias observaciones del rival (frecuencia de lo que hizo el usuario en las últimas jugadas), con una velocidad de lectura según `lecturaTactica`; que cambie los pesos de su perfil según qué le funcionó; que elija entre alternativas contando con la posición y la pelota (cuando existan).
- **Habría que rediseñar:** nada: se amplía sobre lo que hay. Lo nuevo es una memoria de partido (y, si se quiere, entre partidos con el mismo rival).

## 6. Interactividad

**Lo que hay ya sirve:**

- El partido del usuario se juega con `jugarPartidoPorPasos` (un generador que se detiene después de cada punto) y el decisor tiene una función por fase (`elegirSaque`, `elegirRecepcion`, `elegirTercera`, `elegirPeloteo`). `api/enVivo.js` pide decisión al usuario en las tres primeras y en `elegirPeloteo` deja a la IA: **está a una línea de pedirle también el peloteo**.
- El mecanismo para detenerse es **repetición determinista**: se guarda una foto de los dos jugadores y el estado del azar al empezar el partido, se anotan las respuestas y, ante cada decisión, se rejuega el partido desde el principio con esas respuestas hasta que falte una (`PausaDelPartido`). No requiere que el motor sea un generador a nivel de golpe. Funciona con cualquier cantidad de decisiones y permite deshacer (basta con sacar la última respuesta).
- Los modos `ninguno`, `importantes` y `todos` (qué partidos se juegan en vivo) y la opción "simular el resto" existen.

**Cuántas decisiones habría:**

| | Hoy | Una por golpe |
|---|---|---|
| Por punto | 1,35 (saque o recepción, y la tercera si saca y llega) | 2,25 |
| Por partido (60 contra 60, 78 puntos) | unas 105 | unas 175 |
| Tope actual (`decisionesMaximas`) | 400 | 400 (alcanza, también con mejor de 7: unas 250 estimadas) |

No es un salto grande en cantidad: el cambio importante es la calidad de cada decisión (qué información tiene y qué consecuencia).

**Qué necesitaría la interfaz 3D** (lo que `ver`/el freno `partidoEnVivo` tendría que entregar):

1. Los golpes del punto en orden, con quién pega, la fase, el golpe, la zona, la calidad y el resultado (hoy el motor los calcula en `punto.js` y se pierden: `partido.js` no los pasa en el paso `punto` y `api/enVivo.js` solo da el marcador de cada punto).
2. Para animar: dónde está cada jugador antes y después de cada golpe, de dónde sale la pelota y adónde llega (en coordenadas de la mesa), cuánto tarda y cómo viaja (velocidad, altura, efecto). Hoy no existe nada de esto: hay que producirlo en el motor.
3. En la decisión: cuál es la pelota que llega (sus características), dónde está el jugador, qué golpes están disponibles y cuáles no (con el motivo), y una pista del riesgo y la recompensa de cada uno (más o menos precisa según `lecturaTactica`).
4. Al terminar el punto: motivo del cierre (error no forzado, forzado, ganador, error de saque) y la línea de cómo se perdió o ganó.

**Niveles de intervención** que conviene conservar (hoy el modo elige *qué partidos*; haría falta otro eje, *cuánto*):

- Simular (todo automático); solo el plan; **clave** (como hoy: saque, recepción y tercera); **puntos importantes golpe a golpe** (la IA juega con el plan del usuario y se detiene solo cuando `puntoClave` o cuando hay una pelota que ofrece de verdad más de una opción); **todos los golpes**. El `pedir()` actual ya permite mezclar (cada fase pregunta o cae en la IA según una regla) y "simular el resto".

**Sobre el pedido de GPT del 17/12** (exponer los puntos nuevos de singles con sus golpes): **es viable y barato.** `punto.js` ya entrega `golpes` y `final`; `partido.js` los tiene al lado del `yield` del paso `punto` y solo hay que agregarlos al objeto que devuelve; `api/enVivo.js` los pasaría a `ultimosPuntos` con un identificador estable (partido, set, número de punto). No cambia el azar ni las decisiones. Es independiente del historial persistente (pedido del 16/12, que es otra cosa: guardar los partidos del usuario en la partida, con peso y migración de formato).

- **Existe y es aprovechable:** todo el circuito de decisión, repetición, deshacer y simular.
- **Hay que ampliar:** el contenido de la decisión y de lo que se entrega por golpe; los niveles de intervención; subir `decisionesMaximas`.
- **Habría que rediseñar:** nada del circuito. Una cosa a decidir: **partido a medias en el guardado**. Hoy no se puede guardar mientras hay un partido en vivo (la sesión lo guarda solo en memoria). Con partidos de 175 decisiones y animación, perder el partido al cerrar la app en el celu es un problema. Es posible (la foto de los jugadores y las respuestas son datos simples), pero requiere subir el formato de guardado.

## 7. Impacto técnico

**Rendimiento.**

- El motor rápido actual cuesta unos 0,5 a 1,1 ms por partido (7 a 15 µs por punto) en esta máquina. En un año simulado del mundo (27 s con perfilador), el 61 % del tiempo está en partidos, 48 % en `jugarPunto` y 23 % solo en `elegirPonderado`. Son del orden de 15.000 partidos por año (estimado: 16,6 s de partidos divididos por un milisegundo).
- **Consecuencia:** cualquier costo que se le agregue por golpe al motor general se paga en todos los partidos del mundo. Un motor detallado 5 veces más caro haría que la semana simulada tarde más del doble. No es aceptable para el mundo; sí lo es para los pocos partidos del usuario (decenas por año).
- **Partido del usuario en vivo:** copiar los dos jugadores cuesta 0,03 ms y rejugar un partido entero cuesta menos de 1 ms; con 175 decisiones, la repetición total es del orden de 100 ms (estimado, no medido). El costo grande es una sola vez al terminar el partido: rehacer la semana desde la foto (empaquetar la partida pesa unos 160 ms y 6 MB en esta máquina). Con un motor detallado 5 a 10 veces más caro seguiría siendo cómodo en una PC y, estimado (no medido: no hay celular conectado), llevadero en el Poco X6 Pro. Falta medir en el celular antes de comprometer una animación fluida.

**Determinismo.**

- Todo sale de una semilla (mulberry32): mismo punto de partida y mismas respuestas dan el mismo partido. El sistema en vivo ya comprueba que la repetición dé el mismo resultado (`huellaDelResultado`).
- Un detalle a resolver: hoy todos los puntos comparten una sola secuencia de azar, así que **cambiar una decisión de un punto cambia la suerte de todos los siguientes**. Para un juego donde se puede deshacer y comparar, conviene que cada punto saque su azar de la semilla del partido más su número de punto (subsecuencias por punto). Eso no existe y es parte del diseño del motor detallado.

**Guardado y compatibilidad.**

- Nada que salga del punto (`golpes`, `puntos`, `estadisticas`) se guarda en la partida ni lo lee otro código, así que el motor detallado no obliga a migrar partidas viejas. Los jugadores guardan su `perfilTactico`; si la IA ganara memoria por partido, esa memoria no se guarda (se pierde al terminar). Si se quisiera memoria entre partidos con el mismo rival, hay que sumar un campo y subir el formato (hoy, el 13).
- Hace falta formato nuevo (14) solo en dos casos: partido a medias en el guardado y memoria de la IA entre partidos.

**Balance y mundo.**

- Todo el balance de progresión, ELO y torneos está calibrado contra el motor rápido (`pruebas/calibracion.js`: 55 a 60 % de victorias de más nivel con diferencia de 0 a 5, 90 a 93 % con diferencia de 10 a 15, 99 % con 20 o más). **El motor detallado tiene que dar las mismas curvas** cuando los dos juegan con la IA base; si no, el usuario jugaría con reglas distintas a las del mundo en los partidos que se simulan. Hace falta una prueba de paridad nueva.
- Aparte de la paridad, hay que **fijar cuánto vale la habilidad táctica del usuario**: cuánto se puede mejorar jugando bien contra la IA. Hoy, entre la mejor y la peor opción de una fase hay hasta 20 a 30 puntos porcentuales de partido, pero sobre todo porque hay opciones que nunca sirven. En el motor nuevo conviene un techo explícito (por ejemplo, que jugar óptimo mueva el partido unos 8 a 12 puntos porcentuales entre jugadores parejos), para que un jugador de nivel 40 no le gane sistemáticamente a uno de 60 y el ranking no se rompa.
- El resto del mundo (los partidos que no son del usuario, los torneos resumidos de afuera que usan `probabilidadDeGanar`) **no cambia** si el motor detallado es aparte.

## Propuesta de arquitectura (ambiciosa, en etapas)

**Principio:** dos motores de punto, un solo partido. El rápido (el actual) sigue simulando todos los partidos del mundo. Un motor **detallado** se usa en los partidos donde juega el usuario (en vivo o simulados con la IA, para que su personaje tenga siempre las mismas reglas). Comparten: la regla de sets y saque (`partido.js`), `habilidadEfectiva`, las lesiones, las estadísticas y `aplicarEfectosPartido`. Lo que cambia es la función que resuelve el punto, y se calibra para dar lo mismo.

| Etapa | Qué trae | Tamaño y riesgo |
|---|---|---|
| **A. Pedir el peloteo y entregar los golpes** | El usuario decide también el peloteo con el motor actual. `golpes` y `final` en el paso del punto y en `ultimosPuntos`. Corrige la zona "medio". Sube `decisionesMaximas`. Sirve para probar ya el circuito "animación, parada, decisión" de GPT con el modelo actual (con las limitaciones de este informe). | Chica. Riesgo bajo: sin simular (`simular`) el motor rápido da lo mismo. La corrección de "medio" cambia levemente el balance y hay que recalibrar. |
| **B. Pelota con estado y catálogo ampliado** | Efecto, intensidad, velocidad, altura, profundidad y zona fina como datos. Unos 30 golpes con condiciones de uso según la pelota recibida y agrupados por función. Motor detallado aparte, con azar por punto. Prueba de paridad contra el motor rápido. | Grande. Riesgo medio: el balance (que no haya opciones dominantes) es lo más difícil y se afina con pruebas de miles de partidos. |
| **C. Posicionamiento** | Estado de cada jugador (distancia a la mesa, lugar lateral, equilibrio). Los golpes lo mueven; condiciona qué se puede hacer; "dejarlo descubierto" cierra puntos. Entrega posiciones para animar. | Grande. Riesgo medio-alto: es el módulo más nuevo y el que más cambia la lectura táctica. |
| **D. IA que se adapta** | Lee las observaciones del usuario, cambia pesos según lo que funciona, usa posición y pelota, y (opcional) recuerda cruces anteriores. Dificultad según `lecturaTactica` y `cabeza`. | Mediana. Riesgo medio: una IA demasiado buena frustra; hay que ponerle un techo. |
| **E. Niveles de intervención y partido a medias** | Ejes "cuánto interviene" (plan, clave, puntos importantes, todo) y guardado del partido en curso (formato 14). | Mediana. Riesgo bajo. |

La etapa A se puede hacer enseguida y sola. B, C y D se pueden probar de a una en el motor detallado sin tocar el del mundo, y cada una tiene su prueba antes de seguir.

## Decisiones que quedan para el usuario

1. **Dónde vive el motor detallado:** aparte, solo para el usuario (recomendado), o reemplazando al rápido en todo el mundo (costaría más del doble de tiempo por semana simulada y obligaría a recalibrar todo).
2. **Cuánto vale la táctica:** qué techo de ventaja puede tener un buen jugador de la partida (el motor lo fija).
3. **Nivel de ambición de B y C:** pelota con estado y catálogo ampliado ya justifican el cambio; el posicionamiento es lo más ambicioso y lo que más profundidad da.
4. **Partido a medias en el guardado:** si se incluye en la primera entrega o después.
5. **Medición en el celular:** hace falta una prueba en el Poco X6 Pro con un partido simulado y una decisión por golpe, antes de fijar la animación.

## Anexo: cómo se midió

- Puntos, golpes por punto y finales: 400 partidos de 5 sets por fila con `jugarPartido` y `registrarPuntos: true`, jugadores con todos los atributos en el mismo nivel y estilo allround, forma estándar (semilla 777).
- Opciones dominantes: 500 partidos por opción, el jugador A con el decisor de la IA salvo una fase forzada, contra la IA con plan equilibrado (semilla 4242).
- Zona: el rival con revés 45 y los demás atributos en 65, 500 partidos por variante (semilla 99).
- Decisiones por partido: 300 partidos de 60 contra 60 y de 75 contra 60 (semilla 31).
- Tiempos: perfilador de Node (`--cpu-prof`) sobre `node pruebas/carreras.js 1 7` (un año de mundo, 27 s) y `performance.now()` en los partidos sueltos. Es un solo equipo de desarrollo: sirve para comparar entre sí, no como medida del celular.
- Los scripts son temporales (no están en el repo). Si se sigue adelante, se convierten en una revisión de `pruebas/revisiones/` para repetir las mediciones antes y después de cada etapa.
