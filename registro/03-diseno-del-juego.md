# Diseño del juego

Una sola vida que pasa por dos etapas, jugador y entrenador, con partidos realistas sin perder lo divertido de un juego.

## Concepto

- Simulador de vida: se avanza semana a semana y se juega año a año.
- La partida empieza con un jugador y puede terminar como entrenador.
- Tono: lo más real posible dentro de lo que funciona como juego.

## Arranque de la partida

| Arranque | Edad aprox. | Característica |
| --- | --- | --- |
| De chico | 10 años | Mucho potencial y tiempo para crecer |
| De adolescente | 15 años | Menos margen, crecimiento más rápido |
| De grande | 20 años o más | Techo más bajo, pase temprano a entrenador |
| De ayudante | 24 a 50 años | Empieza ya de entrenador. El pasado de jugador se elige y cada uno tiene un beneficio y una contra |

| Pasado | A favor | En contra |
| --- | --- | --- |
| De comedor | Mucha práctica enseñando; los chicos lo siguen desde el primer día | No lo conoce nadie: cuesta reclutar |
| De club | El principal ya lo conoce y arrancan llevándose bien | Afuera del club tardan en llamarlo (3 años) |
| De gran torneo | Más prestigio y nivel | Nunca dio clases: los chicos arrancan fríos; pocos ahorros |

## Etapa jugador

- **Semana a semana:** energía y tiempo limitados para repartir entre entrenar, estudiar o trabajar, descansar, salir y ver videos de táctica.
- **Atributos:** saque, recepción, top de derecha, top de revés, bloqueo, físico y cabeza (nervios en puntos clave).
- **Estilo:** atacante, defensor o all-round.
- **Vida alrededor:** plata para material y viajes, relación con el profe, rivales fijos que reaparecen, compañeros de club, lesiones por sobreentrenar.
- **Eventos:** becas, convocatorias a la selección, sponsors y otros que aparecen solos.

## Pase a entrenador

1. **Voluntario:** retirarse o aceptar la oferta de un club.
2. **Forzado:** una lesión grave impide seguir jugando.
3. **Gradual:** de joven da clases para ganar plata; con la edad baja el físico y crece el rol de entrenador.

Se arrastran a la etapa entrenador la reputación, los contactos y lo aprendido jugando. Ejemplo: un ex defensor entrena mejor a defensores; quien sufrió nervios en finales maneja mejor la cabeza de sus alumnos.

## Etapa entrenador

- Alumnos con atributos y personalidad propios.
- Planificaciones semanales por bloques: técnica, físico, táctica y partidos.
- Ingresos por clases; con el tiempo, escuelita propia o dirección de un club.
- Llevar alumnos a torneos y, más adelante, a selecciones provinciales o nacionales.
- En partidos importantes de los alumnos, se usa el modo 2 desde la silla: indicaciones en el time-out y entre sets.

## Partidos

- **Reglas reales:** sets a 11, mejor de 5 o de 7, saque cada 2 puntos, deuce.
- **Qué decide el punto:** atributos, cruce de estilos (atacante contra defensor, gomas con pupos), material, cansancio dentro del torneo y nervios en puntos clave.
- **Modo 1, partidos chicos:** simulación rápida con la táctica elegida antes del partido.
- **Modo 2, partidos importantes:** en cada punto se elige saque (tipo y zona) o recepción, más una decisión de tercera bola; dos toques y se resuelve. El rival tiene tendencias que se descubren en el partido o con scouting previo.

## Ambientación argentina

- Camino competitivo: torneo del club, circuito metropolitano por categorías, Juegos Evita y Nacionales, selección, Sudamericano o Latino, y el circuito internacional como techo difícil.
- Vida: escuela o facultad, changas o trabajo, viajes en tren y colectivo que cansan y cuestan plata, material importado caro.
- Plata en pesos con precios que suben de a poco, como mecánica suave que no frustre.
- Clima de club de barrio: mesas que se arreglan, buffet, rifas para viajar, el profe histórico como personaje.
- Nombres reales (ver pestaña Mundo real).

## Cierre de la vida

Resumen del legado: títulos propios, alumnos formados y ranking máximo alcanzado.

## Alcance de la primera versión

Vida completa de jugador a entrenador, los dos modos de partido, circuito con ranking y algunos eventos de vida, con la estructura de código completa desde el inicio.

Para versiones siguientes: más eventos, material detallado, selección y ranking online con Supabase.

## Riesgos marcados

| Tema | Riesgo | Nota |
| --- | --- | --- |
| Balance de partidos y progresión | Alto | Se ajusta jugando |
| Crecimiento del alcance | Alto | Se controla definiendo bien cada versión |
| Modo 2 pesado si se juega cada punto | Medio | Dos toques por punto y opción de simular |
| Ranking online | Medio | Para una versión posterior |

