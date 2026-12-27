# Animaciones del punto (para preparar con GPT)

Lista de lo que se puede ir preparando mientras el motor se actualiza (17/12/2026). Es una propuesta de Claude, aprobada por el usuario como guía de trabajo; el que decide cómo se ve y se anima es GPT. Este archivo es de Claude: GPT pide ajustes en `cambios-interfaz.md`.

**Idea central:** no hace falta una animación por golpe. Los 32 golpes del catálogo (ver `05-decisiones.md`, 17/12/2026) se agrupan en **familias** de movimiento; cada familia tiene variantes (derecha o revés, cerca o lejos de la mesa, suave o fuerte). Así se animan unas 10 familias en vez de 32 golpes.

## 1. Qué datos hay para animar

**Hoy (v0.59.1)**, cada golpe de un punto trae: `quien` (`usuario` o `rival`), `fase` (`saque`, `recepcion`, `tercera`, `peloteo`), `golpe` (clave), `nombre`, `zona` (`derecha`, `medio`, `reves`) y `zonaTexto`, `resultado` (`bien` o `error`) y `calidad` (0 a 1, cuánta dificultad le deja al rival). Cada punto trae `motivo` (`ganador`, `error`, `errorSaque`, `resistencia`), `falla` (quién falló o `null`), `sacaElUsuario`, `ganoElUsuario`, el marcador y `numero`. La decisión en curso trae `puntoEnCurso` (los golpes ya jugados de ese punto). Está en `api/LEEME.md`.

**Desde la v0.62.1** el catálogo de saques y recepciones de los partidos del usuario tiene 8 y 8: se suman Péndulo corto lateral cortado (`penduloCortoCortado`), Péndulo inverso (`penduloInverso`), Tomahawk lateral topeado (`tomahawk`) y Largo cortado (`largoCortado`) de saque, y Banana (`banana`), Corte pesado (`cortePesado`), Bloqueo de recepción (`bloqueoRecepcion`) y Contraataque (`contraataque`) de recepción. Salen en `golpe` y `nombre` de cada golpe y en las opciones de `saque` y `recepcion` (hoy 8 por 3 zonas). El mundo sigue con 4 y 4.

**Desde la v0.62.2** también tienen catálogo ampliado las terceras bolas (5: se suman Plano fuerte `planoFuerte` y Toque corto `toqueCorto`) y el peloteo (11: se suman `planoFuerte`, Salida con efecto `salidaConEfecto`, `toqueCorto`, Bloqueo activo `bloqueoActivo`, Contraataque `contraataque`, Corte agresivo `corteAgresivo` y Remate `remate`). El Globo y el Top de potencia desde lejos siguen esperando a la etapa C.

**Con la etapa B** se suma por golpe: efecto, intensidad, velocidad, altura, profundidad (corta, media, larga) y zona fina. **Con la C**: la posición de cada jugador (distancia a la mesa, lugar lateral, equilibrio) antes y después de cada golpe.

**Cumplido en la v0.62.3:** cada golpe publicado (`puntoEnCurso`, `puntosNuevos`, y los golpes ofrecidos en las decisiones) trae su `familia`: `saque`, `toqueYEmpuje`, `flipYBanana`, `top`, `planoYRemate`, `bloqueo` y `corte` (la tabla de abajo, menos el globo, que espera a la etapa C). Los errores traen además `tipoDeError` (`red`, `largo` o `ancho`). El catálogo `arte` suma el grupo `familiasDeGolpe` y la `familia` de cada golpe.

**Desde la v0.92.0** en el partido solo existen golpes que en la realidad se pueden hacer con la pelota que llega. En la tercera y el peloteo, con pelota corta, aparecen también Flip, Banana y Empujar largo (las mismas claves y familias que en la recepción). `planoFuerte` ya no existe: es el `ataque` del peloteo, que ahora se llama Plano fuerte; en la tercera su lugar lo ocupa `salidaConEfecto`. Los golpes ya no traen `enRango` ni `motivo`.

## 2. Familias de golpe (lo principal a preparar)

| Familia | Golpes que cubre | Variantes a animar |
|---|---|---|
| Saque | Corto cortado, Corto sin efecto, Largo rápido, Lateral, Péndulo corto lateral cortado, Péndulo inverso, Tomahawk lateral topeado, Largo cortado | Rutina previa (botar y lanzar la pelota), contacto bajo (cortado), barrido rápido (largo), lateral y de péndulo (muñeca), tomahawk (brazo sobre el hombro) |
| Toque y empuje | Tocar corto, Empujar largo (recepción y, con pelota corta, terceras y peloteo), Toque corto (terceras y peloteo) | Corto (pelota que cae cerca de la red) y largo (empuje con antebrazo) |
| Flip y banana | Flip, Banana (recepción y, con pelota corta, terceras y peloteo) | Muñeca rápida sobre pelota corta; la banana con arco más abierto |
| Top | Top, Top seguro, Salida con efecto, Top de potencia desde lejos | Suave, seguro, con mucho giro, y desde lejos con swing amplio |
| Plano y remate | Plano fuerte, Atacar fuerte, Contraataque (recepción y peloteo), Remate | Swing corto y rápido, y remate sobre pelota alta (de arriba hacia abajo) |
| Bloqueo | Bloqueo, Bloqueo activo, Bloqueo de recepción, Colocar | Paleta casi fija; el activo con dirección y empuje |
| Corte | Corte, Corte pesado, Corte agresivo | Movimiento de arriba hacia abajo, más amplio y fuerte según el tipo |
| Globo | Globo defensivo | Lanzar la pelota alto desde lejos (solo con la etapa C) |

