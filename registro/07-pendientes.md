# Pendientes

Lo que falta definir o hacer.

## Lo vigente al 22/12/2026

Todo lo abierto está acá; el Historial de abajo es solo lo cerrado. Cada cosa se explica y se aprueba antes de hacerla.

Cómo se juegan los partidos (en prueba, 26/12/2026): Román los deja simulados porque no encontró una buena manera de jugarlos y por ahora no quiere personajes animados.

- [x] Elegir entre dos pruebas jugables, en `pruebas/partido-jugable/` (https://claude.ai/artifact/L4U4BfQGWQG1bSiry9SSHB, página privada): **el cuaderno** (Román, 26/12/2026). El juego no cambia hasta que él apruebe la versión final.
- [x] **Los sonidos del cuaderno** (Román, 27/12/2026): puestos los cinco que eligió; la pelota, ganar y perder el punto van sin sonido. Están en `pruebas/partido-jugable/sonidos/`.
- [x] **Abrirlo a una punta y a la otra** (v0.141.0; lo notó Román jugando). Medido en partidos parejos, "antes" y "ahora" son de cada 100:
  - El rival falla 33 si lo llevan de una punta a la otra y 26 si la pelota le llega cerca (antes 28 y 28); si además la pelota es muy buena, 40 y 32.
  - No conviene hacerlo siempre: gana 52 partidos ir de punta a punta, 54 ir siempre al lugar más descubierto, 57 mezclar con el contrapié y 26 repetir la misma punta. Con 4 puntos más de nivel se ganan 64 y con 8, 80 (igual que antes).
  - Los planes de atacar un lado pesan más: acertar el lado flojo suma de 1 a 3 partidos de cada 100 y equivocarse resta de 2 a 4 (antes, equivocarse no costaba nada, porque el jugador buscaba igual el lado flojo por su cuenta).
  - Probado y descartado: sin que el rival salga antes, ir siempre de punta a punta ganaba 73. Con el globo repetido pasaba lo mismo, porque daba tiempo de volver al medio: ahora ayuda solo en parte (`delTiempo`).
- [x] **El minuto del profe** (v0.141.0; diseño de Román). Medido con jugadores parejos y el profe del usuario solo:
  - Un profe bueno lo pide en 76 de cada 100 partidos, 9 de cada 10 veces cuando va abajo y todavía se puede dar vuelta; el flojo lo pide en 93, la mitad de las veces en el primer set, y acierta el plan 1 de cada 5.
  - Ganados: sin minuto 53, con un profe bueno 55, con uno flojo 53. Un jugador nervioso gana 49 sin minuto, 50 si lo calman y 48 si lo aprietan. Es chico a propósito: ayuda, pero no gana el partido.
- [x] **Presionar no se acumulaba en el punto** (v0.143.0; lo notó Román jugando: hacía bien las cosas y no lo ganaba, y lo ganaba con una simple al medio). El cuaderno le gusta en general, pero por esto no lo daba por aprobado.
  - Antes, medido en 700 partidos parejos, con el usuario decidiendo bien: el rival falla 19 de cada 100 pelotas cómodas, 28 de las justas y 43 de las exigidas, sin importar cuánto lo presionaron antes (la cómoda después de dos exigidas, 20; la tercera exigida seguida, 42). El punto se gana 69 de cada 100 con una exigida, 72 con dos y 67 con tres.
  - Decidir bien gana 52 de cada 100 puntos y elegir cualquier cosa, 48 (63 y 35 partidos).
  - Motivo: `calidadGolpe` y `probabilidadError` miran casi solo la última pelota; el equilibrio perdido pesa 0,07 y se recupera más de la mitad entre golpes. El que llega exigido devuelve peor (0,35 contra 0,55), pero eso casi no mejora el golpe siguiente del otro.
  - Ahora cada jugador junta `aprieto` en el punto: sube con cada pelota exigida que devuelve y casi se borra con una cómoda o si devuelve con un golpe seguro; con aprieto encima falla más, sobre todo si arriesga. Además la pelota floja se castiga un poco, la difícil cuesta más y la fácil menos. Medido:
    - El rival falla 14 cómodas de cada 100 (antes 18), 47 en la primera exigida (42), 63 en la segunda seguida (44) y 69 en la tercera (42). El punto se gana 74, 84 y 85 de cada 100 con una, dos y tres exigidas (antes 69, 72 y 67).
    - Lo que no cambia: el largo de los puntos (4,7 golpes), decidir bien gana 77 de cada 100 partidos (76), con 5 y 10 puntos más de nivel se ganan 69 y 91 (70 y 89), ninguna intención domina (66 a 76) y repetir un golpe tampoco. Elegir cualquier cosa baja de 28 a 17.
    - El defensor perdía 5 partidos de cada 100 y se arregla haciendo que aguante mejor la presión (la mitad): 45 (46).
    - En el modo simple, asegurar cuida menos el riesgo y mover mira menos qué golpe le queda a la pelota (`data/intenciones.js`): si no, asegurar perdía mucho decidiendo solo saque, recepción y tercera.
    - Queda flojo el plan agresivo: le rinde casi lo mismo a quien ataca bien que a quien ataca mal (1,3 y 1,1 puntos sobre el seguro). Ya venía así antes de este cambio; no molesta, pero no distingue.
    - Dos comparaciones de las pruebas cambiaron porque medían la regla vieja: los puntos ganadores ya no se parecen a los del motor rápido (suben de 19 a 25 %), y la persona que usa las ayudas ahora también mira el riesgo (`pruebas/revisiones/decisores.js`).
- [x] **La contrapierna no sirve y el apretado devuelve igual** (Román, 28/12/2026, jugando contra Medina: "lo presiono a las puntas dos o tres veces, le hago la contrapierna, se acomoda, me presiona él y me gana el punto"). Medido en 1.500 partidos como el de la prueba, sin cambiar nada. Tiene razón:
  - Con el rival ya apretado y el mismo golpe, la contrapierna lo hace fallar 39 de cada 100, menos que seguir abriéndolo (48) y que dársela al medio (41). Al volver casi llega al medio, así que la cuenta dice que corre poco (0,62 contra 0,98) y encima se le va la presión. Hoy la contrapierna pesa solo si el rival sale antes por costumbre (`saleAntes`).
  - Si mete la pelota, devuelve igual de bien apretado que tranquilo (calidad 0,42 y 0,43; exige 22 y 24 de cada 100): `aprieto` cambia cuánto falla, pero no la pelota que deja.
  - Hecho en la v0.155.0. La contrapierna al apretado se falla 61 de cada 100 (antes 39) y el punto se gana 72 (51); el muy apretado te exige 10 de cada 100 pelotas que mete (25).
  - No es un truco: en partidos parejos se ganan 46 sin hacerla, 53 haciéndola a veces y 62 haciéndola siempre que está apretado.
  - Lo que queda igual, medido con miles de partidos: con 5 y 10 puntos más de nivel la ventaja contra el motor rápido es de 3,5 y 3,8 puntos (antes 3,2 y 4,0), el defensor gana 44 a 45 (46) y el que vive del bloqueo lo sigue aprovechando. El plan agresivo por fin distingue: rinde 3,7 a quien ataca bien y 2,4 a quien ataca mal (antes casi lo mismo).
  - Tres pruebas se afinaron sin aflojar lo que piden: `golpes-ampliados` mide el nivel con cuatro veces más partidos (se movía más de un punto por azar), `api-en-vivo` compara decisiones por punto y `dobles-en-vivo` no deja que una lesión saque al jugador de la serie.
- [ ] Que Román pruebe el cuaderno con la presión que se junta, el minuto, lo que corre cada uno y la tensión nueva (26/12/2026) y diga qué cambiar: si los dibujos de los golpes se entienden sin explicación (si no, se hace una pantalla de "cómo jugar"), si cada golpe está en la columna que va y si el profe ayuda lo justo.
- Para pasarlo al juego haría falta, además de la pantalla: que el consejo entre sets del motor diga algo cuando el rival no repite el saque. Medido en 8 partidos al mejor de 5: repite alguno en 1 de cada 3 sets; en la prueba, el resto se cubre con el lado que más le cuesta al rival, que hoy el motor no da entre sets.
- Lo que hay que mirar: si el cuaderno tiene tensión, si leer el saque divierte y si cansa la cantidad de decisiones. Medido en un partido parejo al mejor de 5: 77 puntos, 104 decisiones con saque, recepción y tercera, 182 con el peloteo y 25 si solo juega los importantes.
- **Las pistas de cada golpe, según la lectura táctica del jugador** (idea de Román, 26/12/2026; por ahora solo en la prueba). Hoy el detalle "táctico" dice a todos por igual qué golpe le queda bien o mal a la pelota, dónde está el hueco y qué ya se espera el rival, y así se elige sin pensar. En la prueba: menos de 45, nada; desde 45, lo que queda mal; desde 65, también lo que queda bien; desde 80, también el hueco y lo previsible. El riesgo se ve siempre. Se cambia en medio del partido para comparar. Medido en 1.199 decisiones: en 1 de cada 5 hay algún golpe que queda mal y en casi 2 de cada 3 alguno que queda bien, así que entre 35 y 55 la diferencia se nota poco. Si le gusta, se decide cómo pasa al motor (cambia lo que se muestra, no las reglas).
- Corregido el mismo día, por lo que vio Román: la prueba escondía golpes (mostraba 6 y faltaban Top y Bloqueo). Los golpes son los de la lista aprobada en la v0.92.0, que está bien y no se toca.
- Si se pasa al juego: la lectura del saque hoy no existe en el motor (en la prueba, el que lee mal elige creyendo otra cosa), y la pantalla la haría el chat de interfaz.

Motor y API:

- [x] **Qué miran los clubes para ofrecer el puesto de principal** (v0.140.0, aprobada por Román). Medido con el decisor, de 2 a 4 años por caso; "antes" y "ahora" son la chance acumulada de haber recibido alguna oferta.
  - Ayudante que trabaja bien, a los 2 años (el primer libro de pases en que puede): en un club chico, 80 antes y 89 ahora; en uno mediano, 81 y 88; en uno grande, 81 y entre 48 y 87. A los 3 años, de 87 a 100 en todos.
  - Quedarse como principal del mismo club grande: entre los 2 años y los 3 y medio, según cuándo llega el mérito.
  - Sin hacer nada con los alumnos: antes 90 % a los 4 años; ahora, nadie.
  - El que ya es principal y quiere un club más grande: 60 antes y 67 ahora a los 2 años. Sin las dos correcciones (menos relación y mirar la mejora solo en los que llegaron de chicos) no lo llamaba nadie.
  - La relación con el principal, a los dos años y medio: trabajando bien, entre 66 y 85; atendiendo a los chicos sin hacerle caso, 63; con lo mínimo, entre 35 y 50.
  - Los chicos mejoran casi lo mismo aunque el ayudante no haga nada: la mejora mide más el tiempo que el trabajo. Queda anotado por si algún día se quiere que el ayudante pese más en eso.
- [x] **La plata del jugador, de punta a punta** (v0.132.0, aprobada por Román). Medida antes, el 25/12/2026, con el decisor; una persona por caso, de 2 a 5 años, millones de 2026 por año.
  - Chico y adolescente, las tres familias: entra de 1,8 a 4 y sale casi lo mismo; ninguna semana en rojo y pocas cosas sin pagar. Bien.
  - De grande (25 años): el primer año pasa de 21 a 23 semanas en rojo. Empieza con $ 0 y sin trabajo, la vida sale 80.000 por semana, y con medio trabajo (72.000) pierde unos 30.000. Con trabajo completo (130.000) sale adelante y el segundo año ya no está en rojo.
  - Muy bueno (nivel 80 a 85): entra 12,8 y sale 11,7 cuando ya tiene marcas. Bien.
  - El mejor del país (nivel 90 y más): las marcas pagan 16 a los 23 años y 48 a los 25, y gasta 13. A los 25 tenía 53 en la cuenta y nada grande en qué gastarla: la casa y el auto son solo del entrenador. En la v0.41 se había medido un máximo de 11 a 16 por año.
  - **Probado en una copia el mismo día** (sin tocar el juego; falta que Román apruebe). Arranque de grande a los 25 ya trabajando completo: ninguna semana en rojo, con o sin ahorros. A los 20, el trabajo completo también, pero a los dos años llega con 3 a 5 puntos menos de nivel que como hoy.
  - Títulos de grande (25 años, arranque de hoy): con uno de fuera del deporte, 2 semanas en rojo el primer año; Administración y Educación Física, 42 y 36, porque arrancan sin trabajo igual. El segundo año el trabajo deja 8,2 millones con Administración contra 6,5 sin título, y las clases 0,6 contra 0,4 con Educación Física.
  - Equipo propio del jugador, de 18 a 22 años con el mejor del país (semilla 5): con el de élite (30 millones por año: entrenador de 95, sparring de 100, techo +3 % en dos años y +1 en los partidos) termina en 94,5 de nivel contra 92,1 y 36 del mundo contra 42. Gana los mismos partidos en el país (89 %).
  - Plata que junta por año: sin equipo, de 45 a 60; con el de élite, unos 30; con el de élite y una sola marca global a la vez, de 3 a 6. Las globales pagan 31 cada una con muchos seguidores. A otro número 1 (semilla 6), sin marcas globales, le entran 14 y solo le alcanza para el más barato.
  - Ya programada, empezando de grande (2 años, 5 casos): a los 20, 24 y 25 años, con familia apretada o media, ninguna semana en rojo. A los dos años tienen de 49,5 a 54,5 de nivel; en la copia, con el trabajo completo desde los 20, llegaban a 48 a 51, por eso hasta los 23 es medio día.
  - Ya programada, cuatro números 1 distintos de 15 a 20 años (semillas 5, 6, 9 y 12), los mismos con y sin equipo. Con equipo terminan entre 90,0 y 90,6 de nivel, y sin equipo entre 87,8 y 88,8. En la cuenta les quedan de 3 a 10 millones contra 28 a 60. Empiezan con el más barato a los 16 o 17 y llegan al de élite a los 19 o 20.
- [x] **Centro de alto rendimiento en el club propio** (v0.129.0, aprobado por Román). Medido antes el 25/12/2026 en una copia. 23 alumnos de 12 a 16 años, los mismos con y sin centro, 5 años, 4 clubes propios.
  - Solo entrenar más (todas las tardes, mejor sparring y profe de 85): +0,6 puntos de nivel el primer año y casi nada a los 5, porque el techo es el mismo.
  - Si además corre su techo un 3 % en dos años: alrededor de +1 entre los que siguen jugando. Con un 5 %: +2,7, y el mejor de un grupo pasó del puesto 12 al 6 del país. Se propone el 5 %.
  - Cansancio promedio de 20 a 50 y más semanas lesionados (de 1 a 2,5 % de las semanas). Títulos de alumnos, prestigio y formados: sin cambio que se note, así que no desbalancea al entrenador.
  - La beca en Mirandela, con la misma vara (2 años): +0,85 el año de la beca y +0,1 un año después de volver. Ver aparte si debería dejar algo.
  - En un club flojo (nivel 40) y con los chicos que más prometen del mundo rinde más: de +2,7 a +5,3 a los dos años y +5,7 a los cinco, porque ahí el sparring y el cuerpo técnico del centro son una mejora mayor.
  - v0.130.0: entrenador del centro y clínica abierta. Con la primera versión el dueño automático volvía a juntar 60 millones en tres años y solo ocupaba de 1 a 4 lugares; ahora ocupa de 4 a 6.
  - Sueldo del entrenador de élite, ajustado midiendo 6 años en 4 clubes. Un dueño que no gasta en otra cosa junta por año, en pesos de 2026: sin centro, de 21 a 26 millones; con el de élite a 12 millones, de 11 a 13; a 16, de 8 a 12; a 19 (quedó así), de 5 a 9 mientras las marcas le pagan lo normal. Si además paga su equipo y la escuelita, gasta más de lo que entra. Un club al que le sobran menos de 25 millones por año no lo puede pagar y le conviene el del medio.
  - Los de la clínica quedaron 0,9 y 1,1 puntos arriba a los 4 años y los fijos, 1,6 y 3,5 (los mismos chicos con y sin centro, en dos partidas). Al resto y a los mayores no les cambia nada, y los primeros puestos Sub-19 no se movieron por el centro.
  - De paso: los chicos que se pueden ir a mirar en el scouting se repiten un 70 % de una semana a la otra (unos 60 distintos por año de 190). No se tocó: así se puede volver a ver al mismo y afinar su informe.
  - [x] Prueba larga de 3 vidas con el centro (v0.130.0, semilla 7, mezcla; corrida 51862626854, 150 años, 0 errores). Tuvieron el centro los dos que llegaron a club propio.
    - Uno lo abrió a los 45 y lo tuvo 20 años, casi siempre con el entrenador de élite; el otro a los 53, 11 años (2 con el del medio y 9 con el de élite). Ninguna semana sin pagar.
    - Pasaron 46 y 27 chicos fijos (6 a la vez) y 58 y 36 por la clínica (casi siempre los 8 lugares ocupados).
    - De grandes: los 21 fijos del primero que siguen jugando tienen 63,0 de nivel contra 55,1 de los demás de esas edades, y 4 están entre los 40 mejores. En el segundo, con menos años de centro, 55,3 contra 54,2 y uno entre los 40.
    - Plata del dueño (millones de 2026): 62 y 39 en promedio, con un máximo de 98 y 83. En la v0.127.0, sin centro, 64 y 65, con 109 y 116. Baja, sobre todo con el que lo usó de verdad, pero al final de la vida todavía sobra: las marcas pagan 13,5 y 8,7 por año.
  - Otras ideas para esa plata: una segunda sede (deja poco; descartable). Comprar el local (26/12) y un torneo propio ya están descartados.
- [x] Cuánto pesa decidir bien en los partidos en vivo (v0.128.0). **Investigado el 25/12/2026 sin cambiar el juego** (jugador contra un allround de su mismo nivel; 1.200 a 1.500 partidos por caso, margen de unos 3 puntos; allround, atacante y defensor).
  - Jugando la IA por él: 49, 59 y 48 %. Decidiendo todo con las ayudas del detalle táctico: 70, 71 y 71 %; en `clave` (saque, recepción y tercera): 57, 64 y 56 %. Eligiendo al azar: 34, 34 y 33 %. Con las ayudas se le gana de igual a igual a un rival con 6 puntos más en todos los atributos (52 %). Dificultad fácil, normal y difícil, con ayudas: 75, 69 y 67 %.
  - **Hallazgo principal: una receta fija gana más que todas las ayudas.** Sacar siempre Lateral y recibir siempre con Bloqueo de recepción (o Tocar corto si no se puede) gana 73, 79 y 68 %, sin mirar nada y en la intervención por defecto (`clave`). Solo sacar siempre Lateral: 64, 70 y 61 %; siempre Péndulo inverso, casi igual. La causa: la anticipación de la v0.93.0 mira solo el peloteo; nadie castiga repetir el saque, la recepción o la tercera.
  - Alternar dos golpes esquiva la anticipación, que mira un golpe por vez: Bloqueo y Globo gana 57, 41 y 62 % (con un defensor de más bloqueo; en la prueba de la v0.93.0, 57 a 59).
  - Hecho en la v0.128.0, aprobado por Román. La receta quedó en 55, 61 y 52 %; alternar los dos saques fuertes, en 54, 63 y 51; Bloqueo y Globo, en 47, 40 y 51; las ayudas, en 70, 69 y 71.
  - Probado antes en una copia aparte: anticipación también en saque, recepción y tercera (0,10 a 0,12 por costumbre) y para los dos golpes más usados del peloteo juntos (desde el 65 %, 0,05). La receta baja a 56, 63 y 55 %, sacar siempre Lateral a 51, 57 y 47, y Bloqueo y Globo a 47, 41 y 50. La IA (50, 60, 50) y las ayudas (69, 72, 71) quedan igual. Alternar Lateral y Péndulo inverso todavía da 62, 67 y 56.
  - Queda así: turnar tres saques buenos (Lateral, Péndulo inverso y Péndulo corto) y recibir siempre con Bloqueo de recepción gana 66, 70 y 66 %. Con tres saques ya no es repetir, y bajar esos golpes o castigar más la recepción movió 2 puntos como mucho. El Bloqueo de recepción quedó algo más flojo contra una pelota a media mesa (de 0,07 a 0,02). Con un defensor, turnar Bloqueo, Globo y Corte agresivo da 57.
  - Las ayudas de la tercera bola no suman (sin tocar): seguirlas solo ahí da 47, 57 y 47 % contra 49, 59 y 48 de la IA. `condicion` mira si la pelota le queda bien al golpe, no si el golpe conviene.
  - Alguien que hiciera de cabeza las cuentas del motor en cada golpe ganaría 86 a 94 %. No sale una regla simple de ahí: las que se probaron para el peloteo ganan 50 % o menos.
- [x] El plan táctico del entrenador pesa poco: un alumno que lo cumple siempre gana alrededor de 1 % más que uno sin plan (medido el 23/12/2026 con 9.000 partidos por caso). Ver si conviene que pese más; toca el balance de los partidos. **Investigado el 24/12/2026 (motor rápido, 1.506 parejas del mundo de nivel parecido, 80 partidos cada una, 2 mundos), contra jugar equilibrado:** Agresivo −1,8 y Seguro +2,6 con todos los estilos y rivales, o sea que no hay elección; buscar el lado flojo +2,4 (+3,6 si la diferencia es de 8 o más) y el lado fuerte −0,4 (−2,7 con 8 o más); el plan automático, cumplido siempre, +1,5, y si va perdiendo pasa a Agresivo contra quien no ataca, que resta. Arreglado en la v0.114.0 (1.526 parejas, mundos de 0 y 4 años): Agresivo +2,5 al que le va y −2,8 al que no; Seguro +2,4 y −4,1; el automático, +2,0 con lectura 40 y +2,4 con 90. Para medir planes: muchas parejas con pocos partidos; con 50 parejas el promedio no sirve.
- [x] La relación con el principal podría pesar en que el propio club ofrezca su puesto. Hecho en la v0.115.0.
- [x] Los campamentos no tenían calendario de vacaciones: los chicos dejaban la escuela esa semana sin consecuencia. Hecho en la v0.121.0, con las vacaciones de la escuela.
- [ ] Opcionales: límites de atributos para los alumnos; detalle sesión por sesión de los alumnos; datos reales de los turnos de cada club.
- [ ] Balance jugado por una persona (vigilar los oros juveniles de Argentina, que bajaron con la v0.51.0).

Prueba larga del 23/12/2026 (v0.103.0, semilla 7, `mezcla`, corrida 51388506784): se cortó en el año 100, al retirarse la vida 2, por un error del script de medición (`seguimientoDeVidas.js` buscaba el club cuando el dueño ya se había retirado; arreglado y reproducido en la v0.103.1). Dio la vida 1 entera (sin club), la vida 2 sin su resumen final (club fundado) y nada de la vida 3 (club comprado). Resultado:

- [x] El club fundado se sostuvo unos 20 años: 3 mesas, 17 a 19 socios de 18, caja de 0,6 a 1,3 millones (pesos de 2026), 2 semanas sin cubrir los gastos.
- [x] El club comprado en una vida entera (corrida 51454400889, v0.106.0, una vida, `comprar`, semilla 7, 23/12): se sostuvo 31 años hasta el retiro, con 5 mesas, 28 a 35 socios, caja siempre positiva (mínimo 1,3 millones), 0 semanas sin cubrir los gastos y las mesas nunca por debajo del 50 % (confirma también la v0.103.1). Pagó todas las cuotas sin atrasarse.
- [x] El dueño de un club comprado junta demasiado (52 millones contra 6 a 13 sin club, en la corrida larga). Investigado el 23/12/2026, sin cambiar nada (8 años con la semilla 7 y 6 años con prestigio 95 en las semillas 7 y 21; millones de 2026 por año):
  - Los sponsors del entrenador no vienen del club: con el mismo prestigio cobra parecido con y sin él (7,0 contra 7,5; con prestigio alto, 11,3 contra 11,9). La diferencia la hace tener o no una marca global (pide prestigio 80 y llega al azar): sin ella ronda 6. En la vida larga probablemente ayudó dirigir Mayores 28 años, pero eso no se midió.
  - El sueldo tampoco: cerca de 10 con y sin club. Lo que suma el club es lo que retira el dueño: 3,8 en la vida larga, 0 a 2 en las cortas.
  - El precio no cuenta todo lo que deja el club: se calcula con la cuota estándar y sin auspicios. `studio` costó 13,4 y se tasó como que deja 10,4 por año antes del sueldo del dueño, pero cobra la cuota a 1,3-1,6 y suma 4,5 a 6,6 de auspicios.
  - La plata queda quieta por el decisor de las pruebas: con club guarda un año de gastos del club y, para sumar equipo o escuelita, dos años de su costo. Además nunca compra auto ni casa: pide el doble del precio, y desde que puede pagar el departamento (45) deja de mirar el auto. Por eso las corridas nunca probaron esas compras.
  - Arreglado en la v0.108.0: (1) que el precio cuente la cuota que aceptan los socios y los auspicios; (2) que el decisor compre auto y casa cuando le alcanza dejando su reserva. No tocar cuotas, auspicios ni sponsors.
- [x] La aprobación de la Selección se clavó arriba en esa vida (aviso del seguimiento), y el estrés alto fue el 13 % de las semanas. **Investigado el 24/12/2026 (4 mundos de 24 años, delegación automática):** la vara fija de `TECNICO.aprobacion.esperado` quedó vieja. Puntos por competencia que saca hoy Argentina contra lo que se espera: sub11 1,50 de 1,8; sub13 1,37 de 2,4; sub15 0,85 de 1,9; sub19 0,71 de 1,4; Mayores 0,59 de 0,3 (0,33 los primeros 8 años, 0,73 después). Despidos en 24 años: sub11 0 a 3, sub13 5, sub15 7, sub19 5 a 7, Mayores 0 o 1. En Mayores además el Sudamericano da más del doble que el Panamericano y se le pide lo mismo. Arreglado en la v0.113.0: lo esperado arranca de lo que sale hoy y sigue a las últimas 6 ediciones de cada torneo en cada categoría, y cada torneo pesa 10 y no 15.
- [x] La plata del entrenador: no se acumula sin freno, entre 6 y 13 millones con y sin club. Sin club entran unos 18 por año (sueldo 10, sponsors 6,5) y se van en escuelita, vida, equipo y community manager.
- [x] El prestigio: al tope el 34 % del tiempo en la vida 1; en la 2 llegó a 100 y bajó a 73-76.
- [x] El estrés del entrenador: 10 % de las semanas en alto y casi todos los cierres de año entre 75 y 81, justo en el límite (75). La idea de la v0.100.0 era que una carrera normal casi nunca pase de ahí. Falta ver si es el juego o que el decisor no descansa.
  - Investigado el 24/12/2026 sin cambiar el juego (semillas 7 y 21, 6 años de principal). Es el decisor, no el juego: usa todo su tiempo el 97 % de las semanas. Con el tiempo lleno el estrés medio es 62 y queda alto del 5 al 9 % de las semanas; dejando una acción libre, el medio es 40 y nunca pasa de 50; aflojando (dos libres) solo desde 60, el medio es 54 y nunca pasa de 65. El año cierra más arriba que el promedio porque las vacaciones se las toma temprano.
  - La propuesta de la semana no mira el estrés del entrenador. Usada sola no lo carga (medio 18 a 20), pero sumándole scouting, publicar y la Selección llena el 93 a 96 % de las semanas (medio 58, máximo 73 a 79): rellena con videos el tiempo que sobra.
  - Arreglado en la v0.112.0: (1) que el decisor deje dos acciones libres desde 60 de estrés; (2) que la propuesta, con el entrenador cargado, no rellene el tiempo, deje una acción libre salvo lo urgente y se lo diga, con las vacaciones si todavía las tiene.
- [x] Escuelita: 10 talentos en 33 años. Giras 15, becas 0 (el decisor no las paga nunca en esa vida).
- [x] El legado de la vida 1 (656,8): títulos de alumnos 246, alumnos formados 186, Selección 86, metas 57, escuelita 50, prestigio 30.
- [x] La Selección: aprobación promedio 38, máximo 63, 5 despidos: no se clava arriba.
- [x] Los clubes del mundo: algunos pasan años muy por encima de sus lugares (Club Atlético Albor hasta 173 %, Unión del Andén 163 %). Los pases y los chicos nuevos no miran si hay lugar, y los institucionales no suman mesas; la v0.103.0 solo reparte bien a los de un club que cierra.
  - Investigado el 23/12/2026 sin cambiar el juego (semillas 7 y 3, 30 años). Dos causas: (1) ni los pases ni los jugadores nuevos miran si hay lugar, y los pases tampoco miran el tamaño (un club de 5 o 6 mesas atrae como uno de 12): en la semilla 3 un club de 6 mesas llegó al 242 %; (2) los lugares del mundo se achican: de 882 bajan a cerca de 750 para 800 jugadores, porque los que cierran se reemplazan por academias de 2 o 3 mesas, los privados suman mesa recién al 117 % y los institucionales nunca.
  - Probado en una copia aparte: solo con (1) el máximo baja a 117 %, pero desde el año 25 casi todos quedan llenos (20 de 22). Con (1) y dejando sumar una mesa por año al club lleno, institucionales incluidos, ninguno cierra el año por encima del 100 % desde los primeros años y el mundo queda entre 80 y 90 % ocupado.
  - Arreglado en la v0.110.0: las dos cosas; los institucionales pueden perder después las mesas sumadas, sin bajar de las que tenían al empezar.
- [x] Los oros juveniles de Argentina: 37 a 111 cada 5 años, sin tendencia. Guardado de 9,0 a 9,8 MB y 413 a 451 ms por semana: no crecen sin freno.
- No lo mide, porque las decisiones automáticas no lo usan: pareja de dobles, torneos de afuera del jugador, plan táctico, partidos en vivo.

Prueba larga del 25/12/2026 (código de la v0.120.0, semilla 7, `mezcla`, corrida 51713384351, 3 vidas y 150 años): errores 0, 508 ms por semana al principio y 461 al final, guardado de 9,6 MB. Resultado:

- [x] Ninguna quiebra ni semana de ajuste. En rojo, el 16, 5 y 2 % de las semanas de jugador.
- [x] Títulos: a los 29, 25 y 27 años. Plata que rindieron, de jugador y de entrenador (millones de 2026): una carrera fuera del deporte 14,4 y 97,9; Administración 13,1 y 29,7 con el club fundado, 9,2 y 54,4 con el comprado. Son unos 1 a 3 por año sobre 16 a 21 que entran.
- [x] Kinesiología no se midió (medida en la prueba larga siguiente): el decisor eligió Administración a los 18 antes que el script y la vida 3 la repitió. Script corregido el mismo día, sin volver a correrla. Educación Física tampoco se midió.
- [x] Las tres vidas llegaron al tope de lo que suma entrenar bien (1,030; promedio 1,020 a 1,029). **Investigado el 25/12/2026 sin cambiar el juego** (la misma persona de los 10 a los 28 en un club chico, uno mediano y uno grande, con 0, 1 y 2 clases por semana; 10 personas por caso, con techo medio y alto). No es un error: las tres vidas jugaron casi siempre en clubes grandes, que solos ya dan de 1,016 a 1,022.
  - Nivel a los 28, techo medio: chico 66,0, mediano 66,7, grande 68,1; con una clase 66,6, 67,3 y 68,4; con dos 66,9, 67,7 y 68,5. Techo alto: 74,2, 74,7 y 76,4; con una 75,0, 75,6 y 76,8; con dos 75,3, 76,1 y 77,1.
  - Las clases no tapan al club: con dos por semana, del chico al grande quedan 1,6 a 1,8 puntos (2,1 a 2,2 sin clases). Por el tope, en el grande suman la mitad que en el chico.
  - Una clase cuesta 28.000 por semana y suma 0,3 a 0,9 puntos; pasar del club chico al grande cuesta unos 12.600 más por semana y suma 2,1 a 2,2. Lo medido usó siempre los mismos ejercicios: no se probó una clase apuntada a lo que más le falta.
- [x] Grupo de competencia: 0, 54 y 67 % del tiempo, con 0, 4 y 3 avisos de entrar o salir. Cuota promedio: 16.000, 16.000 y 19.000 por semana.
- [x] La plata del jugador queda siempre en cero: sin pagar quedaron 121, 68 y 86 inscripciones en 14, 24 y 19 años. **Investigado el 25/12/2026 sin cambiar el juego** (6 personas, 4 años cada una, tres formas de gastar: como hoy, guardando siempre 150.000 antes de pagar clases o salidas, y sin clases ni salidas). Es el decisor, no el juego: gasta todo cada semana y no llega a los torneos caros (Regional Abierto, Challenger y Grand Prix).
  - Inscripciones que pudo pagar, de hoy a guardando: familia con lo justo 56 a 98 % (dos personas), media 75 a 99 %, buena situación 99 y 99 %, de grande (24 a 28 años) 41 a 85 % y 49 a 85 %. Sin clases ni salidas da casi lo mismo que guardando.
  - El nivel al final queda parecido: entre 1,3 menos y 1,3 más. Guardando sigue tomando clases y saliendo, salvo una de las dos de familia con lo justo, que tomó 37 clases en vez de 154.
  - De grande pasa en rojo del 10 al 14 % de las semanas con las tres formas.
  - Hecho en la v0.125.0: el decisor guarda para los torneos y el jugador los ve venir con lo que cuestan.
- [x] El club fundado se sostuvo 23 años, pero el dueño sacó 0,3 millones y puso 3,9; el comprado se sostuvo 28 y el dueño sacó 194 y puso 5. **Investigado el 25/12/2026 sin cambiar el juego** (principal de 35 años con 15 millones, prestigio 15, 10 años, semillas 7 y 21; millones de 2026).
  - La comparación de la prueba larga estaba mal armada: no contaba el sueldo que el club le paga al dueño (de 76 a 92 millones en 10 años).
  - Por año, contando sueldo y retiros menos lo que puso (semillas 7 y 21): de empleado 10,3 y 10,2; fundado como hoy 10,5 y 7,2; fundado sumando mesas con plata propia cuando se llena 11,9 y 16,7; comprado como hoy 9,0 y 13,1; comprado sumando mesas 21,3 y 22,3.
  - No crece por el decisor: el sueldo del dueño se lleva casi toda la ganancia, la caja nunca junta el doble de la reserva que pide para sumar una mesa y nunca pone plata propia. El club queda lleno con 4 o 5 mesas durante años. Sumándolas llega a 12 mesas y 72 socios en 6 años. Una persona ya lo puede hacer con `mesas` y `aportar`, pero el juego no le avisa que conviene.
  - Hallazgo aparte: `diferenciaInicial` de un club fundado se fija el primer año (24 y 27 puntos por debajo de la fuerza de sus mejores; en los del mundo va de 23 por debajo a 12 por encima) y no cambia nunca. A los 10 años tiene nivel 43 a 49 con mejores de 78 a 85. Probado en una copia achicándola un 15 % por año: llega a 58 a 63, y el dueño no gana más (10,1 y 14,8), porque el decisor contrata más profes.
  - Hecho en la v0.127.0, aprobado por Román: el aviso de cuándo conviene una mesa, elegir cuánto sueldo saca el dueño, el decisor que invierte y la diferencia que se achica con los años. Con el decisor nuevo, por año: fundado 11,6 y 15,4; comprado 17,9 y 20,0. Los dos llegan a 12 mesas y 72 socios.
- [x] El prestigio estuvo al tope el 44, 25 y 11 % del tiempo (34 % en la prueba anterior).
- [x] Estrés alto del entrenador: 0 % en las tres (era el 10 %; confirma la v0.112.0). Aprobación de la Selección: promedio 58, 48 y 61, nunca al tope (confirma la v0.113.0).

Prueba larga del 29/12/2026 (código de la v0.166.2, semilla 7, `mezcla`, corrida 52609882002, 3 vidas y 150 años): errores 0, ninguna quiebra, 746 ms por semana al principio y 731 al final (701 y 692 el 27/12), guardado de 9,7 MB (igual). Se compara con la del 27/12 (corrida 52188854281).

- [x] Marca global con los contratos completos (v0.154.0): la vida 1 la tuvo el 71 % del tiempo (antes 0 %) y la 2 el 64 %. La 3 no tuvo nunca, con prestigio máximo de 73.
- [x] Local del club propio (v0.166.1): las mejoras no bajaron del 43 % (antes 10 %) y las mesas del 45 %.
- [x] Prestigio sin tocar el tope (84, 82 y 73) y ayudante de 1, 2 y 1,5 años. Selección: aprobación promedio 62, 53 y 64.
- [ ] Atributos del entrenador (los tres se retiraban casi iguales): ajustado en la v0.172.0. Falta confirmarlo con una prueba larga (atributos, nivel y alumnos, y ofertas con el nivel más bajo).
- [ ] (30/12) **Interfaz:** sacar la pestaña Pasantía del perfil del entrenador (`perfil-01`). Desde la v0.172.0 no existe; `atributosDelEntrenador.pasantia` llega apagada solo para no romper la pantalla. Cuando no la lea más, el motor la saca.

Prueba larga del 27/12/2026 (código de la v0.153.0, semilla 7, `mezcla`, corrida 52188854281, 3 vidas y 150 años): errores 0, 701 ms por semana al principio y 692 al final, guardado de 9,7 MB, ninguna quiebra. Se compara con la de la v0.130.0 (corrida 51862626854). Resultado (millones de 2026):

- [x] Aprobación de la Selección: 62 (Mayores), 73 (Sub-15) y 54 (Sub-11) de promedio, contra 57, 58 y 59. La de Sub-15 estuvo al tope en el 25 % de los torneos; las otras, en el 4 y el 0 %. El 85 de la corrida corta era por mirar pocos torneos. Vigilar Sub-15.
- [x] Prestigio (v0.136.0): ya no toca el tope en ninguna (antes 43, 13 y 3 % del tiempo). Llega a 50 a los 36, 39 y 35 y a 70 a los 37, 41 y 37, o sea uno o dos años después; el máximo fue 85, 79 y 81. Nadie llegó a 90. En los dueños de club termina en 65.
- [x] Ayudante (v0.140.0): 1, 1 y 1,5 años, con 5, 2 y 4 ofertas (en la v0.130.0, 1, 1 y 3). La relación con el principal se movió entre 48 y 66. Fueron a un club mediano propio, uno chico y otro mediano.
- [x] Jugador (v0.132.0): a los dos que no llegaron arriba (nivel 56 y 68) no les alcanza para nada de lo nuevo y no pasan de 1,2 en la cuenta; la tercera (nivel 78, segunda del país) tuvo equipo personal la mitad de su carrera, 10,5 por año, y llegó a juntar 27. Ninguna se compró casa ni auto de jugador.
- [x] Europa: solo llamaron a la tercera. Vivió 6 años en la primera división de Portugal. Repartido en sus 19 años de jugadora, el contrato le dejó 4,5 por año y vivir allá le costó 1,6. A la segunda, de nivel 68, nunca la llamaron.
- [x] La plata del dueño: 47 en promedio las dos, con un máximo de 81 y 91 (en la v0.130.0, 62 y 39, con 98 y 83). El decisor nunca compra la casa porque guarda un año de gastos del club; una persona podría.
- [x] Guardado: lo de la Liga ocupa 121 kB, la Copa 40 y lo que hizo su equipo 6. No creció.
- [x] Velocidad: 700 ms por semana contra 610, pero no se degrada. Entre corridas de GitHub ya había más diferencia que esa (390 en la v0.127.0), así que no se puede decir que el juego sea más lento.
- [x] **La marca global no le llega al que ya tiene los contratos completos** (hecho en la v0.154.0; se midió y la causa era esa). La vida 1 pasó casi 28 años con prestigio de 75 a 85 y nunca tuvo una; las otras dos, el 74 y el 65 % del tiempo. En las ocho carreras medidas para la v0.136.0 tampoco le tocó a nadie. En el código: con los 3 lugares ocupados no entra ninguna oferta (`hayLugar` de `cerrarSemanaDeSponsors`) y los contratos sin faltas se renuevan siempre, así que si llena los lugares antes de prestigio 70 no se libera ninguno. Rescindir existe, pero nada le avisa que una global lo buscaría.
- [x] La tercera jugadora pasó lesionada el 13 % de las semanas ya con el título de Kinesiología (7 % antes; lo común en las otras vidas es de 1 a 4 %), con 1,1 a 1,7 lesiones por año, y su equipo jugó 28 veces sin ella. Es un solo caso: puede ser mala suerte, que compite mucho más o la carga de vivir en Europa. — Medido el 28/12/2026 y no hay nada que corregir: vivir en Europa no lesiona de más. La misma clase de jugadora (24 años, nivel 78, propensión normal, 6 partidas de 3 años por caso, con el decisor automático) tiene 0,80 lesiones esperadas por año en Mirandela y 0,91 jugando acá (1,01 si es de nivel 60); el doble turno se compensa porque la mañana es suave y allá casi no se acumula cansancio (5 contra 27 de media). Los partidos pesan poco: 0,09 lesiones por año con 228 partidos. Una semana de concentración con la Selección tiene cerca de 1,6 veces el riesgo de una normal, pero son pocas por año. Lo de ella venía de antes: 12 de sus 26 lesiones fueron de los 15 a los 20 años, en Argentina. Encaja con una propensión alta (`propensionLesion`, oculta, de 0,5 a 1,8) y mala suerte; su propensión no quedó anotada en la prueba, así que no se puede asegurar.
- El dueño automático dejó alguna mejora del local gastada hasta el piso (10 %) en los dos clubes: pone plata suya para renovar las mesas pero no las mejoras, y con el centro de élite la caja no junta. Es del decisor de las pruebas, no del juego. El club comprado llegó a 79 socios con 72 lugares.
- No se midió: Educación Física, los partidos en vivo ni las becas (ninguna vida pagó una).

Prueba larga del 25/12/2026 (código de la v0.127.0, semilla 7, `mezcla`, corrida 51820854907, 3 vidas y 150 años): errores 0, 390 ms por semana al principio y 363 al final, guardado de 9,7 MB, ninguna quiebra. Resultado (millones de 2026):

- [x] El club fundado (vida 2, 28 años y medio): terminó con 12 mesas, 70 socios, nivel 82 y 5 profes; cubrió sus gastos todas las semanas. El dueño cobró 304 de sueldo, retiró 547 y puso 4,7: unos 30 por año.
- [x] El club comprado (vida 3, 24 años): 12 mesas, 70 socios, nivel 82; también cubrió siempre. Cobró 264, retiró 420 y puso 9,7: unos 28 por año. En una vida entera, fundar y comprar terminan igual.
- [x] La plata del dueño: sin club el entrenador cierra los años con 11 en promedio (máximo 15); con club, con 64 y 65, y llega a 109 y 116. Gana cerca de 3 veces más que un empleado y no tiene en qué gastarla, aunque tiene el equipo completo, la escuelita al máximo, giras, becas y auto. Cerrado el 26/12/2026 con Román: queda como está (ver 05-decisiones). Se retoma solo si, jugándolo una persona, la plata deja de importar.
- [x] Kinesiología (vida 3, a los 25): las lesiones del jugador pasan de 0,69 a 0,57 por año y de 3 a 2 % de las semanas; las de sus alumnos, 0,23 por alumno y por año, casi igual que la vida 2 (0,24), las dos con preparador físico. Una sola vida no alcanza para decir cuánto es del título. No da plata, como se esperaba. Educación Física sigue sin medirse.
- [x] El prestigio estuvo al tope el 60, 21 y 53 % del tiempo. Hecho en la v0.136.0. Medido con las mismas carreras de 20 años con y sin el cambio (principal de 35 años, semillas 7 y 21; plata en millones de 2026, por año en los últimos 10):
  - Empleado: prestigio de 97 y 99 a 67 y 71; entra 21,3 y 19,5 → 20,2 y 18,7; sale 21,0 y 19,0 → 19,4 y 18,2; termina con 8,3 y 9,2 → 13,4 y 9,2.
  - Dueño de un club: prestigio de 56 y 96 a 55 y 68; entra 35,2 y 33,7 → 32,4 y 27,5; sale 28,5 y 28,1 → 25,1 y 21,3; termina con 18,9 y 66,9 → 23,6 y 60,8. El club llega igual a 12 mesas y unos 70 socios.
  - Nadie pasó una semana en rojo. El tope alcanzado fue 84: la meta de prestigio 90 queda muy difícil.
  - En ninguna de las ocho le tocó una marca global, así que se midió aparte: la tiene el 67 % del tiempo desde 85 antes y desde 72 ahora, y cobra lo mismo.
- [x] Estrés alto 0 % en las tres. Aprobación de la Selección: promedio 57, 46 y 58, nunca al tope.

Pedidos del chat de interfaz sin hacer:

- [x] (28/12) Arrancar de ayudante: motor y API hechos (v0.157.0). La pantalla está anotada abajo, en lo de la interfaz.
- [x] (28/12) Los cuatro pedidos del entrenador y los peinados: v0.156.0. Queda el del nivel y los atributos del entrenador (se define con Román). Las rutas del placard salieron de los pendientes (28/12): `pruebas/partido-jugable/preparar/mesas.py` ya estaba bien y `laboratorio/miniatura/proceso/telas.py` ya lo arregló el chat del laboratorio (dc94b8b). El pedido del 26/12 «Dos rutas del placard» de `cambios-interfaz-claude.md` está resuelto entero: el chat de interfaz puede cerrarlo.


Interfaz (la hace el chat de interfaz; el detalle en `cambios-interfaz-claude.md`). Revisado el 28/12/2026 (v0.154.1) contra lo que carga el juego publicado, `prototipos/juego-01/` y lo que importa: cada pantalla, acción y aviso de la API, uno por uno.

- [ ] (29/12, v0.160.0) **La habitación de Mirandela en la concentración** (pedidos 13 y 14 de `cambios-interfaz-claude.md`, resueltos en motor y API): `inicioJugador.concentracion` trae `nombre`, `torneo`, `desde`, `hasta`, `quedanSemanas` y `texto` (null si no está); en esas semanas `plantilla.enElCentro` es `true` y en `inscripciones` los torneos de acá traen `motivo`. Idea de Román: la habitación pasa a ser la de Mirandela, con los detalles del centro, como al vivir en Europa.
- [x] (29/12, v0.161.0) **Avisar que no va a la concentración**: mensaje `noIrALaConcentracion`.
- [ ] (29/12, v0.161.0) **El botón de no ir a la concentración** (interfaz): `inicioJugador.concentracion` trae `va` y `puedeCambiar`; con `puedeCambiar`, ofrecer `noIrALaConcentracion { noVa }` y mostrar `sePerdio`. Con `va: false` la habitación es la de su club.
- [x] (29/12, v0.165.1) **`torneos-por-equipos.js`:** arreglada la falla del juego (partidas convertidas de antes de la v0.150.0: ahora dice "Quedó afuera en la primera etapa") y la de la prueba (su jugador pasa de 86 a 92, porque con 86 ya no entraba a la Selección).
- [x] (29/12) La falla de `vida-de-prueba.js` (puesto 61 del Ranking Nacional) ya no aparece: revisada con la v0.165.0, errores 0.
- [ ] (28/12, v0.159.0) **Ranking de la Federación mixto y beca de proyección** (los dos pedidos del 28/12, ranking y WTT pagos, están resueltos en motor y API): sacar el botón Caballeros / Damas del ranking de la Federación (`sexo` llega en `null`); en `torneosDeAfuera`, mostrar `beca` y `pagaLaBeca`; el aviso `becaDeProyeccion` ya sale como aviso común.
- [ ] (28/12, v0.158.0) **Los ejercicios del profe en el cuaderno** (pedido del 28/12 de `cambios-interfaz-claude.md`, resuelto en motor y API): cada turno del club de `plantilla` y `planDelProfe` trae `delProfe` con los 3 ejercicios (nombre y lo que trabaja) y `siTeEscucha` si hay un pedido pendiente. Los motivos `foco`, `extraPorCuenta` y `extraCharla` de `planDelProfe` cuentan lo que hizo el profe. Ver `api/LEEME.md`, "Cómo trabaja el profe".

- [x] (29/12, v0.165.0) **El pedido de interfaz de trabajar sin título** quedó resuelto en motor y API (`estudioYTrabajo` devuelve `puede: false` con su motivo). De paso cambian `combinaciones[].acciones` (de principal, el medio trabajo lleva 2) y los textos `deEntrenador` de Administración y de la carrera fuera del deporte: la interfaz los muestra tal como llegan.
- [ ] (29/12) **Atributos del entrenador:** 9 atributos y tres fuentes nuevas, decididos con Román (ver Decisiones). Etapa 1 hecha (v0.162.0): los 9, arranque, subida y la pantalla `atributosDelEntrenador`. Etapa 2 hecha (v0.163.0): cada uno pesa en lo suyo, y la pantalla trae `pesaEn` (en qué pesa) para mostrar. Etapa 3 hecha (v0.164.0). **Interfaz:** elegir el tema de la capacitación (`cursos`, `proximos[].temas`, y el freno `cursoDisponible` ya trae una opción por tema) y la pasantía (`atributosDelEntrenador.pasantia`, mensaje `pasantia`). Falta la prueba larga de los atributos: ya está preparada (el decisor estudia y hace pasantías, y el seguimiento lo imprime). La corta (6 años de principal con plata de sobra) dio nivel 78 contra 68 sin aprender nada. Los cursos suben los 9 parejo. **Interfaz:** ya puede armar la ficha del entrenador con esa pantalla (resuelve el pedido del nivel).
- [x] (29/12, v0.166.2) **Pedido de interfaz, elegir el tipo de entrenador:** `tipoDeEntrenador` ya manda `atributos` (clave, nombre y valor) en cada tipo de `datos.tipos`: no hace falta asumir los grupos.
- [x] (29/12, v0.166.1) **Antes de la próxima prueba larga:** el jugador automático ya no deja gastar las mejoras del club propio (el dueño pone lo que falta). El seguimiento ya imprime además el tipo de entrenador y qué atributos quedan en su tope (comprobado con corridas cortas, `fundar` y `ninguno`). Queda lanzar la prueba larga, con permiso de Román.
- [ ] (29/12) **Interfaz, tipos de entrenador (v0.166.0):** el freno `tipoDeEntrenador` (`datos.tipos` con nombre, texto, tope y cuál es el natural); el tipo y el `tope` de cada atributo en `atributosDelEntrenador`; en "De ayudante", opcional, elegirlo ahí con `tipoDeEntrenador` (`estado.opciones.deAyudante.tipos` y `tipoNatural` de cada pasado). En la beca de proyección ya llegan `viajes` y `fueraDeAmerica` para dibujar los cupones.
- [ ] (28/12, v0.157.0, pedido por Román) **Arrancar de ayudante en la pantalla de crear.** Las opciones vienen en `estado.opciones.deAyudante` (`arranque`, `edad { min, max }` y los tres `pasados` con `texto`, `beneficio` y `contra`), aparte de `arranques`, así la pantalla de hoy no cambia hasta que se sume. `nuevaPartida` y la acción `renacer` van con `arranque: 'deAyudante'` y `pasado`; `proximaVida` recibe `pasado` (cambian los ahorros) y ahí las zonas vienen sin la plata de cada club. La partida arranca ya en la etapa entrenador. Explicado en `api/LEEME.md`, "Empezar de ayudante".

La etapa de jugador está entera, menos los partidos en vivo. Le falta:

- [ ] Avisar lo que se perdió con una acción (v0.145.0): `sePerdio` en la respuesta de `accion`. Hoy lo dice solo el panel de pruebas; al pedir el pase o cambiar de trabajo no se avisa.
- [ ] La marca global con los contratos completos (v0.154.0): mostrar `deja` en las ofertas del celular. El aviso ya llega con su texto y sus dos opciones.
- [ ] Con qué plan táctico salió en cada partido (v0.90.0): `plan` de cada partido de `torneosJugados`. Elegirlo ya se puede.

Los partidos en vivo, en pausa hasta que Román decida sobre el cuaderno de prueba (`pruebas/partido-jugable/`):

- [x] (29/12) **Cuaderno, lo que dijo Román al probarlo** (ahora sí se refleja lo que intenta hacer; el profe y el minuto no se notaban): hecho con su aprobación. Lo que dice el profe queda señalado en azul (golpe subrayado o lado rodeado) y se ve cómo salió del minuto; sin sonido; botón "?" con lo que significa cada dibujo; sin leer el saque. Probado un partido entero en PC y celular sin errores.
- [x] (29/12) **Idea de Román: 4 formas de jugar un partido:** simulado como ahora; simulado completo viéndolo en el cuaderno; en el cuaderno simulado hasta lo importante; jugado completo. En revisión. El motor ya tiene `partidosEnVivo: ninguno` y las intervenciones `plan`, `puntosImportantes` y `todo`; `ninguno` es general, no por tipo de partido. Román (19:40): como no se sabe si llega al quinto, con el rival ganando 2 sets se ofrece entrar o seguir simulando hasta cerca de la definición. Claude propuso: ofrecer al empezar el set en que el rival puede ganar, y otra vez si ese set (o uno en que puede ganar el usuario) llega parejo al final; aprobado (19:42). **Hecho en el motor (v0.167.0).**
- [x] (29/12) Román suma a las cuatro formas: elegirlas por tipo de partido (también "simulado"), un botón para saltear mientras mira, que frena en el próximo momento importante y no va directo al final (el motor tiene que marcar esos puntos) y "el que viene lo juego yo". Explicado cómo se haría en el motor (el partido queda abierto hasta que se termina de mirar); falta que confirme que se implementa. **Hecho en el motor (v0.167.0).**
- [ ] (29/12) **Para el chat de interfaz: pantallas de las cuatro formas (v0.167.0).** Ver "Las cuatro formas de jugar un partido" en `api/LEEME.md`: elegir la forma (general y por tipo de partido), mostrar el partido en el cuaderno con los frenos `mirar` y `entrar`, el botón de saltear (frena en los puntos con `momento`), "el que viene lo juego yo" (`jugar:N` con `datos.partido.jugarDesde`) y descartar los puntos desde N al volver a recibirlos. `partido-01` lista todas las intervenciones solo: ahora le aparecen tres más. De paso: el pedido "Nivel y atributos del entrenador" ya está hecho en el motor (v0.162.0 a v0.166.2) y los nombres de los pasados de ayudante, en la v0.167.0.
- [x] (29/12) Pedidos de interfaz: el rival con sexo, edad, aspecto y club, y el profe entre sets viendo el partido. **Hecho (v0.168.0).** Para el chat de interfaz: el club llega como `club`, `clubId` e `identidadDelClub` (igual que en `inicioJugador`) y el consejo como `consejoDelSet` en el punto que cierra el set.
- [x] (30/12) `pruebas/revisiones/aspecto.js` marcaba "MAL el heredero empieza sin barba": era de la prueba, no del juego. Desde la v0.166.0 el nuevo principal tiene que contestar su tipo de entrenador, la prueba no lo contestaba y por eso no dejaba renacer. Arreglada.
- [x] (29/12) **Cuánto pesa elegir en el cuaderno** (`pruebas/partido-jugable/medir.mjs`, 100 partidos enteros por forma, profe equilibrado bueno; partidos / puntos ganados): con criterio 56 % / 51,3 %; profe solo cuando conviene 69 % / 53,1 %; al azar 17 % / 44,3 %; siguiendo siempre al profe 15 % / 44,2 %; a propósito mal 0 % / 32,2 %; siempre lo mismo 0 % / 35,5 %. Elegir pesa mucho; obedecer las marcas al pie de la letra rinde como elegir al azar (causa sin comprobar: probablemente queda previsible).
- [x] (29/12) Separado (`node medir.mjs 100 equilibrado bueno marcas`, todo sobre la elección con criterio): con criterio 56 % / 51,3 %; obedeciendo el golpe 61 % / 51,9 %; el lado 50 % / 50,4 %; los dos 49 % / 50,4 %. Hay lado marcado en el 67 % de las decisiones y golpe marcado en el 1 %. **Las marcas casi no perjudican**: el 15 % de "siguiendo siempre al profe" salía de que todo lo no marcado se elegía al azar (la explicación de que quedaba previsible no se sostiene).
- [ ] (29/12) Que Román pruebe el cuaderno con esos cambios y diga si el profe y el minuto ahora se notan, y si las marcas no terminan eligiendo por él.

- [ ] La pantalla del partido, con el minuto (v0.141.0: `decision.tipo` `minuto`), la presión (v0.143.0: `aprieto`), el golpe previsible (v0.128.0: `previsible`) y la serie de equipos (v0.87.0). Hoy el juego pide siempre `partidosEnVivo: 'ninguno'`.
- [ ] La de dobles, con cuatro jugadores (v0.86.0): cuando esté, manda `ajustes { doblesEnVivo: true }`.

La etapa de entrenador (la 1 está en la rama `oficina-borrador`; de jugador, "Dejar de jugar" queda bloqueado hasta que esté):

- [ ] El paso a entrenador y la oficina: elegir club (`sinClub`), los consejos del principal (v0.83.0) con `porQueSeMovio`, y qué piden los clubes para el puesto (v0.140.0: `puestoDePrincipal` y `porQue` en cada oferta).
- [ ] La semana con los alumnos: la propuesta (v0.84.0), el tiempo que gasta cada decisión (v0.98.1), `accionesDeLaSemana` (v0.68.0), `entrenamientoDeAlumnos` (v0.70.0) y `presencia`.
- [ ] Lo que rodea al entrenador: `scouting`, `negocios`, `becas`, `equipoPropio`, `escuelita`, `nivelDeVida` y el técnico de la Selección.
- [ ] El club propio: otra mesa y el sueldo del dueño (v0.127.0), los auspicios (v0.123.0) y el centro de alto rendimiento (v0.130.0).
- [ ] El retiro y la vida nueva: `renacer` y el final de la vida.

Aparte:

- [ ] Sonido: el juego todavía no tiene ninguno (los del cuaderno de prueba están en `pruebas/partido-jugable/sonidos/`).
- [ ] Los nombres de los 21 clubes: Román no está seguro de si quedan los inventados o vuelven los reales (28/12/2026). Mientras no lo decida, siguen los inventados y **no se borran** las copias viejas de `prototipos/semana-13/` e `prototipos/inicio-04/`, que tienen los reales. Volver es posible: los `id` no cambiaron y la tabla de equivalencias está en `cambios-interfaz.md`; harían falta los nombres en `data/clubes.js`, una migración como la 21→22 y resolver los escudos y camisetas, que se dibujaron para los inventados.
- [ ] Antes de pasarle el juego a otras personas, publicarlo aparte del registro: ahí están los nombres reales y la tabla de equivalencias. Desde la v0.118.0 lo publicado ya no lleva el registro, pero el repo sigue siendo público: ahí se ve igual.

Hecho por el chat de interfaz y comprobado en el código:

- [x] Semana y profe: el plan del profe en el cuaderno (v0.81.0), la semana en Mirandela con sus motivos (v0.82.0), lo que pasó en la semana (v0.67.0 y v0.69.0), la escuela y los campamentos (v0.121.0), pedirle un ejercicio y cuándo estudiar (v0.137.0 y v0.138.0), el profe dibujado (v0.144.0).
- [x] Torneos: la casilla de dobles (v0.85.0), pedir el dobles (v0.87.0), la pareja (v0.88.0), los de afuera (v0.89.0), elegir el plan táctico (v0.90.0), faltar a la Liga y los títulos escritos (v0.95.0), los que vienen (v0.125.0), la modalidad escrita (v0.131.0), jugar lesionado (v0.148.0 y v0.153.0), las tablas de los rankings (v0.126.0 y v0.149.0), y la Liga y la Copa (v0.150.0).
- [x] El jugador: crear con la familia y el club (v0.116.0), estudio y trabajo (v0.117.0), cómo viene entrenando (v0.119.0), el grupo de los 8 mejores (v0.120.0), recategorizarse (v0.126.0), el equipo personal, la casa y el auto (v0.132.0), vivir en Europa (v0.131.0, v0.134.0 y v0.135.0) y la barba (v0.142.0).
- [x] Los escudos y camisetas de los 21 clubes (v0.97.0) y el panel de pruebas entero (v0.151.0 y v0.152.0).

## Historial

- [x] (25/12) La receta fija de saque y recepción que ganaba de más: v0.128.0.
- [x] (25/12) Por qué el club fundado no crecía: v0.127.0. El detalle, en la prueba larga del 25/12.
- [x] (26/12) Dos pedidos del chat de interfaz sobre pedirle un ejercicio al profe: v0.137.0. La chance que se muestra es la misma cuenta que usa la semana (dice 37 % y en 60 semanas lo escuchó el 35 %).
- [x] (26/12) Pedido del chat de interfaz: elegir cuándo estudiar en exámenes o al ponerse al día: v0.138.0.
- [x] (26/12) Dos pedidos del chat de interfaz: renovar con el equipo de Europa sin volver y el nombre de los turnos en Mirandela: v0.135.0. Probado en dos ligas con cada final: renovando enseguida, el último día y sin renovar, y dos temporadas seguidas.
- [x] (25/12) Tres pedidos del chat de interfaz sobre Europa: la tabla de la liga, volver antes y el costo de los viajes desde allá: v0.134.0. Medido un año con el mismo jugador antes y después, yendo a todo lo que podía: en la 1ª de Portugal gasta 18,7 millones contra 19,5 y en la Pro B 24,7 contra 24,5. Gasta parecido, pero ahora le conviene lo de Europa (5 y 3 torneos allá) y antes lo de América. Sin ir a ninguno, todo igual.
- [x] (25/12) Dos pedidos del chat de interfaz: avisar que no va con la Selección (v0.133.0; el botón ya está del lado de la interfaz y aparece solo) y poner a GPT en pausa en el registro.
- [x] (25/12) Seis pedidos del chat de interfaz: modalidad de cada resultado, torneos no jugados por viaje, resultado del selectivo, vivir en Europa en el inicio, la oferta de Europa escrita y textos: v0.131.0. De paso: la llave B y el selectivo sumaban títulos en el resumen de torneos, y ya no.
- [x] (25/12) Los cuatro pedidos del chat de interfaz: la Carrera de Campeones completa, el país escrito, retirarse desde los 18 y qué pasaría al recategorizarse: v0.126.0. La chance de cada división se comparó con 4.000 recategorizaciones de verdad en 5 niveles distintos y no se aparta más de 3 puntos.
- 24/12/2026: `pruebas/seguimientoDeVidas.js` mide también al jugador (qué estudia y trabaja, a qué edad se recibe y cuánta plata le rinde el título, semanas en rojo y en ajuste, avisos para salir de la deuda, quiebra, cuota, grupo de competencia, factor de entrenamiento y nivel por edad) y las lesiones de los alumnos del entrenador. En `vidasSeguidas.js` cada vida estudia una carrera distinta, para que los títulos se midan. Comprobado con dos corridas cortas (un jugador de 16 a 21 años y un entrenador que se retira); se lanzó la prueba larga de 3 vidas (semilla 7, `mezcla`) en Actions. Falta leer el resultado.
- [x] (25/12) El grupo de competencia y la cuota según el tamaño del club: v0.120.0. **Medido el 25/12/2026 en una copia de la v0.119.0.** Solo entrenamiento (8 personas, 4 sesiones por semana), nivel a los 28 sin y con el grupo: club chico 69,8 y 70,6; otro chico 69,5 y 71,1; mediano 70,8 y 72,1; otro mediano 70,2 y 71,4; grande 72,1 y 72,7; otro grande 71,3 y 72,4. Entre los 16 y los 20 años está en el grupo el 92 a 97 % del tiempo en el chico, 64 a 81 % en el mediano y 19 a 35 % en el grande. Con 9 puntos más de techo, el mejor caso da 81,8. Carreras completas de los 15 a los 22 (1 semilla, sin torneos de afuera, club fijo, 24 en total: con las tres familias, y con apretada y media en la variante del premio): ninguna quiebra, y a los 22 el grande sigue primero (58,9 a 60,7 con familia apretada). Los torneos perdidos por plata varían tanto entre corridas iguales que no se puede decir que la cuota los cambie. Recentrar la curva para que el promedio no suba castiga al que no entra (el mediano queda unos 0,5 a 1 punto abajo de hoy): conviene dejarla como está y que el grupo sea solo un premio.
- [x] (24/12) Entrenar mejor mueve el techo: v0.119.0. Antes, desde 2 o 3 sesiones por semana todos llegaban casi al mismo nivel. Medido con 8 personas, solo el entrenamiento, 4 sesiones por semana, nivel a los 28, antes y ahora: club chico 70,8 y 69,8; otro chico 70,9 y 69,5; mediano 70,9 y 70,8; otro mediano 70,7 y 70,2; grande 70,9 y 72,1; otro grande 70,9 y 71,3; chico, mediano a los 13 y grande a los 18, 71,1 y 72,2. Con 9 puntos más de techo, el grande pasa de 79,7 a 80,7. De 150 personajes nuevos, el mejor techo es 83,9 (86,4 entrenando lo mejor posible todos los años); los tres mejores argentinos de 3 mundos van de 83,7 a 89,9.
- [x] (24/12) Pages publica con GitHub Actions (lo cambió Román). Comprobado en la página real con un navegador de prueba: la portada aparece en 3,4 s la primera vez y en 1 s las siguientes, el juego queda guardado entero, abre sin internet y cada cambio en `main` se publica solo en menos de un minuto. El registro ya no está en la página.
- [x] (24/12) Pedidos de interfaz: el `clubId` de cada TMT y publicar el motor en un solo archivo. Y que una lesión no le termine la carrera a un chico: v0.118.0. En la prueba local con el juego armado: al volver a abrirlo pide 1 archivo, abre sin internet y con una versión nueva baja solo lo que cambió. El juego guardado entero pesa 12 MB.
- [x] (24/12) Estudiar y trabajar como decisión de verdad, y la quiebra del que estudia: v0.117.0. Antes, en 8 carreras de prueba desde los 15 años, 4 terminaban quebradas entre los 21 y los 23. Medido con la v0.117.0 en una copia sin torneos de afuera (300 jugadores, familia de clase media, decisor automático, de los 16 a los 30; 2 semillas): 13 vidas y ninguna quiebra. El que estudia se recibe entre los 24 y los 27 porque en algún momento tiene que trabajar. Nivel a los 26 y a los 30, semilla 3: sin estudiar 64,1 y 64,3; estudiando 63,6 y entre 64,1 y 64,3. Lo que gana trabajando a los 29, por año: 16,5 millones sin título, 20,6 con Administración y 24,8 a 26,4 con otra carrera. Falta medir la etapa entrenador a lo largo de los años con cada título.
- [x] Familias y club de inicio (v0.116.0). Medido con la semilla 3, seis partidas por arranque (las tres familias, empezando en el club de menos nivel y en el de más nivel de CABA Norte): 4 años desde los 10, nivel final entre 43,4 y 44,7; 5 años desde los 15, entre 56,7 y 57,5. Torneos que no pudo pagar en 5 años: con lo justo 64 y 76, clase media 53 y 56, buena situación 1 y 1.
- [x] (24/12) Pedido de interfaz: guardar cómo es el personaje y en qué club arranca cada zona: v0.111.0.
- [x] (23/12) Pedidos de interfaz: los avisos de la Selección para el jugador, y contratar al community manager y romper contratos: v0.109.0.
- [x] (23/12) Pedido de interfaz del escudo y la camiseta de los clubes nuevos: v0.107.0.
- [x] (23/12) Pedido de interfaz para la pantalla principal, el club y hasta dónde llegó cada partida guardada: v0.106.0.
- [x] (23/12) Comprar un club era casi imposible (visto con la corrida 51404341448): v0.105.0.
- [x] (23/12) Pedido de interfaz del texto "seguidors": v0.105.0.
- [x] (23/12) Pedido de interfaz del progreso de cada atributo: v0.104.0.
- [x] (23/12) El club propio chico nunca juntaba para renovar las mesas: v0.103.1.
- [x] (23/12) Club propio que se hundía, socios que llegaban de golpe, profes que no se pagan y cuota sin costo: v0.103.0. La causa del hundimiento era que se podía retirar la plata de las cuotas del préstamo.
- [x] (23/12) El principal casi nunca podía reclutar porque su grupo se pasa del cupo: tiene lugares aparte (v0.102.1).
- [x] (23/12) Plata del entrenador, paso 2, en qué gastar: becas y giras (v0.98.0), equipo propio (v0.99.0), nivel de vida (v0.100.0) y escuelita de barrio (v0.102.0). El torneo anual quedó descartado.
- [x] (23/12) Pedidos del chat de interfaz para el álbum (figuritas guardadas e historia de la carrera): v0.101.0.
- [x] (23/12) Nivel de vida del entrenador: v0.100.0.
- [x] (23/12) Equipo propio del entrenador: v0.99.0.
- [x] (22/12) Pedidos del chat de interfaz sobre la plata (condiciones de los préstamos, préstamo pedido, textos) y el club propio en el pase: v0.98.2.
- [x] (22/12) Ranking para los torneos por invitación y contador de acciones completo (pedido de GPT): v0.98.1.
- [x] (22/12) Becas y giras para los alumnos del entrenador: v0.98.0.
- [x] (22/12) Títulos de las llaves del Grand Slam y elegir entre la Liga y un torneo: resueltos en la v0.95.0.
- [x] (22/12) Lugar en las Súper Series, Grand Slam en el historial y `nombre` separado en `torneosJugados`: resueltos en la v0.94.1.
- [x] (22/12) Torneos 01: costo, dos Regionales, nombres de los dobles, por qué no puede anotarse y textos: resueltos en la v0.94.0.
- [x] (22/12) Repetir el Bloqueo o el Globo ganaba más del 70 %: resuelto en la v0.93.0.
- [x] (22/12) Pedidos al motor de la pantalla de partido: golpes imposibles y nombres, hechos en la v0.92.0; cambiar ajustes con el partido empezado, descartado por el usuario.
- [x] (22/12) Etapa E, pasos 2 y 4 (detalle del partido y configuración por tipo de partido): hechos en la v0.91.0. Falta la interfaz.
- [x] (22/12) Pedido al motor: las salidas con amigos como sugerencia paga: hecho en la v0.91.0, también en Mirandela.
- [x] (22/12) Plan táctico para los partidos que no son en vivo: hecho en la v0.90.0. Falta la interfaz.
- [x] (22/12) Anotarse en un WTT desde la API: hecho en la v0.89.0. Falta la interfaz.
- [x] (22/12) Partidos en vivo de dobles, mixtos y la serie de equipos, en 4 etapas: v0.85.0 (lo de afuera como importante e inscripción a dobles), v0.86.0 (dobles y mixto en vivo), v0.87.0 (la serie de equipos y pedirle el dobles al capitán) y v0.88.0 (elegir pareja). Falta solo la interfaz.
- [x] (21/12) Pedido de GPT de límites de atributos hecho en la v0.76.0 (etiquetas por ejercicio y por sesión, sin techos). Queda opcional: lo mismo para los alumnos del entrenador.
- [x] (21/12) Cara de ejecución y mano hábil, opción A, hecha en la v0.77.0. La opción B (que la mano pese en singles) el usuario la descartó (21/12).
- [x] (21/12) Prueba larga de 3 vidas con la v0.76.1 (club comprado), errores 0: el desgaste ya no hunde el club (mesas nunca bajan de 45 %, 23 a 33 renovaciones por vida, sin ventas forzosas ni apuros, caja mínima positiva), pero el decisor del club nunca instala mejoras (mejoras hasta 0 en las 3 vidas, con la caja en cientos de millones) y la caja se acumula sin uso (de 100 millones a 19.600 millones). Pendiente, con aprobación: que el decisor instale mejoras (hoy exige `caja > reserva*3 + costo`, pero la caja alcanza de sobra: revisar por qué no entra `proximaMejora`) y que el dueño no deje la caja sin invertir. Hecho en la v0.78.1 (decisor instala mejoras; prueba corta de 10 años: 3 mejoras el primer año, 4 al cuarto, sin apuros). Confirmado con la prueba larga de la v0.78.1 (21/12): mejoras hasta 3, 4 y 4, sin apuros. La caja de miles de millones era inflación: en pesos de 2026 son 7 a 11 millones.
- [x] (21/12) Pedido de GPT del acumulado semanal sin redondear, hecho en la v0.80.1.
- [x] (21/12) Idea 8, parte 1: consejos y semana en Europa, hecha en la v0.82.0.
- [x] (22/12) Idea 8, parte 2: los consejos del principal cuando sos ayudante, hecha en la v0.83.0.
- [x] (22/12) Idea 8, parte 3: propuesta de la semana cuando sos principal según lo que ve el entrenador, hecha en la v0.84.0.
- [x] (21/12) La semana que arma el profe, idea del usuario: hecha en la v0.81.0 para el jugador. Con el aviso de semana vieja desde la v0.81.1. Falta que GPT ponga el botón, la pantalla y el aviso, y llevarla a Europa y a la etapa entrenador (junto con los consejos de la idea 8, con aprobación).
- [x] (21/12) El decisor del club renueva con media reserva y `vidasSeguidas` imprime la caja en pesos de 2026: hecho en la v0.80.2, medido con una prueba corta de 4 años. Queda confirmarlo en la próxima prueba larga de 3 vidas (con permiso del usuario).
- [x] (21/12) Turnos por club solo para el usuario (v0.75.0), el mundo sin cambios. Llevarlos al mundo el usuario lo descartó (21/12) para no romper el balance; queda opcional solo los datos reales de cada club. Idea original: que cada club tenga días fijos de entrenamiento (2 a 5 por semana). Hoy los clubes no tienen agenda: la sesión de club se pone en cualquier franja y los jugadores del mundo entrenan según su dedicación. Se haría por etapas: datos y API sin efecto, después solo para el usuario con franjas cerradas omitidas, y al final para el mundo midiendo el balance. Faltan los datos reales de cada club.
- [x] Club propio, las 3 etapas hechas (v0.71.0, v0.72.0 y v0.73.0, esta el 21/12): medida la etapa 3 con las pruebas largas del 21/12; antes faltaba medirla con la prueba larga de 3 vidas (el desgaste es un gasto nuevo que puede hundir clubes chicos y el TMT en sede mueve plata y prestigio), con permiso del usuario. Los números del desgaste y del TMT en sede son un primer valor a calibrar. Idea abierta: mostrar en la prueba larga un resumen de mejoras y condición del club por vida.
- [x] (22/12) Textos del profe en masculino: desde la v0.84.1 los consejos, el plan de la semana, el centro y el plan de partido concuerdan con la persona y con el rival (`engine/textos.js`, revisión `textos.js`).
- [x] Inflación del ranking: el corte de Honor sube unos 65 puntos por año (en 12 años llega a 2900 o 3200; el real está en unos 2300). Viene de que ganar suma más de lo que resta perder (×1,5 o ×2 contra ×1). Preguntar si el ranking real se infla con los años antes de proponer un arreglo

  Resuelto el 10/12/2026: no se corrige. La inflación es real y está hecha así: hace 10 años la punta de Honor andaba por 2400 puntos y hoy por 3300 (unos 90 por año). En el juego sube parecido o algo menos.
- [x] Medir en el celular del usuario (Poco X6 Pro) con la prueba de rendimiento y decidir el tamaño del mundo (¿llevarlo al tamaño real?). Antes, el usuario activa GitHub Pages

  Medido el 10/12/2026 en el Poco X6 Pro (Chrome 137, GitHub Pages ya activo). Con 1000 jugadores: semana sin torneos 42 ms, Súper Serie 387 ms (máx. 553), Grand Slam 616 ms (máx. 637), año completo 7,5 s, partida 2,9 MB. Con 400: 18, 198, 222 ms y 3,5 s. El celular rinde casi como la PC. Rankeados: 272 con 400, 374 con 600, 408 con 800 y 452 con 1000 (el real tiene 519).

  Decidido: mundo de 800 (versión 0.8.2). Para el guardado, usar IndexedDB: la partida pesa unos 2,4 MB y el almacenamiento simple del navegador tiene un tope de unos 5 MB.
- [x] Revisar con el usuario: ¿uno de 15 a 20 niveles menos gana 1 de cada 10 partidos en la realidad? Y si es normal que un tercio de los jugadores figure inactivo (muchos chicos entran y salen)

  Resuelto el 10/12/2026. Inactivos: está bien (en la realidad hay más). Sorpresas: 1 de cada 10 con 15 a 20 niveles menos le parece bien al usuario, pero que uno de 4ta mal rankeado le gane a uno de 1ra es muy raro, aunque no imposible. En el juego, entre el promedio de 4ta (59) y el de 1ra (71 a 74) hay de 12 a 15 niveles, y ahí el de abajo gana 1 de cada 5. Queda como posible ajuste fino para cuando haya pantallas y se pueda probar jugando.
- [x] Normativa, ajuste de escala (hecho el 10/12/2026 en la 0.3.1: tamaños reales, entrada con 500 y mundo inicial con la distribución real). Queda medir la inflación de la parte media en la parte 2
- [x] Hecho el 10/12/2026 en la 0.4.0. Normativa, parte 2: calendario de 16 Súper Series (8 Todo Competidor por división y 8 por edades con niveles mezclados) y Carrera de Campeones (38-31-25…; los 4 mejores de cada edad y de Honor van al Nacional). Revisar ahí el coeficiente de Mayores Caballeros por edad (hoy usa el de Todo Competidor)
- [x] Activar los eventos del calendario que quedaron cargados: Interescuelas (arranque de la carrera), cursos y capacitaciones (etapa entrenador), libro de pases (cambio de club)

  (10/12/2026: el Grand Slam, el Abierto de la República, los dos Grand Prix y los cuatro Challenger ya están activos (Challenger desde la versión 0.18.0). Con ocho torneos nacionales por año, los mejores juegan más y se cansan más: al hacer estrés y lesiones, hay que revisar que no se rompan todos.)

  v0.25: ya activos el Interescuelas y el libro de pases. Quedan los cursos y capacitaciones (etapa entrenador).

  v0.26: ya activos los cursos (3 niveles de 4 módulos, un fin de semana cada uno) y las capacitaciones; los módulos del nivel 2 y 3 son inventados.
- [x] Ranking nacional FATM por categoría (lo menciona la invitación del Abierto: bonifica a los 4 primeros de U9 a U23)

  Hecho en la v0.19.0 (10/12/2026). La bonificación del Abierto a los 4 primeros todavía no se aplica.
- [x] Puntos promedio del Ranking Nacional (promedio de las 4 mejores posiciones, máximo 3 por categoría): activarlos con la Selección y otras actividades aprobadas

  Resuelto el 11/12/2026 (v0.21.0): quien viaja con la Selección recibe, en cada categoría individual del evento donde ya tiene resultados, la suma de sus 4 mejores posiciones en la escala del evento dividida por 4, hasta 3 por categoría y año. En los Regionales, solo si es de la afiliada sede. Por ahora, solo con la Selección; otras actividades aprobadas, cuando existan.
- [x] Rating FATM: la escala por nivel para quien entra con antecedentes es inventada (+20 por punto de nivel arriba de 40). Calibrarla si aparecen valores reales del rating

  Cerrado el 11/12/2026: queda la escala que pusimos (ver Decisiones, datos reales).
- [x] Ranking Nacional al cambiar de categoría por edad: hoy el jugador sigue figurando en la tabla de la categoría que dejó. Definir si se filtra por edad en la pantalla o en el motor

  Hecho en la v0.24.0 (11/12/2026): se filtra en el motor. tablaDelRanking acepta la edad de cada uno y deja afuera a quien ya no puede jugar la categoría; lo usan los WTT para elegir a los argentinos.
- [x] Pantallas del Ranking Nacional y del Rating FATM, y la inscripción del usuario a los Regionales (dos Regionales en la misma semana comparten la misma inscripción)

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Economía: bonificación del Abierto a los 4 primeros del Ranking Nacional de U9 a U23 (es un descuento en la inscripción)

  Hecho en la v0.36.0 (12/12/2026): descuento del 50 % a los 4 primeros del Ranking Nacional de su categoría de menores (monto supuesto).
- [x] Cima argentina: en la prueba de 3 años (semilla 7), el mejor argentino crece de 93 a 97 y queda entre el 41 y el 50 del mundo (real: 70 a 90). Revisar cuánto crecen los mejores del mundo del juego, o bajar un poco la curva del ranking mundial

  Hecho en la v0.24.0 (11/12/2026): venía de adultos fenómeno y techos de hasta 97 en el mundo inicial. Ahora solo un chico puede ser fenómeno y el techo común llega a 92: el mejor argentino queda entre el puesto 71 y el 114 del mundo.
- [x] Torneos resumidos de afuera: a los argentinos que viajan todavía no los cansan ni les mueven el ELO ni la experiencia. Definirlo con la Selección (v0.21)

  Hecho en la v0.24.0 (11/12/2026): cada partido de un torneo resumido cansa, mueve el ELO (contra el del nivel del rival liviano) y suma experiencia a los jugadores completos (argentinos y selecciones de América).
- [x] Reputación: la Liga, la Copa y los dobles todavía no suman logros, solo los individuales. Definir cuánto vale un título de equipo

  Hecho en la v0.24.0 (11/12/2026): un título de equipo o de dobles vale la mitad que uno individual del mismo torneo, para cada integrante (FATM, Liga, Copa y ligas de Europa).
- [x] Ranking mundial: hay unos 330 rankeados por rama (en la realidad, miles). Los puestos de arriba son los que importan; si alguna pantalla muestra puestos más abajo, sumar más jugadores livianos — Cerrado el 22/12/2026: queda así a propósito (12/12/2026): nadie mira del 200 para abajo; se reabre solo si la pantalla se ve vacía.
- [x] Redes sociales, segunda etapa (con la economía y los sponsors): publicar como actividad de la semana, publicaciones de los sponsors, momentos virales, community manager y, con los eventos de vida, polémicas
- [x] Pantallas del ranking mundial, de la reputación y de los seguidores

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Damas que juegan en caballeros en el Abierto (reglamento 7.1.1.3 y 7.2.3.1), sin hacer

  Hecho en la v0.24.0 (11/12/2026): una dama puede jugar la categoría superior (Menores) o la inferior (Senior) en Caballeros; en el mundo, algunas de las mejores de su categoría. Falta la pantalla de inscripción (ya está en Pendientes).
- [x] Pantallas del Abierto: inscripción del usuario (categorías permitidas con opcionesDeInscripcion) y elección de pareja de dobles

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Cuadro B para los que quedan afuera en zona (en la Carrera de Campeones real aparecen "FB" y "1º B", y también suman puntos). Se ve junto con el formato del Grand Slam

  (10/12/2026: en el Grand Slam ya existe la llave Elite B. Falta ver si las Súper Series tienen cuadro B; los datos sugieren que es solo del Grand Slam.)

  Cerrado el 11/12/2026: queda solo en el Grand Slam (la llave Elite B); las Súper Series no tienen cuadro B.
- [x] Hecho el 10/12/2026 en la 0.6.1. Proporción de damas y caballeros en el mundo: parte de damas por edad (que crece entre los chicos) y algo menos de techo en potencia y movilidad, calibrado con el dato del usuario
- [x] Hecho el 10/12/2026 en la 0.6.0. Categorías por edad reales: se cargaron todas (Sub-11 a Sub-23 y Maxi-24 a Maxi-70, en Damas y Caballeros) y las que no llegan a 4 inscriptos se juntan con la de al lado. No había hueco entre 20 y 23 años: existe la Sub-23
- [x] Grand Slam: 2 por año aparte de las Súper Series, con otro formato (falta que el usuario lo explique). (Resuelto el 10/12/2026: solo el Todo Competidor define la actividad.) Antes se preguntaba si las fechas por edades cuentan para pasar a inactivo a quien no tiene categoría (hoy no cuentan)

  Cerrado el 11/12/2026: el Grand Slam está hecho desde la v0.8.0 y lo de la actividad ya se resolvió.
- [x] Hecho el 10/12/2026 en la 0.15.0. Torneo Nacional con los clasificados de la Carrera de Campeones: Campeonato Argentino de la FATM con padrones de las otras afiliadas.
- [x] Rendimiento del Campeonato Argentino: 1,5 s por año en la computadora (unos 4.500 partidos). Medir en el celular y, si hace falta, simular más rápido las categorías donde no juega el usuario
- [x] Cubierto por la medición del 12/12/2026: la semana más lenta del año (la del Campeonato Argentino) tarda 1,1 s en el celular y 0,43 s en la PC; no hace falta simular más rápido las categorías donde no juega el usuario.
- [x] Selección argentina y circuito internacional: usar el rating y los títulos nacionales para las convocatorias (Sudamericano, Latino) y aplicar la regla del top 400 mundial del Todo Competidor

  Resuelto el 11/12/2026 (v0.21.0) con el reglamento de selectivos. Convocan el Ranking Nacional y el cuerpo técnico, que mira nivel, Rating FATM y potencial; los títulos nacionales pesan a través del ranking. Los del top 400 mundial entran directo a la llave A del Todo Competidor en el Campeonato Argentino y los Abiertos. El Latino queda afuera hasta tener sus datos.
- [x] Pantallas del Nacional: viaje con la delegación, aviso de convocatoria (por la Carrera o por elección del cuerpo técnico) y opción de no viajar

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Normativa, parte 3: entrada de jugadores nuevos por el circuito TMT con tabla de equivalencias (los W.O. con certificado ya están hechos en la 0.10.0)
- [x] Al hacer la Liga de Equipos: W.O. en el último partido sin chances más seguido que en las Súper Series. Al hacer la economía: la inscripción se paga aunque se dé W.O., y sin aviso a veces se cobra el doble

  Hecho en la v0.24.0 (11/12/2026): en la última ronda de zona, un equipo que ya no puede pasar no se presenta el 12 % de las veces (no el del usuario). Lo de la inscripción pasó a un pendiente de economía.
- [x] Reparto de los jugadores del mundo inicial entre los clubes según el nivel del club (antes River, nivel 85, tenía sus 3 mejores en 71 y Tomodachi, nivel 43, en 79 y 77). Hecho en la 0.14.1 (10/12/2026), aprobado por el usuario: la relación entre el nivel del club y sus 3 mejores pasó a 0,6 a 0,8, con alguna figura en clubes chicos.
- [x] Liga de Equipos, a revisar en el balance: sale más proporción de equipos de Honor que en la realidad (unos 10 de 70, contra 14 de 266), porque todo jugador de Honor tiene que jugar en Honor. Corregido el 10/12/2026: la División de Honor no crece (siempre 24 rankeados); lo que pasa es que los inactivos con puntaje de Honor (unos 9 a mitad de año) también quedan en Honor y algunos juegan la Liga, y eso es como en la realidad (dato del usuario, ver Mundo real). Propuesta pendiente de aprobación: recategorización de inactivos de muchos años. El estrés alto sube un poco con la Liga (más partidos): se ve junto con estrés y lesiones
- [x] Cerrado sin cambios (12/12/2026): medido en 3 años de mundo (semilla 7), la Liga arma entre 8 y 12 equipos de Honor entre unos 75 (10 a 16 %); en números absolutos está por debajo de los 14 reales. La proporción se infla porque el mundo tiene 800 jugadores y la realidad muchos más en las categorías bajas.
- [x] En la etapa de carrera: recategorización de inactivos (aprobada por el usuario el 10/12/2026). Se pide con 5 años o más de inactivo (dato aparte, a confirmar); la nueva categoría sale del nivel real de hoy con un pequeño error (como el juez del TMT) y el puntaje queda en el medio de esa división. En el mundo la piden los que bajaron bastante de nivel; para el jugador del usuario es una opción al volver.

  Hecho en v0.25: recategorización al cerrar el año de quien pasó 5 años o más sin jugar, a la división de su nivel (engine/carrera/recategorizacion.js); el usuario puede pedirla.
- [x] Medir en el celular cuánto tarda un año con el TMT (página de rendimiento). Si molesta: menos torneos TMT o jugar los de fondo más rápido. Revisar también los rankeados de FeTeMBA (unos 395, apenas menos de 400)

  Medido el 10/12/2026 en el celular del usuario (semilla 2026, mundo de 800): semana sin torneos 94 ms, con Súper Serie 328 ms (máx. 377), Grand Slam 438 ms (máx. 449), año completo 8,4 s (antes del TMT, unos 6 s), partida de 2,4 MB guardada en 28 ms, 406 rankeados. Pendiente de decidir con el usuario si se deja así.

  Decidido con el usuario (10/12/2026): se deja así. Si con las pantallas hace falta velocidad: simplificar los torneos TMT sin el jugador del usuario o simular en un proceso aparte (Web Worker).
- [x] Normativa, parte 4: Liga de Equipos (falta que el usuario cuente cómo se juega: jugadores por equipo, partidos por serie, divisiones, fechas)

  Hecho en la 0.13.0 (10/12/2026) con el reglamento del 2° semestre 2026 que pasó el usuario (ver Decisiones).
- [x] Puntos promedio por representar al país (máximo 1 por temporada), cuando exista la selección

  Reemplazado el 11/12/2026 por la regla del reglamento 2026 (máximo 3 por categoría y año), hecha en la v0.21.0.
- [x] Grand Slam: esperar el PDF del formato antes de anotar los datos (el usuario puede haber errado en alguno). Se mezclan las categorías y es lo que acerca el ranking al nivel de los chicos; con la prueba de carreras se mide si los sub-15 de nivel alto suben de división. Revisar el tope de 48 por cuadro y el tiempo de cálculo en el celular

  Hecho el 10/12/2026 en la versión 0.8.0, con el reglamento de junio 2026. Sin tope por cuadro; una semana de Grand Slam tarda unos 180 ms en la PC (falta medirlo en el celular).
- [x] Progresión por madurez hecha en la 0.7.0 (10/12/2026): los chicos mejoran hasta pasados los 20. Falta ajustar el estrés del mundo y la frecuencia de lesiones; después programar carrera, entrenador, economía, eventos, cambio de club y guardado

  Cerrado el 11/12/2026: estrés y lesiones hechos en la v0.24.0; lo demás sigue en Próximo paso (Estado actual).
- [x] Circuito internacional y rankings mundiales por categoría: hoy no existen, así que un fenómeno no puede ser top 10 mundial de menores como el caso real que contó el usuario. Va con la parte internacional

  Hecho en la v0.20.0 (11/12/2026): ranking mundial de mayores, Sub-19, Sub-17 y Sub-15. Un fenómeno argentino ya puede entrar al top mundial de menores si sale a jugar afuera.
- [x] Activar GitHub Pages en el repo

  Cerrado el 11/12/2026: GitHub Pages está activo desde el 10/12/2026.
- [x] Verificar los datos reales de la pestaña Mundo real (FeTeMBA, FATM, categorías, torneos)

  Cerrado el 11/12/2026: los datos de Mundo real quedan como están (ver Decisiones, datos reales).
- [x] Relevar clubes reales del circuito con su ciudad, y armar las zonas y distancias aproximadas

  Hecho en la 0.11.1 (10/12/2026) con los 21 clubes reales de la Liga que tienen 5 equipos o más, ubicados con el listado de clubes de FeTeMBA. Los clubes más chicos (el listado tiene 74) se pueden sumar más adelante si hace falta.
- [x] Definir el nombre del juego
- [x] Decidido el 12/12/2026: el juego se llama "Una Vida de Mesa", con el eslogan "De la mesa chica a la mesa grande".
- [x] Definir los números finos del balance (se ajustan con el simulador de pruebas)
- [x] Cerrado sin cambios (12/12/2026): la calibración del partido ya se ajustó con datos del usuario en versiones anteriores y no hay un problema concreto; a verificar jugando (jugadores parejos, largo de los puntos, estilos) y se reabre si algo no cierra.
- [x] Definir la economía (precios de material, viajes, ingresos por clases) — Hecho en la v0.27 (economía completa en engine/economia/).
- [x] Armar la lista inicial de eventos de vida
- [x] Definir el estilo visual (paleta, pixel art, pantallas) — Cerrado el 22/12/2026: lo define la interfaz (`interfaz/prototipos/` y su guía de estilo).
- [x] Bocetos en blanco y negro hechos el 13/12/2026 (https://claude.ai/artifact/L9HFzBU1NK235cNrjYcwx4): Inicio (provisorio), semana del jugador, freno por lesión y partido importante, en PC y celular. Faltan: bocetos de la etapa entrenador (Inicio y armar la semana), el Perfil con los 12 atributos y su evolución, y una pantalla de transición de jugador a entrenador con el resumen de la carrera. — Cerrado el 22/12/2026: superado por los prototipos de `interfaz/prototipos/`.
- [x] Que el usuario conteste qué quiere ver siempre a la vista en el Inicio y si le cierra la pantalla de partido (modo 2); después se define el estilo visual y recién ahí se construye la primera pantalla. — Superado el 14/12/2026: el estilo visual se reabrió.
- [x] Reemplazar la tabla provisoria de puntos por la real y confirmar si los torneos por edad suman (hecho el 10/12/2026: tabla oficial de FeTeMBA; suman con coeficiente 1 / 1)
- [x] Proponer la estructura del código (aprobada el 10/12/2026)
- [x] WTT local en Buenos Aires abierto a argentinos que no son de la Selección (v0.22)

  Hecho en la v0.22.0 (11/12/2026): en los Youth Contender de Buenos Aires se anotan, además de la Selección, los primeros 40 del Ranking Nacional de cada categoría (6 de cada 10), con cupo de 8 por categoría y rama.
- [x] Jugador del usuario en el circuito resumido, el Mundial y los JJOO: hoy no sale; desde la v0.22, partido por partido

  Hecho en la v0.22.0 (11/12/2026): se anota en el WTT que quiera y su cuadro se juega partido por partido; al Mundial, los JJOO y el Mundial Juvenil va si la Selección lo lleva.
- [x] Confirmar con la FATM las plazas de Sub-19 y Mayores (hoy 4) y la fecha del selectivo de Mayores (hoy noviembre)

  Cerrado el 11/12/2026: quedan 4 plazas y el selectivo en noviembre (ver Decisiones, datos reales).
- [x] Formatos de los torneos juveniles continentales: aproximados (cupos, pruebas y puntos del ranking mundial); ajustar con datos reales

  Cerrado el 11/12/2026: quedan los formatos aproximados (ver Decisiones, datos reales).
- [x] Mundo inicial: los chicos argentinos arrancan por debajo del nivel que tienen después de un año, así que el primer año Argentina casi no gana medallas juveniles

  Hecho en la v0.24.0 (11/12/2026): los chicos del mundo inicial arrancan con la parte de su techo que permite la madurez, parecido a lo que tienen a la misma edad después de un año de juego. Argentina ya gana medallas juveniles el primer año.
- [x] Rendimiento: 330 ms por semana (570 ms las semanas con Selección); medir en el celular cuando haya pantallas
- [x] Medido el 12/12/2026 con la v0.41 (semilla 2026, 800 activos, solo el mundo). Celular (Poco X6 Pro): semana común 399 ms, con Súper Serie 636 ms, con Grand Slam 738 ms, la más lenta 1103 ms, año completo 24,3 s; guardado real 6,2 MB (763 KB con gzip), guardar 370 ms y cargar 198 ms (476 y 162 con gzip). PC: semana común 150 ms, con Súper Serie 247 ms, con Grand Slam 269 ms, la más lenta 429 ms, año completo 9,2 s; guardado 94 ms y cargar 37 ms (122 y 41 con gzip). Conclusión para las pantallas: la simulación corre en un worker con barra de avance; "avanzar hasta el próximo evento" en lugar de un año de golpe.
- [x] Confirmar cómo anota la FATM a los argentinos en los WTT (hoy copiado de Chile: Selección primero y después por ranking, cupo de 8 en Argentina y 4 afuera) y los tamaños de qualy (aproximados)

  Cerrado el 11/12/2026: queda como en Chile y con las qualy aproximadas (ver Decisiones, datos reales).
- [x] Pantallas de los WTT: lista de torneos para anotarse (torneosParaAnotarse), aviso si quedó afuera (cupo o cuadro lleno), opción de no ir con la Selección y costo del viaje

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Economía: el Youth Contender y el Youth Star Contender de Río son semanas seguidas en la misma ciudad y hoy cuentan dos viajes; al hacer la economía, cobrar uno solo

  Hecho en la v0.36.0 (12/12/2026): torneos de la misma ciudad en semanas seguidas cobran un solo viaje.
- [x] Europa: completar la lista real de clubes de cada división de Portugal y Francia (hoy los que no se conocen son genéricos por ciudad, marcados real: false en data/internacional/europa.js) y confirmar los niveles de cada liga

  Cerrado el 11/12/2026: quedan los clubes y niveles que pusimos, con los genéricos por ciudad (ver Decisiones, datos reales).
- [x] Europa: confirmar los formatos reales (sistema de la serie en Portugal y en Francia, cuántos encuentros tienen las semifinales y la final, cuántos bajan y suben en cada división, ligas de damas)

  Cerrado el 11/12/2026: quedan los formatos que pusimos (ver Decisiones, datos reales).
- [x] Europa: unir a las figuras de la Pro A con la lista del resto del mundo (hoy son dos listas separadas y los de las ligas no tienen ranking mundial)
- [x] Pantallas de Europa: ofertas del mercado (aceptar, rechazar, dejar el contrato), concentraciones (ir o no), tablas y resultados de la liga, la semana en Mirandela

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Reputación: los títulos de liga en Europa todavía no suman, igual que la Liga y la Copa de acá (va con la decisión de cuánto vale un título de equipo)

  Hecho en la v0.24.0 (11/12/2026): el título de liga suma en lo internacional, según la fuerza de la división.
- [x] Europa: los residentes de los padrones de otras afiliadas que vienen al Campeonato Argentino no cargan el viaje de vuelta (el Campeonato solo devuelve los de FeTeMBA que jugaron)

  Hecho en la v0.24.0 (11/12/2026): el Campeonato devuelve a los que viajaron de todas las afiliadas.
- [x] Europa, a revisar en el balance: la cantidad de residentes varía bastante según el sorteo (de 3 a 10 en 4 años, con 6 al empezar); si molesta, hacer que las ofertas dependan de cuántos hay

  Hecho en la v0.24.0 (11/12/2026): las ofertas a los del mundo se regulan por cuántos residentes hay; en la prueba de 3 años quedan entre 6 y 8.
- [x] Pantallas: la semana del usuario tiene que pasar siempre por simularSemana (cierra su carga, su cansancio y sus lesiones); pantallas de estrés, cansancio y lesiones, decisión de abandonar un partido al lesionarse (decidirAbandono) y aviso de una lesión grave que termina la carrera (lesion.terminaCarrera)

  v0.25: jugarSemana (engine/carrera/semanaDelUsuario.js) ya garantiza que el entrenamiento del usuario pase por simularSemana; falta que las pantallas la usen.
- [x] Carrera: qué pasa cuando una lesión grave le termina la carrera al usuario (pase a entrenador)

  Hecho en v0.25: una lesión que termina la carrera cierra la etapa de jugador (cerrarEtapaJugador) y abre la de entrenador con su perfil y su legado.
- [x] Economía: costos de kinesiología y psicólogo; la inscripción se paga aunque se dé W.O., y sin aviso a veces se cobra el doble

  v0.36: hecho lo de la inscripción con W.O. (se paga y, sin aviso, a veces el doble). Falta la kinesiología: hoy no existe como actividad, habría que crearla (propuesta aparte).

  Hecho en la v0.39.0 (12/12/2026): la kinesiología existe como actividad con precio, para el jugador, los alumnos y el club propio.

  v0.27: el psicólogo ya tiene precio. Falta la kinesiología y lo de la inscripción con W.O.
- [x] Economía de la carrera: costo de las clases particulares (hoy solo guarda el gasto), becas de los clubes, ingreso por dar clases y por trabajar (ya se calculan), costo de cambiar de club.

  v0.27: hecho. Clases particulares con precio, becas (cuota cero y material a la mitad en ese club), ingreso por trabajar y por dar clases, y préstamos, deuda y quiebra. Cambiar de club no cuesta: queda como está.
- [x] Guardado: la partida guarda el estado del azar (obtenerEstado) y la carrera completa con número de versión y migraciones.

  v0.28: hecho (guardado/). Formato con cabecera, suma de control, migraciones, IndexedDB, ranuras y autoguardado, y los ids dentro del azar. El estado del azar ya se guarda.
- [x] Etapa entrenador: usa partida.entrenador (estilo que forma, especialidad, lectura táctica, contactos) y el legado ya armados al cerrar la etapa de jugador; sumar alumnos, planificación, scouting y cursos.

  v0.26: hecho. Ayudante con 2 alumnos y entrenador principal, plan de sesiones, pedidos, charlas, psicólogo, videos, plan del time-out, scouting, reclutar, prestigio, cursos en 3 niveles y ofertas de principal.
- [x] Pantallas de la carrera: decisiones de la semana, frenos (lesión, ofertas de club y de Europa, ocupación, libro de pases, retiro), pedidos al profe, clases particulares y legado.

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Fecha real del 2º libro de pases de FeTeMBA: hoy el 1 de julio es inventado; buscarla al ajustar y, si no se consigue, queda así.
- [x] Descartado por el usuario (12/12/2026): la fecha del 2º libro de pases queda como está (1 de julio).
- [x] Economía del entrenador: sueldo de ayudante y de principal, costo de los cursos y del psicólogo (ya quedan guardados en data/entrenador.js), la changa de dar una mano en el club, y fundar o comprar un club propio.

  v0.27: hecho. Sueldo de ayudante y de principal, costo de cursos, capacitación, psicólogo y scouting, reventa de material y TMT propio. La changa de dar una mano en el club es del jugador (ajuste por deuda). Fundar o comprar un club propio pasa a la v0.28.
- [x] Dirigir la Selección y los torneos internacionales como técnico: el nivel 2 y 3 de curso ya lo habilita (puedeSerTecnicoDe), falta conectarlo con engine/internacional/.
- [x] Pantallas de la etapa entrenador (plan de sesiones, alumnos, scouting, cursos) y time-out interactivo en el partido.

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Guardado de la etapa entrenador con su versión y migración (partida.entrenador, formacion del usuario). — Hecho: el guardado incluye partida.entrenador con migraciones (formato 12).
- [x] Club propio (v0.28): fundar o comprar un club, con su plan a aprobar antes. La plata del entrenador hoy se acumula sin dónde gastarla.

  Pasó a la v0.29: la v0.28 fue el guardado.
- [x] Sponsors: quedaron afuera de la economía de la v0.27; van con la segunda etapa de las redes sociales.
- [x] Calibrar sponsors con uso real: hoy solo reciben ofertas los jugadores con fama de redes de 5 o más y el jugador automático típico no llega; revisar umbrales y pagos cuando haya pantallas.
- [x] Medido y dejado como está (ver Decisiones, 12/12/2026): no hay riesgo para la economía. Queda por ver el ingreso del entrenador con sponsors cuando una prueba larga lo ejercite.
- [x] Revisión seleccion-tecnica.js: con la semilla 5 el selectivo no convoca a los que puso el técnico (ya pasaba en v0.40.0; con otras semillas da 0 errores).
- [x] Resuelto en v0.41.1 (12/12/2026): la causa era el orden de las acciones de la semana (la convocatoria quedaba sin tiempo); el bloque del técnico ahora va antes. Confirmar en la corrida larga final.
- [x] Pantallas de la economía: saldo, préstamos, aviso de bloqueos y de semana de ajuste, y la elección de la familia al arrancar (hoy se sortea).

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Probar el almacén de IndexedDB en el celu y en la PC con la página de rendimiento (en Node no existe y no se pudo probar ahí); medir guardar y cargar con y sin gzip.

  Medido el 11/12/2026 en el Poco X6 Pro (Chrome 137), partida recién creada con mundo de 800: sin gzip 5879 KB, guardar 544 ms y cargar 148 ms; con gzip 743 KB, guardar 425 ms y cargar 122 ms. IndexedDB funciona y gzip es más rápido y mucho más chico. Falta medirlo en la PC y con una partida de varios años.
- [x] Pantallas del guardado: lista de ranuras con su resumen, guardar, cargar, copia de seguridad en archivo y aviso si la partida está dañada.

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Diseño de las pantallas pensado primero para la PC (plataforma principal) y adaptable al celu.

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Autoguardado en las pantallas (aprobado el 11/12/2026): al cerrar cada año, al apretar Salir y un intento al pasar la pestaña a segundo plano (visibilitychange), más la opción en ajustes (nunca, anual o mensual) y el guardado manual.

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Club propio (v0.29): cuando haya pantallas, el retiro del entrenador (68 años) tiene que ofrecer vender el club; hoy el motor lo permite con salirDelClub pero no hay un paso de retiro que lo llame. Depende de las pantallas. — Cerrado el 22/12/2026: el freno `retiroDisponible` ofrece vender, cerrar o traspasar el club desde la v0.49.0.
- [x] Club propio: revisar con el usuario la lista de academias en venta (CLUBES\_EN\_VENTA) y los precios de la caja contra la realidad.
- [x] Cerrado sin cambios (12/12/2026): el usuario no tiene datos de precios de clubes y no sabe dónde conseguirlos; quedan la lista de academias en venta y los precios de la caja como están.
- [x] Prueba de estabilidad del mundo a 50 años, con clubes que nacen y cierran. Hecho en la v0.30 (11/12/2026): jugadores, velocidad y tamaño estables; 18 a 22 clubes activos; los institucionales (TMR incluido) nunca cierran; tope de 30; inflación del 10 % bajando al 5 %.
- [x] Retiro del entrenador con legado y renacer en el mismo mundo avanzado, con las salidas del club (vender, cerrar, traspasar a un alumno formado, quedarse de dueño con administrador). Plan a aprobar antes.
- [x] Revisar el equilibrio de los clubes del mundo con la inflación nueva: un club fundado de 3 mesas casi no se sostiene con deuda (la deuda pesa más con menos inflación); ver si hace falta ajustar precios o cuotas.

  Hecho en la v0.37.0 (12/12/2026): fundar baja costos (alquiler y servicios) y comprar sube el precio; el club fundado ya se sostiene y el comprado deja de ser un regalo.
- [x] Retiro del entrenador, legado y renacer (v0.31): hecho, sin herencia de club ni alumno estrella.
- [x] Investigar por qué la vida 3 de la prueba de vidas seguidas (semilla 21, comprar) quiebra a los 33 años como entrenadora.
- [x] Pantallas del retiro (elegir qué pasa con el club) y del renacer.

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Revisar el puntaje del legado (vidas de 460 a 650 puntos con 37 a 45 formados).

  Hecho en la v0.37.0 (12/12/2026): medallas de Selección y títulos de alumnos con menos peso; los puntajes quedan entre 660 y 825 (una vida con pocos formados dio 336).
- [x] La quiebra de la vida 3 de la prueba de vidas seguidas (semilla 21) era el margen de deuda con la inflación aplicada dos veces; corregido en v0.31.1 (el ítem anterior de investigarla queda resuelto).
- [x] Eventos de vida (v0.32): hechos, 14 eventos.
- [x] Sumar más eventos (pareja, mudanza, selecciones, alumnos) y ajustar sus efectos con el uso real.

  Hecho en la v0.38.0 (12/12/2026): 22 eventos nuevos con marcas y cadenas. Queda ajustar sus efectos con el uso real y, más adelante, una kinesiología de verdad (hoy solo hay un evento de espalda).
- [x] Revisar el decisor de fundar un club: en la prueba larga de la v0.39 (semilla 21, vida 2) fundó un club de 6 mesas con 224 millones de aporte, 16 socios y la reserva casi vacía; cerró al año y medio y el dueño quebró a los 27. No lo causó la kinesiología (no había kinesiólogo contratado).
- [x] Mirar en la próxima prueba larga (la de otro cambio) que no haya quiebras por club fundado ni clubes con la caja negativa: lo de fundar club (v0.39.1: reserva, mesas por los 12 que lo siguen y profe solo si las cuotas lo pagan) se midió solo con un script corto.
- [x] Ranking mundial con más rankeados: hacen falta más torneos del circuito o más lugares en los cuadros (hoy unos 30 al año y unos 300 rankeados por rama); más jugadores no alcanza (medido en la v0.40). Proponer opciones al usuario: sumar Feeders y Contenders al calendario, ensanchar las qualys o dar puntos a más rondas.
- [x] Resuelto sin cambios (12/12/2026): no hacen falta más torneos. El ranking mundial queda en unos 300 rankeados por rama a propósito: nadie mira del 200 para abajo. Medido con un script corto (6 años, semilla 7): solo puntúan los argentinos del top 5 % de nivel (unos 50), con mejores puestos entre el 64 y el 134; del 5 % para abajo ninguno puntúa, que es coherente con la realidad. Reabrir solo si la pantalla del ranking se ve vacía.
- [x] Opcional: chequear la agenda de los de la Pro A y otras ligas (que no se anoten a un WTT la semana de su jornada). Hoy no se mira.
- [x] Cerrado sin cambios (12/12/2026): es opcional y el usuario no tiene datos; la agenda de la Pro A (liga de Francia) y otras ligas contra los WTT queda sin mirar.
- [x] Metas y logros; dirigir la Selección como técnico (propuestas explicadas, pendientes de aprobar).
- [x] Metas y logros (v0.33): hechos, 32 metas y 7 logros.
- [x] Ajustar la lista de metas y logros con el uso real (qué tan seguido se cumple cada una).
- [x] Cerrado sin cambios (12/12/2026): las metas y logros no cambian la ecuación del juego; se dejan como están y se reabre si al jugar algo no cierra.
- [x] Dirigir la Selección como técnico (v0.34): hecho para los torneos continentales y los selectivos, una categoría por vez.
- [x] Hecho en la v0.35.0 (12/12/2026): el técnico también dirige el Mundial Juvenil, los Juegos, el Mundial y los WTT de su categoría (alineación que ordena el cupo y listas de viaje; sus medallas cuentan para aprobación, prestigio y legado).
- [x] Pantalla para que el técnico arme las listas de viaje a los WTT, y que el decisor automático también las arme (hoy solo ordena la alineación).

  Hecho en la v0.36.0 (12/12/2026) el decisor automático (la pantalla va con las pantallas).
- [x] Revisar la oferta de técnico y lo esperado por categoría con partidas largas (cuánta gente llega a que la echen).

  Hecho en la v0.37.1 (12/12/2026): lo esperado recalibrado con el script corto. Queda confirmar en la próxima prueba larga que la aprobación ya no se clave en 95 y haya despidos en las rachas malas.
- [x] Time-out interactivo, coucheo y presencia del entrenador en el partido.

  Hecho en las v0.42.0 a v0.45.0 (13 y 14/12/2026): partido por pasos, time-out en vivo, coucheo entre sets y presencia con seguimiento de los partidos importantes. Prueba larga de 3 vidas: 38 min, errores 0.
- [x] Pantallas del entrenador: ficha de alumno, menú, plata y torneos. Hechas: partido desde el banco, pausa entre sets, A dónde vas, Inicio y Plantel (PC y celular).

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.
- [x] Ficha de alumno del entrenador (PC y celular). — Hecha en la v0.46.0 (pantalla real en ui/).

  Dibujada el 14/12/2026 (PropE\_Alumno y PropE\_AlumnoCelu); el usuario todavía no la vio. Del grupo de pantallas del entrenador faltan menú, plata y torneos.
- [x] Pantallas reales del entrenador en ui/.

  Resuelto el 20/12/2026 (limpieza del registro): la pantalla la hace GPT en `interfaz/` desde el 15/12; el motor y la API ya entregan los datos (v0.49 a v0.70, ver `api/MAPA.md`). Lo que falte de la interfaz está en `registro/cambios-interfaz.md`.

  Hechas en la v0.46.0 (14/12/2026): esqueleto, Inicio, Plantel y Ficha de alumno, sobre una partida de muestra. Faltan: ver las pantallas en el Poco X6 Pro del usuario (publicar con GitHub Pages), Torneos, Plata, Scouting, Cursos, Ofertas, Club, Carrera, Yo, Vida, Mundo, el partido desde el banco, y empezar la partida real (hoy es solo de muestra); las del jugador.
- [x] Auditoría del 15/12/2026 (lo que falta para poder jugarlo, sin contar el dibujo de las pantallas). Probado: una partida de 2 vidas seguidas (jugador, entrenador, retiro y renacer) con los decisores automáticos, 100 años de juego, errores 0, 368 ms por semana al final contra 408 al principio, guardado de 9,4 MB que se carga y conserva las vidas. El motor no tiene TODO ni huecos abiertos. Lo que falta está en los ítems de abajo. — Cerrado el 22/12/2026: los ítems que dependían de esta auditoría están hechos; lo que sigue está en Lo vigente.
- [x] Capa de sesión para jugar de verdad (no es dibujo): hoy `ui/motor/sesion.js` corre una partida de muestra de ayudante y solo entiende charla, psicólogo, video, kinesiología, aceptar pedido, plan y presencia. Faltan: crear una partida nueva (arranque, zona, edad, sexo, nombre, estilo, familia con `crearPartida`), jugar como jugador (plantilla, pedido al profe, curso, préstamo, inscripciones) y las decisiones del entrenador sin camino desde la sesión (scouting, reclutar, capacitación, reventa, organizar TMT, publicar, técnico, curso, préstamo, club, decisión en vivo del time-out). — Hecho en la v0.49.0 (15/12/2026): la capa es `api/` (nueva partida, jugador y entrenador, acciones). Las decisiones raras del entrenador (scouting, reclutar, capacitación, reventa, TMT propio, publicar, técnico, curso, préstamo, club) se pasan con el mensaje `decidir`; todavía no tienen pantalla de datos (ver abajo).
- [x] Frenos de la semana: el motor devuelve unos 15 tipos (lesión, carrera terminada, ofertas de club, de Europa y de entrenador, elegir ocupación, libro de pases, curso, falta de plata, ayuda de la familia, semana de ajuste, deuda, quiebra, evento de vida, meta cumplida, fin de temporada y de año). La sesión todavía no los muestra ni los contesta; hay que armarlos junto con las pantallas. — Hecho en la v0.49.0: `api/frenos.js`, todos con la misma forma y un LEEME.
- [x] Guardar y cargar desde el juego: `guardado/` está listo (ranuras, autoguardado que alterna dos, exportar e importar, recuperación), pero la sesión no lo llama. Incluye el autoguardado aprobado el 11/12/2026. — Hecho en la v0.49.0: mensajes `guardados`, `guardar`, `cargar`, `cargarUltima`, `borrarGuardado`, `exportar`, `importar` y autoguardado cada 13 semanas (`api/guardar.js`).
- [x] Paso de retiro del entrenador en la sesión: el motor ya permite vender, cerrar o traspasar el club a un alumno (`retirarseDeEntrenador`), pero ningún paso del juego lo ofrece. — Hecho en la v0.49.0: el freno `retiroDisponible` ofrece vender, cerrar o traspasar el club.
- [x] Partido interactivo del jugador (`jugarPartidoDe`) y decidir abandonar al lesionarse (`decidirAbandono`): cubiertos por revisiones cortas (usuario-nacional, usuario-wtt, usuario-seleccion, mirandela), pero ninguna prueba larga los usa porque los decisores automáticos siempre simulan. — Hecho en la v0.49.0: `api/enVivo.js` (plan, saque, recepción, tercera bola y abandono) con `pruebas/revisiones/api-en-vivo.js`. La prueba larga por la API los juega en modo `ninguno` (no se frena), así que la cobertura larga sigue siendo de las revisiones cortas.
- [x] Aprobación del técnico de la Selección (medido el 19/12/2026, v0.65.0; principal con curso 3 y prestigio 40, decisor automático, 3 años por categoría, semillas 5 y 9): ya no se clava en 95; la aprobación final y su rango por categoría fueron sub11 44 y 48 (rangos 40-60 y 30-48), sub13 67 y despedido (50-67 y 22-48), sub15 44 y 44 (41-55 y 44-65), sub19 30 y despedido (30-48 y 26-47) y mayores 42 y 83 (42-65 y 57-95). 2 de 10 partidas terminaron en despido en 3 años (sub13 y sub19, semilla 9) y una de Mayores llegó a 95 una vez. Con 3 años y 2 semillas por categoría es una muestra chica: si se quiere afinar `data/seleccionTecnica.js` (`esperado`, `pesoDeLaDiferencia`), medir más años y semillas en Actions.
- [x] Vida 1 contra vida 2 (19/12/2026, revisado con la corrida de 2 vidas de Actions, semilla 7, sin club, v0.65.0): la vida 1 (persona nueva) ganó 1 Súper Serie y 4 de Liga de equipos y la 2 (heredera) 9 Súper Series, 11 TMT, 13 Interescuelas, 6 Nacionales y 10 Abiertos (puntajes 592,3 y 760,1; errores 0, 31,5 min, guardado 9,6 MB). No es un problema de balance: `vidasSeguidas` arranca la vida 1 `deGrande` (24 años, sin carrera juvenil) y el heredero renace a los 10 años, o sea que compara un arranque de grande con uno de chico; que el de chico llegue más alto ya se esperaba. Si se quiere comparar de verdad, habría que renacer con el mismo arranque (queda a pedido).
- [x] Balance jugado por una persona (16/12/2026: la progresión de los primeros años se corrigió con la v0.51.0, curva de madurez más lenta; falta verlo jugando, y vigilar que los oros juveniles de Argentina, que bajaron, no queden de menos): Medido el 16/12/2026 con la curva nueva (5 partidas de chico, 2 años, decisor automático): el primer año el personaje sube unos +10 niveles (tope de su edad +3 o +4, y el resto es cerrar la distancia al tope, porque arranca en el 65 % de lo que su edad permite); el mejor 10 % del mundo sube +9 a +13 en ese año, así que queda a nivel de los mejores y no por encima. A los 12 años está en el 56-60 % del techo final (mediana del mundo 49-52 %) y supera al 79-89 % de su edad. No se toca nada; se revisa si jugándolo se siente rápido (opción: subir el arranque del 65 % al 75 % del tope, que da un personaje más fuerte desde el día uno). calibración del partido, economía y ranking se midieron con simulaciones, pero nadie los jugó. Se corrige con lo que aparezca al jugar. 15/12/2026: con 8 semillas "de chico", a la semana 48 el jugador queda entre 38 y 44 (percentil 85-100 de los chicos de su edad; el mundo se queda cerca de su mediana): revisar el ritmo de progreso del primer año con la pantalla `pruebas` (v0.50.11). — Cerrado el 22/12/2026: sigue abierto en Lo vigente.
- [x] Sonido (no hay nada) y arte: el estilo visual quedó abierto el 14/12/2026 (el usuario hará el arte con GPT). — Cerrado el 22/12/2026: sigue abierto en Lo vigente.


- [x] Vistas de datos que faltan en la API (hoy se manejan con `decidir` y los frenos): club propio (fundar, comprar, caja, socios, personal, mesas), mundo (rankings, clubes, mercado), legado y metas, scouting y reclutar, cursos, técnico de la Selección, negocios, historial y retiro. Se piden a medida que GPT arme cada pantalla. — Cerrado el 22/12/2026: hechas entre la v0.50.0 y la v0.50.7.
- [x] Vistas del club propio y del mundo (v0.50.0).
- [x] Conectar a la API fundar y comprar un club: acciones `fundarClub` y `comprarClub` (v0.50.1).
- [x] Vista `legado` (legado, metas, logros, historial de vidas y retiro) (v0.50.2).
- [x] Vista `scouting` (scouting y reclutar) (v0.50.3).
- [x] Vista `cursos` (v0.50.4).
- [x] Vista `tecnico` (v0.50.6).
- [x] Vista `negocios` (v0.50.7): ya no faltan vistas de datos; cada una con `decisiones` y `via`.
- [x] `interfaz/`: GPT arma las pantallas leyendo `api/LEEME.md`. (La interfaz cruda de prueba ya está: `interfazCruda/`, v0.49.1.) — Cerrado el 22/12/2026: desde el 21/12 la hacen GPT y Claude; sigue en Lo vigente.
- [x] Carrera larga completa con partidos en vivo en `importantes` o `todos` (la corrida de 2 vidas fue en `ninguno`): usar "Jugar solo" de `interfazCruda/` o el jugador de prueba con `partidosEnVivo`. La corrida local se cortó en la semana 2100 (los procesos de la sesión se frenan): ahora va en GitHub Actions (`carrera-larga.yml`); falta correrla en `importantes` y en `todos`. 15/12 21:16: la de la PC en `todos` se cortó en la semana 656 por 51 errores de ofertas de marcas (arreglado en v0.50.9); se relanzan en GitHub (`importantes` y `todos`). Revisar por separado qué cubrió cada una. — Cerrado el 22/12/2026: corridas del 16/12 en GitHub Actions (2 en `importantes` y 2 en `todos`, 2 vidas cada una): las cuatro terminaron con errores 0.
- [x] Partidos en vivo: hoy solo el jugador en singles de los eventos importantes y el banco del entrenador. Faltan los dobles y mixtos del usuario, la Serie de equipos punto a punto con otros compañeros y el modo 1 con plan táctico previo para los partidos que no son en vivo. El banco rehace la semana en cada pausa (unos 0,4 segundos). — Cerrado el 22/12/2026: sigue abierto en Lo vigente.
- [x] API: en partida nueva, `poner` falla al copiar `usuario.plantilla` indefinida. Reproducir con `nuevaPartida deAdolescente` y `poner lunes tarde club`. Interfaz inicializa el plan con `decidir` desde `ver plantilla` provisionalmente. — Cerrado el 22/12/2026: resuelto en la v0.58.3; vuelto a probar el 22/12 con los tres arranques y 3 semillas.
- [x] Interfaz GPT: integrar guardado, inscripciones, partidos, perfil y etapa entrenador. Completar diseño visual y comprobar en dispositivo real. — Cerrado el 22/12/2026: sigue en Lo vigente.

- [x] API TMT: inscribir sin categorías deja divisiones indefinidas y continuar falla con “ins.divisiones is not iterable”. Dar opciones y restricciones individuales en vista inscripciones, validar elección y contemplar debutantes. La interfaz pide una división con lista provisional. — Cerrado el 22/12/2026: ya no pasa: sin división, el motor usa la propia o la que asigna el juez al debutante, y la API rechaza las que no puede jugar. Probado el 22/12 (debut, sin división y con división).
- [x] Interfaz GPT: guardar decisiones pendientes de semana requiere soporte de sesión o diseño acordado; hoy se guarda solo partida. Revisar modo de partido y resultados completos, selección de dos ejercicios, entrenadores, perfil y carreras completas. — Cerrado el 22/12/2026: las decisiones de la semana se guardan desde la v0.60.1; lo demás es de la interfaz.

- [x] Interfaz de pruebas de evolución del jugador: consume la vista pruebas de la API y muestra techos, comparación, atributos y curva.
- [x] Corridas largas del 15-16/12/2026 (semilla 11, 2 vidas): `importantes` terminó bien (5408 semanas, errores 0) con una quiebra al final de la vida 1 como entrenador principal (~62 años), cuya causa no se pudo ver; desde la v0.51.1 la carrera larga imprime cómo termina cada vida y su plata. `todos` (GitHub, run 49682029361) seguía corriendo (corte a las 5 h 40 min): revisar su log cuando termine y volver a correr con la v0.51.1 para ver el final de las vidas. — Cerrado el 22/12/2026: las cuatro corridas del 16/12 con la v0.53 terminaron con errores 0, sin quiebras y con retiro voluntario a los 62 en la segunda vida.
- [x] Ajustar el Interescuelas a la convocatoria real (hecho en la v0.52.0 con inscripción de $ 10.000, sin premio en plata, categorías Sub-10, 12, 14 y 16 y 30 cupos; falta el viaje a CABA para los de otras zonas) (16/12/2026, ver `04-mundo-real.md`): hoy la inscripción es gratis (`PRECIOS.inscripcion.interescuelas: 0`) y la real es de $ 10.000; categorías Sub-10, Sub-12, Sub-14 y Sub-16 en vez de primaria y secundaria; 30 cupos por categoría en vez de 32; el premio en plata ($ 10.000) no es real (dan premios, no plata) y la sede en CABA puede sumar viaje a los chicos de otras zonas. Falta que lo apruebe el usuario.
- [x] Plata que se acumula (16/12/2026): con la v0.52.0 el que gasta (decisor automático) ya no junta millones en clase media y con lo justo, pero un jugador que solo entrena y juega junta $ 1,2 a $ 2,2 millones por año en las tres familias, y la familia con buena situación sigue juntando unos $ 3 millones por año desde los 14. Opciones habladas con el usuario: (a) etapa 2: cosas nuevas en qué gastar (material con calidad, preparador físico y nutricionista desde los 12, campamentos), con formato de guardado 13; (b) aporte que se ajusta a lo que gasta el chico más una mesada; (c) fondo de la familia que devuelve lo que sobra entre los 18 y los 24. Falta que el usuario elija. — Cerrado el 22/12/2026: el jugador quedó resuelto con el aporte adaptativo (v0.52.4) y los gastos nuevos (v0.53 a v0.55); la plata del entrenador sigue en Lo vigente.
- [x] Cosas del jugador que el motor guarda y la API no muestra (repaso del 16/12/2026): semanas de protección de la kinesiología (`estado.kine`), el parate (`estado.parate`), `carreraCampeones` del mundo y los torneos jugados. Elo, hobby favorito, experiencia, reacción del equipo y propensión a lesiones se dejan internos a propósito. Hecho en la v0.52.3: Ranking Nacional y rivales. — Cerrado el 22/12/2026: hecho en la v0.56.0 y la v0.57.0.
- [x] Plata (16/12/2026, v0.52.4): el aporte adaptativo cortó la acumulación del que no gasta. Falta revisar con la corrida larga (`importantes` en GitHub) que la transición de los 18 a los 24 años y las quiebras no empeoren, y decidir la etapa (a): material con calidad, preparador físico, nutricionista y campamentos (guardado 13). — Cerrado el 22/12/2026: las corridas largas del 16/12 no muestran quiebras ni deuda; la etapa (a) se hizo entre la v0.53 y la v0.55.
- [x] Colgado del modo `todos` (16/12/2026): la corrida de GitHub 49682029361 se trabó después de la semana 2900 (vida 2, 2082). Se relanzó con la v0.52.5 (que deja rastro del último mensaje y corta si un freno se repite 200 veces); el rastro mostró que era la recategorización repetida (arreglado en la v0.53.1); falta confirmarlo con una corrida larga nueva. — Cerrado el 22/12/2026: confirmado: las dos corridas en `todos` del 16/12 terminaron (1 h 16 y 1 h 37) con errores 0.
- [x] Economía (a): paso 2 (preparador físico y nutricionista desde los 12 años) y paso 3 (campamentos). Paso 1 (material con calidad) hecho en la v0.53.0; el decisor automático (`engine/carrera/decisorAutomatico.js`) todavía no elige material, solo el jugador de prueba de la API. — Cerrado el 22/12/2026: pasos 1, 2 y 3 hechos entre la v0.53.0 y la v0.55.0. Que el decisor automático no elija material es a propósito.
- [x] Economía (a), paso 3: campamentos (v0.55.0): hecho.
- [x] La interfaz (GPT) tiene que mostrar el preparador y el nutricionista (tipos de actividad `preparador` y `nutricionista` en `poner`); documentado en `api/LEEME.md`. — Cerrado el 22/12/2026: la interfaz lo muestra desde su versión 0.9.2.
- [x] Revisar las corridas largas de GitHub con v0.53.1 (`todos` e `importantes`, semilla 11). — Cerrado el 22/12/2026: revisadas el 22/12: errores 0.
- [x] La interfaz (GPT) tiene que mostrar el campamento (`campamento` en la pantalla `plantilla` y el mensaje `campamento`); documentado en `api/LEEME.md`. — Cerrado el 22/12/2026: la interfaz lo muestra desde su versión 0.9.2.
- [x] Los campamentos no tienen calendario de vacaciones: los chicos dejan la escuela esa semana sin consecuencia. Decidir si hace falta. — Cerrado el 22/12/2026: sigue abierto en Lo vigente.
- [x] API: semanas de protección (kine y nutri), Carrera de Campeones y títulos recientes (v0.56.0). El parate no aplica al usuario.
- [x] Lista completa de torneos jugados del usuario (v0.57.0): `carrera.torneos`, formato 13 y pantalla `torneosJugados`.
- [x] La lista de torneos no cubre las ligas de Europa ni los selectivos, y en una partida de 150 semanas con el decisor automático solo salieron TMT y Nacional: los otros tipos están probados con cuadros armados a mano. Revisarlos con una vida larga cuando terminen las corridas de GitHub. — Cerrado el 22/12/2026: los selectivos y las ligas de Europa están desde la v0.66.1, y la Liga y la Copa desde la v0.66.2.
- [x] La interfaz (GPT) tiene que mostrar la pantalla `torneosJugados`. — Cerrado el 22/12/2026: la interfaz ya la usa.
- [x] Cada vez que cambie la API, actualizar también `api/MAPA.md` (no solo el LEEME): lo lee GPT para coordinar la interfaz. — Cerrado el 22/12/2026: es una regla, no una tarea: está en la skill `subir-version`.
- [x] Consejos del profe (v0.58.0): semanales con ruido, carácter y seguimiento, y plan de partido en vivo.
- [x] La interfaz (GPT) tiene que mostrar la pantalla `consejos`, `inicioJugador.consejosDelProfe` y el `consejoDelProfe` del partido en vivo. — Cerrado el 22/12/2026: los consejos están en el Inicio desde la interfaz 0.9.3; el de partido, con la pantalla de partido (Lo vigente).
- [x] Los consejos no cubren la etapa entrenador (un asistente que le señale algo al entrenador) ni a quien vive en Europa (otro profe). — Cerrado el 22/12/2026: hecho en la v0.82.0 (Europa), la v0.83.0 (ayudante) y la v0.84.0 (principal).
- [x] El decisor automático no sigue los consejos a propósito (tiene sus reglas propias); si hace falta medir cuánto ayuda seguirlos hay un experimento aparte, no está en el repo. — Cerrado el 22/12/2026: es una decisión, no una tarea.
- [x] (Pedido de GPT, 16/12) El aviso `sinPlata` de preparador y nutricionista durante un campamento era falso: resuelto en la v0.58.2 (con campamento no se revisan las franjas de la rutina reemplazada). GPT puede sacar el pedido de `cambios-interfaz.md`.
- [x] (Pedidos de GPT, 15 y 16/12) Ejercicios guardados en `ver plantilla` y `poner` en una partida recién creada: resueltos en la v0.58.3. GPT puede sacarlos de `cambios-interfaz.md`.
- [x] (Pedido de GPT, 15/12) Conservar las decisiones de la semana aún no jugada al guardar: falta diseñarlo (ver cómo se guarda `decisiones` y qué pasa al cargar). — Cerrado el 22/12/2026: resuelto en la v0.60.1.
- [x] (17/12) Punto interactivo golpe a golpe: la auditoría está en `12-auditoria-motor-de-partido.md`; faltan las decisiones del usuario sobre dónde vive el motor detallado, el techo de la ventaja táctica, la ambición de las etapas B y C, el partido a medias en el guardado y una medición en el celular. Ver también el pedido de GPT del 17/12 (exponer golpes y final de cada punto): viable y chico, es la etapa A. — Cerrado el 22/12/2026: las etapas A a D están hechas; de la E faltan los pasos 2 y 4 (Lo vigente).
- [x] (Pedido de GPT, 17/12) Exponer los puntos con sus golpes: resuelto en la v0.59.0 (`puntosNuevos`, `puntoEnCurso`, `partidoTerminado`). GPT puede sacarlo de `cambios-interfaz.md`.
- [x] (17/12) Zona "medio" siempre mejor: resuelto en la v0.59.1 con `costoMedio`. Sigue pendiente analizar con el usuario las etapas B a E (ver `12-auditoria-motor-de-partido.md`); con el modelo actual bloquear siempre sigue siendo una ventaja grande.
- [x] (17/12) Niveles de detalle del partido (`detalle`: simple, intermedio, táctico) junto con `intervencion`: diseño aprobado, falta analizar las etapas B a E con el usuario. Riesgos a medir: que simple no rinda menos que táctico (apoyarse en el consejo del profe) y el techo táctico (etapa D). — Cerrado el 22/12/2026: es el paso 2 de la etapa E (Lo vigente).
- [x] (17/12) Etapa B (pelota con estado y catálogo ampliado): alcance, orden y catálogo de 32 golpes con nombres aprobados (ver Decisiones); falta empezar. Antes se analizan C, D y E con el usuario. — Cerrado el 22/12/2026: hecha entre la v0.62.0 y la v0.62.3.
- [x] (17/12) Etapa C (posicionamiento): alcance y orden aprobados (ver Decisiones); falta empezar, depende de la B. Quedan por analizar con el usuario la D y la E. — Cerrado el 22/12/2026: hecha entre la v0.63.0 y la v0.63.4.
- [x] (17/12) Etapa D (IA que se adapta): alcance y orden aprobados (ver Decisiones); falta empezar, usa la B y la C para el paso 3. Queda por analizar con el usuario la E. — Cerrado el 22/12/2026: hecha entre la v0.61.0 y la v0.65.1.
- [x] (17/12) Etapa E (niveles de intervención y partido a medias): alcance y orden aprobados (ver Decisiones); falta empezar. Las cinco etapas (A a E) están analizadas; falta decidir con el usuario el orden en que se construyen B, C, D y E. — Cerrado el 22/12/2026: pasos 1 y 3 hechos (v0.60.0 y v0.60.1); 2 y 4 en Lo vigente.
- [x] (17/12) E paso 1 (cuatro niveles de intervención): hecho en la v0.60.0.
- [x] (17/12) E paso 3, guardado del partido a medias (jugador y entrenador, formato 14): hecho en la v0.60.1.
- [x] (Pedido de GPT, 15/12) Conservar las decisiones de la semana al guardar: resuelto en la v0.60.1. GPT puede sacarlo de `cambios-interfaz.md`.
- [x] (17/12) `redes.js` marcaba 1 MAL: las semanas absolutas de `redes.js` y `eventos.js` contaban 53 por año; resuelto en la v0.60.2 (52 y migración 14→15).
- [x] (17/12) D paso 1 (la libreta): hecho en la v0.61.0.
- [x] (17/12) D paso 2 (ajuste con techo): hecho en la v0.61.1.
- [x] (17/12) Etapa B paso 1 (la pelota con estado, v0.62.0): hecho.
- [x] (17/12) Etapa B paso 2 (v0.62.1): hecho. 8 saques y 8 recepciones en el detallado, efectividad por reglas, sin cambio de formato.
- [x] (17/12) Etapa B paso 3 (v0.62.2): hecho. 5 terceras y 11 golpes de peloteo en el detallado, con afinidad con la pelota.
- [x] (17/12) Etapa B paso 4 hecho en la v0.62.3 (familias, condiciones de uso y tipo de error; etapa B cerrada). Antes de eso: etapa B paso 4 (v0.62.3: condiciones de uso por pelota y agrupación por función de los golpes, la `familia` que se le prometió a GPT); antes, explicar y esperar aprobación. Animaciones a preparar con GPT: `13-animaciones-del-punto.md`.
- [x] (17/12) Etapa D: que la IA aprenda a castigar la repetición del usuario en el peloteo (repetir siempre el bloqueo gana más del 60 % forzado, ya pasaba antes de la etapa B). — Cerrado el 22/12/2026: hecho en la v0.79.0.
- [x] (17/12) Etapa C paso 1 hecho en la v0.63.0 (estado de posición publicado).
- [x] (17/12) Etapa C paso 2 hecho en la v0.63.1 (la posición pesa y las zonas traen `descubierto`).
- [x] (18/12) Etapa C paso 3 hecho en la v0.63.2 (fatiga, desarme y pelota estirada).
- [x] (18/12) Etapa C paso 4 hecho en la v0.63.3 (globo y top de potencia, rango suave de distancia).
- [x] (18/12) Etapa C paso 5 hecho en la v0.63.4 (la IA lee la posición y va al hueco); etapa C cerrada.
- [x] (18/12) Etapa D paso 3 ya estaba hecho (pelota desde la v0.62.2 y posición desde la v0.63.4) y paso 4 hecho en la v0.64.0 (memoria entre partidos).
- [x] (19/12) Rendimiento por sesión (pedido de GPT): fases 1 y 2 hechas en la v0.67.0 (pantalla `entrenamientoDeLaSemana`). La fase 3 (antes del primer partido en vivo) está hecha en la v0.67.1 con el gancho `alEntrenar`, sin guardar nada más. Las acciones efectivas del entrenador (pieza 1) están hechas en la v0.68.0 (pantalla `accionesDeLaSemana`). La cronología por franja (pieza 2) está hecha en la v0.69.0 (pantalla `cronologiaDeLaSemana`). El resumen de entrenamiento por alumno (1b) está hecho en la v0.70.0 (pantalla `entrenamientoDeAlumnos`). Falta, solo si GPT lo pide y explicando antes: la cronología también antes del primer partido en vivo, y el detalle sesión por sesión de los alumnos. — Cerrado el 22/12/2026: todo entregado (v0.67.0 a v0.70.0); lo opcional está en Lo vigente.
- [x] (18/12) Historial persistente de partidos individuales (pedido de GPT): hecho en la v0.64.2 (ver Estado actual).  v0.66.0 (19/12) sumó los dobles y el mixto; v0.66.1 (19/12) sumó los selectivos y las series de las ligas de Europa; v0.66.2 (19/12) sumó las series de la Liga y la Copa: las 3 etapas del historial están hechas. Queda abierto solo el mixto de los WTT juveniles. Queda abierto, si se quiere: sumar los dobles y el mixto, la Liga y la Copa por equipos, las ligas de Europa y los selectivos (cada uno tiene su recorrido propio).
- [x] (19/12, v0.65.1) Presión por estilo hecha y medida (atacante −2,1 puntos de partidos ganados con la cabeza débil, defensor +1,2).
- [x] (18/12) v0.64.1 HECHA (ver Estado actual y Versiones; se aprobó la versión simple, con el factor por estilo preparado) (aprobada, diseño completo en Decisiones del 18/12; arrancar por `git pull --rebase` y leer los pedidos de GPT): etapa D paso 5 (`cabeza` pesa en los puntos importantes) y `dificultad` fácil/normal/difícil como ajuste de la sesión (`ajustes { dificultad }`, como `intervencion`; normal = todo como está, solo partidos del usuario, valores a medir).
- [x] (18/12) `vidasSeguidas` por el cambio de guardado al formato 16 (v0.64.0): las 3 corridas de GitHub Actions (una vida, semilla 7) terminaron bien y con errores 0. Ninguno (50350317453): 45 años de juego en 24,0 min, ~605 ms por semana, guardado de 9,3 MB, retiro voluntario a los 65 con puntaje 453,5. Fundar (50350323257): 23,2 min, ~595 ms por semana, 9,3 MB, retiro voluntario a los 65 con puntaje 338. Comprar (50350328191): 14,4 min, ~375 ms por semana, 9,3 MB, retiro voluntario a los 65 con puntaje 481. En las tres, "1 vidas terminadas con retiro y puntaje" y "el guardado final se carga y conserva las vidas" dieron ok: el formato 16 guarda y carga bien una vida entera.
- [x] (18/12) Ideas abiertas, cada una se explica y se aprueba antes: ampliar los consejos del profe al catálogo extendido, que la IA castigue el bloqueo repetido en el peloteo, y el primer punto del set decisivo como punto importante. — Cerrado el 22/12/2026: las tres hechas (v0.78.0, v0.79.0 y v0.80.0).
- [x] (18/12) Pedidos de GPT pendientes en `cambios-interfaz.md` (hay que mencionarlos en cada respuesta): cara de ejecución y mano hábil por golpe (decide Román) e historial persistente de partidos individuales (analizar alternativas antes de decidir). Los otros están resueltos. — Cerrado el 22/12/2026: los dos resueltos (v0.64.2 y v0.77.0).
- [x] (18/12) Después: etapa E pasos 2 y 4 (ver `registro/12-auditoria-motor-de-partido.md`), antes explicar y esperar aprobación. — Cerrado el 22/12/2026: en Lo vigente.
- [x] (17/12) Los consejos del profe (`engine/carrera/consejos.js`) y su ajuste de set solo conocen los 4 saques y 4 recepciones de siempre: ampliarlos cuando se cierre la etapa B. — Cerrado el 22/12/2026: hecho en la v0.80.0.
- [x] (29/12) Pedido de interfaz: el consejo entre sets no decía de qué saque hablaba. **Hecho (v0.168.1).** Para el chat de interfaz: cambia solo el texto que llega en `consejoDelSet` y `consejoDelProfe`.
- [x] (30/12) Pedidos de interfaz: comprobar que el juego arma antes de subir, y las posiciones en simple e intermedio. **Hecho (v0.169.0).** Para el chat de interfaz: ya se puede sacar `dondeLaJuega` de `partido-02/llegada.js`.
- [x] (30/12) Pedido de interfaz: el profe entre sets en dobles y mixto, mirando. **Hecho (v0.171.0).** Para el chat de interfaz: llega como `consejoDelSet`, igual que en singles.
- [x] (30/12) Pedidos de interfaz de la serie por equipos: el escudo de cada equipo y los partidos que siguen al suyo. **Hecho (v0.170.0).** Para el chat de interfaz: los equipos que no son de un club (selecciones, afiliadas, Europa) llegan con `clubId` en `null`; `partidoTerminado.serie.partidos` tiene la forma de `datos.partido.serie.partidos`.
- [x] (30/12) Pedido de interfaz: historial de torneos de los alumnos. **Hecho (v0.173.0).** Para el chat de interfaz: en `torneosDeAlumnos`, `historial` `[{ id, nombre, sigueSiendoAlumno, jugados, anios }]` y, pidiendo `{ alumnoId, anio? }`, `detalle` con los torneos de ese año. El pedido del profe en dobles, que figura pendiente, ya está desde la v0.171.0.
- [x] (30/12) Pedidos de interfaz: historial de un alumno vacío y sacar `pasantia`. **Hecho (v0.173.1).** Para el chat de interfaz: el historial ya llega; se puede publicar la laptop.
- [ ] (30/12) **Ideas en exploración: que la etapa de jugador no se vuelva repetitiva** (Román jugó dos años y medio: después de un tiempo es lo mismo en 5ta que en 1ra, con TMT o con WTT). Habladas, sin decidir ni implementar: que cada escalón se juegue distinto; un segundo camino fuera de la mesa, con **el negocio propio** marcado como opción (ejemplo: marca de ropa, por colecciones; antes de hacerlo, diseño en papel y prototipo chico). La gente con vida propia suma, pero sola no le alcanza. Se siguen explorando otras opciones.
- [ ] (30/12) **Ideas en exploración, segunda tanda** (todavía sin decidir; Román sumaría todas, con el cuidado de que el juego no deje de parecer de tenis de mesa). Segundos caminos marcados como opción, además del negocio propio: **dirigente** (comisión del club y federación, elecciones, presupuesto, reglas y calendario; riesgo alto, toca el balance), **banda de música**, **inventor de material** (gomas y maderas) y **profesión con casos** según lo que estudió. Reglas propuestas: un segundo camino por vida; el tenis de mesa manda el calendario; todo camino vuelve a la mesa; una sola estructura para todos; primero los escalones (empezando por el profesional). Sigue: cerrar la lista y después bocetos y pruebas.
- [ ] (30/12) **Lista de segundos caminos cerrada** (Román): a las anteriores se suman **viajero** (cada viaje a un torneo es parte del juego), **figura mediática**, **familia y casa** y **proyecto en el barrio**. Son nueve con el negocio propio. Sigue: diseño en papel de los escalones, empezando por el profesional; después bocetos y prototipo (chat de interfaz).
- [ ] (31/12) **Escalón profesional, primer diseño en papel** (nada implementado). Decisiones nuevas: armar la gira por bloques meses antes, liga o circuito cuando chocan, con quién viajar. Se puede perder: el puesto en el equipo, puntos que vencen (a la vista), el contrato, plata (sponsors y premios). Temporada en tres tramos con un objetivo cada uno. Riesgo alto; se propuso probar primero **la gira**. Román aceptó ("así está bien") que al ser profesional dejen de aparecer escuela, trabajo, TMT y torneos chicos, y armar la semana franja por franja.
- [ ] (31/12) **La gira del profesional, cerrada en papel** (Román: "me cierra así, que haya penalización por bajarse"; nada implementado). Tres por año, se ven unos 4 meses y se eligen de 3 a 6 torneos, con total, chance de entrar, puntos que vencen, choques con la liga y cansancio a la vista. Pasajes pagados al armarla (bajarse los pierde); misma región más barato y más cansador; se anota con el ranking de hoy y entra con el de esa semana; un objetivo por gira; lesionado: cancelar, seguir con riesgo o saltear uno. La federación paga lo mismo que hoy. Los premios de singles de los WTT están desde la v0.174.0; queda abierto medir si la plata alcanza (y los premios de dobles). **Para el chat de interfaz:** prototipo de una sola gira, cuando Román lo pida.
- [ ] (31/12) **Las cuatro ideas con base en el juego, propuesta en papel, sin aprobar ni implementar.** Viajero: a cada viaje, una decisión propia y las ciudades que va juntando. Figura mediática: la imagen se forma sola con lo que hace (Román, 31/12: "que se forme sola"), no se elige; cambia marcas, eventos e invitaciones pagas que ocupan franjas. Familia y casa: pareja e hijos con nombre y una relación que sube o baja según el tiempo que les da; el hijo crece y puede jugar. Román sumaría (31/12, cuidando el balance de la plata) que la casa pida arreglos y que tener un hijo o más pida lugar (remodelar o mudarse). Tener un hijo pasa a ser una decisión del jugador, no un aviso (Román, 31/12): conviviendo, de 24 a 42; lo propone él o su pareja (sí, todavía no, no quiero); el hijo llega unos meses después. Jugadora embarazada (Román: "dale"): unos meses sin torneos, vuelta de a poco sin riesgo de recaída y ranking protegido. Hasta tres hijos, propuesto. Proyecto en el barrio de jugador: un día fijo en el club o la plaza, que hace nombre cerca y queda de base para la escuelita. Orden propuesto: familia y casa primero.
- [ ] (31/12) **Sin implementar. Proyecto en el barrio cerrado en papel con Román ("así me parece bien"); la imagen mediática, cerrada después (Román: "ahí me cierra más").** Imagen mediática, cuatro tendencias que se olvidan: serio (resultados, ignorar provocaciones; material y contratos más largos), carismático (publicar y notas; seguidores y exhibiciones), polémico (responder y pelearse; virales y plata, marcas que se van), formador (clases y barrio; clínicas y respeto cerca); se muestra en redes. En contra: serio crece lento en seguidores, carismático ocupa franjas, polémico pierde marcas y suma estrés, formador tiene poco alcance fuera de su zona. Para el carismático cuentan solo las publicaciones propias por encima de lo que piden las marcas (las del community manager no): unas 2 de más por semana durante dos meses. Proyecto en el barrio de jugador: se decide qué hacer con los chicos (divertirse o entrenar en serio), cómo se sostiene (plata propia, rifa, mesas del club, una marca), cuándo crece (plaza, salón, torneo anual), eventos, y se pierde si falta seguido salvo que pague quién lo cubra; termina en nombre en el barrio, imagen de formador y una escuelita con esos chicos.
- [ ] (31/12) **Viajero, cerrado en papel** (Román: "me gustan la 1 y la 2"). No suma pasos a la semana ni casillas al armar la gira. Ciudades conocidas: donde ya estuvo rinde mejor y gasta menos, así volver o ir a un lugar nuevo pesa al elegir torneos (con mapa de ciudades y sus metas). Contactos: a veces un viaje deja un conocido que meses después, con un aviso, ofrece alojamiento, una concentración en su país o un club para su liga. Algún imprevisto suelto como aviso. Descartado: elegir qué hacer en cada destino o un estilo de viaje. Regla para las cuatro ideas: no sumar decisiones a cada semana.
- [ ] (31/12) **Negocio propio, en definición.** Rubros: ropa y material (Román: son lo más fácil y se pueden usar en el juego). El local u otros, según cómo se imaginen. La ropa es deportiva y los clubes pueden elegir usar su marca. Idea aparte de Román (31/12): en el club propio, cada 1 o 2 años hay que mandar a fabricar las camisetas de los chicos, un gasto más de la etapa de entrenador.