## Motor del juego (aprobado el 10/12/2026)

### Atributos (escala 0 a 100)

- **Técnicos:** saque, recepción, derecha, revés, juego corto, bloqueo y contraataque, defensa (cortar lejos de la mesa).
- **Físicos:** piernas (velocidad) y resistencia.
- **Mentales:** cabeza (manejo de nervios en puntos clave, se entrena), consistencia (variación de nivel entre días) y lectura táctica (descubre tendencias del rival; clave como entrenador y scout).
- **Ocultos:** techo de cada atributo, talento (velocidad de aprendizaje) y propensión a lesiones.
- **Estado del momento:** energía, ánimo y confianza, estrés, ritmo de competencia, cansancio acumulado y lesiones.

### Estrés

- Es un estado, distinto de la cabeza: quien tiene mucha cabeza lo aguanta mejor, pero igual lo acumula.
- Sube con torneos importantes, rachas de derrotas, presión de sponsors o selección, problemas de plata, exámenes o trabajo y sobrecarga de entrenamiento.
- Baja con descanso, salidas, charlas con el profe (mejor cuanto mejor la relación) y psicólogo deportivo (cuesta plata, efecto más fuerte y duradero, y con el tiempo mejora la cabeza).
- Efectos: peor entrenamiento, más errores en puntos clave, peores decisiones; sostenido alto, riesgo de lesión o de quemarse y querer dejar.
- Como entrenador: los alumnos tienen estrés; el entrenador da charlas o los deriva al psicólogo.

### Progresión

- Mejora = base × talento × cercanía al techo × edad × calidad del entrenamiento × estado del día.
- **Estado del día** (entrenamientos y partidos): sale de energía, ánimo, estrés, cansancio y algo de azar. Día malo (rinde cerca de la mitad), normal o inspirado (rinde bastante más); el inspirado es más probable con buen físico y ánimo alto. El juego informa el resultado.
- Edad: técnica se aprende mejor entre 12 y 18 años; físico al máximo entre 20 y 28 y después baja; lectura táctica y cabeza siguen creciendo.
- Sin entrenar los atributos bajan de a poco; entrenar de más sube el riesgo de lesión.
- Los partidos dan experiencia; los ajustados mejoran la cabeza.
- El material (madera, gomas, pupos) modifica velocidad, efecto y control.
- Control de riesgo: hay salidas de la espiral negativa (descanso, charlas, eventos positivos).

### Resolución de un punto

- Cadena de golpes: saque, recepción, tercera bola, cuarta y peloteo libre.
- Cada golpe recibe la calidad de la pelota anterior y termina en error, pelota débil, neutra, con ventaja o punto ganador.
- Influyen: atributo del golpe contra dificultad de la pelota, riesgo elegido, cruce de estilos, cansancio, estado del día y nervios (pesan más en puntos clave).
- La mayoría de los puntos se define en pocos golpes.

### Modos sobre el mismo motor

- **Modo 1:** la IA elige los golpes según el plan táctico (agresivo, seguro, atacar el revés, etc.); el partido se simula al instante con marcador y puntos destacados.
- **Modo 2:** el jugador elige saque (corto con efecto abajo, corto sin efecto, largo rápido, lateral) y zona, o recepción (tocar corto, flip, empujar largo, top), y la tercera bola (atacar fuerte, top seguro, colocar). El resto del peloteo es automático.
- **Entrenador:** en el time-out elige el plan del alumno; que lo cumpla depende de cómo lo entrenó y de la relación.

### Scouting

- **De rivales:** tendencias ocultas (por ejemplo, saca corto al revés el 60% de las veces) que se descubren en el partido, más rápido con lectura táctica o scouting previo.
- **De talentos (entrenador):** ver chicos en torneos, Juegos Evita o escuelas; el informe da el potencial como rango que se achica con más observación y experiencia.
- **Traer jugadores al club:** depende de la reputación propia y del club, la distancia, la oferta (beca, horarios) y la familia; otros clubes compiten por el mismo chico.
- **Al revés:** de jugador, clubes grandes o sponsors pueden venir a buscarlo.
- Más adelante: contratar un ayudante de scouting.

### Mundo vivo

- Unos 300 jugadores del circuito entrenan, crecen y se retiran cada semana, con ranking tipo ELO.
- Los rivales de la infancia reaparecen de grandes o como entrenadores de otros clubes.

### Balance y pruebas

- Meta de calibración: 10 puntos de nivel de diferencia dan cerca de 75% de victorias.
- El simulador de pruebas revisa cómo se reparten las carreras en mil vidas simuladas.

| Tema | Riesgo |
| --- | --- |
| Balance general | Alto |
| Espiral negativa de ánimo y estrés | Medio |
| Mundo vivo y velocidad en el celular | Medio |
| Costo de conseguir talentos | Medio |