Todas en **derecha y revés** (lo da `zona`; el medio puede ser un paso de cambio de lado), y a futuro en tres distancias: **cerca, media y lejos** de la mesa (etapa C).

## 3. Movimiento del jugador (a partir de la etapa C)

**Ya disponible desde la v0.63.0:** cada golpe publica `posicion` (la del que pega al golpear) y `posicionRival` (la del otro cuando sale la pelota), con `distancia`, `cercania` (cerca, media, lejos), `lateral` (-1 revés a 1 derecha) y `equilibrio` (0 a 1). Con eso se puede animar el paso lateral, el acercarse y alejarse de la mesa y el golpe apurado (equilibrio bajo). Desde la v0.143.0 traen `aprieto` (0 a 2), la presión que junta cada uno en el punto: sirve para mostrarlo cada vez más exigido. Desde la v0.141.0 traen también `recorrido`, lo que corrió de costado para llegar (de una punta a la otra, más de 1): dice cuánto tiene que correr el muñeco y qué tan exigido llega. Desde la v0.63.1 condicionan un poco el punto; desde la v0.63.2 la posición trae también `fatiga` (0 a 1: se puede animar el desgaste, el jadeo o la postura caída). Desde la v0.63.3 existen el Globo defensivo (`globo`, familia nueva `globo`: pelota alta, larga y lenta desde lejos de la mesa, el que lo tira tiene tiempo para acomodarse) y el Top de potencia (`topDePotencia`, familia `top`, con recorrido amplio) (remate, toque corto y bloqueo activo se hacen de cerca; globo y top de potencia, de lejos).

- Postura base por estilo: atacante cerca de la mesa, defensor lejos, allround a media distancia.
- Desplazamientos: paso lateral, paso adelante y atrás, apoyo y recuperación al centro entre golpes.
- Desequilibrio: paso en falso, estirarse para llegar, golpe "apurado".
- Fuera de posición: corrida larga y llegada tarde (cuando "lo dejan descubierto").
- Hasta que exista la C, alcanza con una postura fija y un paso corto hacia el lado de la zona.

## 4. La pelota

- Trayectorias por tipo de golpe: plana y rápida (ataque), con arco (top y globo), corta que pica cerca de la red (toque), con descenso de ángulo (corte).
- El pique en cada mitad de la mesa; con la B, la profundidad (corta, media, larga) dice dónde pica.
- Giro visible (efecto) en saques y golpes con mucho efecto; la B da el dato.
- Cómo termina: pelota que no pasa la red, que se va larga o ancha, o que el rival no alcanza. Hoy solo se sabe que fue `error` o `ganador`; el tipo exacto de error se pide a futuro (ver arriba).
- Intensidad visual a partir de `calidad` (0 a 1): velocidad de la pelota y fuerza del gesto.

## 5. Reacciones

- Punto ganado, punto perdido (con `falla`: error propio o del rival).
- Pelota ganadora espectacular (`motivo: ganador` o `calidad` alta) y error no forzado.
- Punto largo (muchos golpes): cansancio visible.
- Punto clave (`puntoClave`: set point, 9-9, punto de partido): tensión antes del saque y celebración más fuerte.
- Error de saque (un solo golpe).

## 6. Partido

- Saludo inicial y apretón de manos final.
- Cambio de lado entre sets, toalla y pausa de la mesa.
- Time-out y coucheo: el entrenador en el banco, gesto de indicación, reacción del jugador.
- Lesión y abandono.
- Recoger la pelota tras un punto.

## 7. Cámara y presentación

- Plano general de la mesa, plano de seguimiento de la pelota y plano del jugador que decide.
- Repetición del último punto: los golpes llegan en orden con `puntoEnCurso` y `puntosNuevos`, así que se puede reproducir sin pedir nada más.
- Cámara lenta o zoom en puntos clave.
- La pausa de decisión: la animación se detiene antes del golpe del usuario y sigue después de elegir (la API ya frena ahí).

## 8. Orden sugerido para preparar

1. **Con los datos de hoy:** familias de saque, toque y empuje, top, plano, bloqueo y corte con derecha y revés; reacciones básicas; saludo y cambio de lado. Cubre los 15 golpes actuales.
2. **Con la etapa B:** variantes de saque y recepción (péndulo, tomahawk, banana, corte pesado), efecto visible en la pelota, trayectorias por profundidad.
3. **Con la etapa C:** movimiento, distancias a la mesa, desequilibrio, globo y top de potencia desde lejos, remate.
4. **Aparte, cuando quieran:** time-out, coucheo, lesión y cámara lenta.

## 9. Lo que no cambia la animación

La IA que se adapta (etapa D), el nivel de detalle y la intervención (`plan`, `clave`, `puntosImportantes`, `todo`) no agregan animaciones: solo cambian cuándo la animación se frena para que el usuario decida.
