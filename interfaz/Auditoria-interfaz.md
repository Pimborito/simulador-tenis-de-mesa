# Una Vida de Mesa · Auditoría de interfaz
19 de diciembre de 2026 · Motor 0.65.1 · Guardado 18 · Rama de prueba interfaz/inicio-y-semana-01

## Qué se puede jugar

Se puede crear un jugador, organizar una rutina, cambiar de club, anotarse a torneos, simular o intervenir en encuentros y guardar. El primer corte grave de continuidad está al pasar a entrenador. El controlador muestra una pantalla de espera y ya no permite organizar la siguiente semana. Conviene guardar antes de retirarse.

El criterio de cobertura es una consulta directa desde la interfaz a una vista registrada en api/pantallas.js. De 23 vistas, 8 reciben consultas, incluida una herramienta de diagnóstico. Este conteo no mide el porcentaje de juego terminado. El menú, la creación de partida, las acciones, los avisos, el guardado y el partido en vivo usan otros mensajes. Las animaciones quedan en pausa.

## Las 23 vistas

| Vista pública | Estado del lado de la interfaz | Trabajo siguiente |
|---|---|---|
| inicioJugador | Conectada. Cabecera, calendario, estado y consejos. | Mostrar qué cambió al avanzar, lesiones y vuelta al juego. |
| plantilla | Conectada. Agenda diaria, ejercicios, intensidad y campamento. | Mostrar una semana de un vistazo, aclarar qué se repite y qué cambia solo esta semana. |
| inscripciones | Conectada. Alta, baja y categorías en Torneos. | Hacer visible el costo cuando lo informe el juego y explicar inscripciones rechazadas. |
| fichaJugador | Consulta provisional de atributos. | Separar estado actual y trayectoria. |
| ranking | Consulta provisional. | Enlazar la situación competitiva con las inscripciones. |
| torneosJugados | Conectada. En esta prueba se despliegan rivales, rondas y sets. | Filtros por año, torneo y rival. Explicar ausencias de detalle de partidas antiguas. |
| economia | Consulta provisional de saldo y movimientos. | Integrarla con los gastos de la agenda. |
| pruebas | Diagnóstico disponible desde Más. | Separarlo de la experiencia final para no revelar el potencial oculto. |
| consejos | Parte de los consejos llega por inicioJugador. Sin consulta propia. | Mostrar quién aconseja, relación y seguimiento. |
| historialEconomia | Sin consulta. | Evolución semanal, neto, saldo real y cierres de año. |
| redes | Sin consulta. | Exponer la situación y las decisiones de redes disponibles. |
| mundo | Sin consulta. | Explorar clubes y clasificaciones sin perder el contexto de carrera. |
| cursos | Sin consulta. | Acceso desde jugador y entrenador según disponibilidad. |
| legado | Sin consulta. | Metas, logros y vidas anteriores, incluso después del retiro. |
| inicio | Sin consulta. | Entrada del entrenador con marco, noticias y próxima decisión. |
| plantel | Sin consulta. | Selección de alumnos y planificación. |
| ficha | Sin consulta. | Abrir un alumno por identificador y volver al plantel. |
| torneos | Sin consulta. | Calendario y participación de alumnos. |
| presencia | Sin consulta. | Elegir a qué encuentros asistir. |
| scouting | Sin consulta. | Ver candidatos y conectar las acciones de reclutamiento. |
| club | Sin consulta. | Distinguir trabajar en un club de tener uno propio. Contemplar compra y fundación. |
| negocios | Sin consulta. | Mostrar oportunidades y resultados del entrenador. |
| tecnico | Sin consulta. | Presentar las opciones que habilite el motor para la Selección. |

## Recorridos y prioridades propuestas

1. **Cerrar la semana del jugador.** Falta un resumen que explique resultados, cambios de saldo, desgaste y progreso. Diferenciar un dato ausente de un valor cero. No atribuir una causa si el motor no la informa. Probar semana sin eventos, torneo, lesión y falta de plata.
2. **Partido sin animaciones.** Hoy se usa el diálogo general de avisos, con rival, marcador, saque, opciones y consejo. Usar puntoEnCurso y puntosNuevos para reconstruir la secuencia y explicar el último punto. Mostrar posición de ambos, fatiga y huecos antes de separar golpe y destino. Si enRango es falso, explicar motivo y conservar la opción. Probar doble toque, rechazo y reanudación. Agregar la frecuencia de intervención y la dificultad a los ajustes.
3. **Continuidad y guardado.** Manual1 es la única ranura expuesta. Implementar selección de ranura, recuperación de autoguardados, exportación e importación y confirmación antes de sobreescribir. Probar cambios de dispositivo con una copia. No depender del almacenamiento local como única copia.
4. **Evitar el corte de carrera.** Probar retiro del jugador, primera semana de entrenador, continuidad con y sin club propio, retiro definitivo y nueva vida. Construir una navegación por etapa con el estado y las acciones públicas. No basta cambiar el título de la pantalla.
5. **Completar las áreas laterales** de la tabla. Verificar una carrera larga con decisiones manuales, guardado y recarga en ambas etapas antes de considerar el juego listo.

## Qué cambió en esta entrega

La rama contiene la portada, la agenda y la navegación propuestas, con una ilustración de ambiente común a los clubes. El nombre del club y la ocupación salen de la partida. Perfil, economía, ranking, decisiones y avisos conservan diálogos provisionales. El editor recupera los ejercicios al reabrir una franja y ofrece tantos selectores como admita la actividad. Se corrigió el texto del guardado y se incorporó el detalle de partidos al historial. No se cambió el motor.

## Evidencia y límites

- Se comparó la copia local con main en 723bb93. Se recuperaron por GitHub las diferencias del motor y el contrato y se comprobaron los identificadores de contenido de los archivos usados. Se inspeccionaron api/LEEME.md, api/pantallas.js, las vistas y el controlador.
- Chromium a 390 y 1280 px, con partidas temporales y el HTML autónomo. Alta de adolescente y adulto, nombres largos, agenda, dos ejercicios en una misma franja, reapertura, guardado, recarga y carga. Se comprobaron los dos ejercicios después de recuperar la partida.
- En ambos tamaños se probó el cambio de club, la actualización del encabezado, la inscripción sin saldo, los avisos y el paso a la semana 2. En celular simulado, otra partida llegó a la semana 3 y mostró cinco encuentros de un TMT simulado de la semana 2, con rondas y marcadores.
- Falta una prueba en dispositivos físicos y una carrera completa desde la interfaz. No se jugó un encuentro manual completo en esta entrega. No había boceto aprobado para estas pantallas. El diseño se presenta para evaluación.