## Día a día (aprobado el 10/12/2026)

### Tiempo

- La semana tiene 7 días con tres franjas cada uno: mañana, tarde y noche.
- Escuela, facultad o trabajo ocupan franjas fijas según la etapa de vida.
- Las franjas libres se reparten entre entrenar en el club (en sus turnos), físico, entrenar por cuenta propia, estudiar, trabajo extra, descanso, hobbies para despejar, psicólogo y ver videos de táctica.
- Plantilla semanal: se arma una vez y se repite sola; se cambia solo cuando se quiere. El botón "simular semana" avanza y los eventos o decisiones importantes lo frenan.

### Hobbies para despejar

- Pedido del usuario: actividades como ver videos, jugar juegos, juntarse con amigos o scrollear redes, que sirven para despejar la cabeza (bajan estrés y suben ánimo).
- Amigos: lo que más sube el ánimo y baja el estrés, cuesta algo de plata, suma relaciones y a veces choca con torneos. Videojuegos: bajan bastante el estrés; de noche y en exceso restan energía al día siguiente. Series y videos: despejan poco pero entran en cualquier franja; los de tenis de mesa suman algo de lectura táctica. Redes: despejan rápido y poco; en exceso pueden subir el estrés por comparación. Cada personaje tiene un hobby favorito que rinde más; repetir lo mismo rinde cada vez menos (aprobado el 10/12/2026).

### Sesión en el club

- Se arma con ejercicios creados para el juego, inspirados en ejercicios reales, cada uno ligado a atributos concretos. Catálogo inicial aprobado el 10/12/2026: multibola de derecha (derecha, piernas), multibola de revés (revés, piernas), triángulo de desplazamiento (piernas, derecha, revés), bloqueo contra ataque (bloqueo; el compañero, derecha), recepción variada (recepción, lectura táctica), saque y tercera bola (saque, derecha o revés), toque corto y flip (juego corto, recepción), corte desde lejos (defensa, resistencia), peloteo irregular (consistencia, piernas), canasto de saques (saque), partido desde 8-8 (cabeza, consistencia), físico de velocidad (piernas) y de fondo (resistencia). Cada ejercicio tiene su carga de cansancio; el sparring influye en los de compañero.
- Intensidad suave, normal o fuerte: más intensidad da más mejora, más cansancio y más riesgo de lesión.
- Entrenar con un sparring de mejor nivel rinde más.
- Cada sesión tiene su estado del día.

### Quién decide

- De chico, el profe arma la planificación; se le puede pedir un foco y responde según la relación.
- Con los años se gana control; de adulto se decide solo o con el entrenador.
- De entrenador es el mismo sistema al revés: se arman sesiones y planificaciones para los alumnos con los mismos ejercicios.

### Temporada

- Pretemporada con más físico, temporada de torneos y afinar antes de un torneo importante bajando la carga. Riesgo medio: que no obligue a jugar con planilla en mano.

### Resumen semanal

- Atributos que subieron, cómo fue cada sesión, cansancio y estrés.
- Riesgo principal: que se vuelva tedioso; se controla con la plantilla y la simulación de semanas.

## Análisis de video (aprobado el 10/12/2026, pedido del usuario)

- Actividad aparte, solo o con el profe, sobre partidos propios y de rivales.
- Da lectura táctica, información anticipada de tendencias del rival y detección de errores propios, que sugiere qué entrenar.
- Se desbloquea cerca de los 14 años y rinde más con la edad y la experiencia; con el profe rinde más que solo.
- Como entrenador: análisis de los partidos de los alumnos.

## Clubes, profes y geografía (aprobado el 10/12/2026, pedido del usuario)

### Profes

- Nivel, especialidad (técnica, físico, táctica o cabeza), estilo que forman (atacantes o defensores), carácter (exigente o contenedor) y cupo de alumnos.
- Envejecen, cambian de club o se retiran (mundo vivo).

### Clubes

- Cantidad y calidad de mesas, turnos, nivel del grupo (sparrings), cuota, reputación y si llevan jugadores a torneos.
- Pueden crecer o venirse abajo.

### Zona y viajes

- Al arrancar se elige o se sortea una ciudad del conurbano o CABA; se empieza en el club más cercano.
- Cada club tiene tiempo y costo de viaje según la zona: un club mejor pero lejos cuesta franjas, cansancio y plata.
- Cambio de club por decisión propia (nivel bajo o mala relación con el profe, puede costar relación con el club anterior) o porque otro club o profe ofrece beca o lugar.
- Con los años es posible mudarse.
- Distancias aproximadas por zonas, no por calles reales.

| Tema | Riesgo |
| --- | --- |
| Relevar clubes reales con ubicación | Medio |
| Mapa de distancias por zonas | Bajo |
