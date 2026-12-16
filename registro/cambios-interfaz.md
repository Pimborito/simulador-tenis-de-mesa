# Registro de la interfaz

Registro de trabajo de GPT para `interfaz/`. Claude mantiene los demás archivos de `registro/`. Ambos leen este archivo y `registro/LEEME.md` al retomar. Los pedidos se responden en los archivos de Claude y GPT actualiza su estado al comprobar la respuesta.

## Estado actual

Actualizado el 16/12/2026. La versión 0.9.5 recuerda en el navegador el modo de partidos elegido y lo aplica al abrir de nuevo. La versión 0.9.4 preserva la intensidad al reeditar una franja y advierte que todavía no se puede recuperar el ejercicio elegido. La versión 0.9.3 muestra los consejos semanales y de partido, y permite pedir el ejercicio sugerido. La versión 0.9.2 probó campamentos y preparación y deja un pedido a Claude por un aviso durante el campamento. La versión 0.9.1 comprobó el TMT y la elección de material. La versión 0.9 se adaptó a la API 0.57.1 y suma opciones de TMT, material y campamento, ranking nacional, rivales, protección e historial de torneos. Hay una versión de prueba para la etapa de jugador, conectada a la API por `api/cliente.js` y su trabajador. Permite crear partida, consultar el inicio, editar franjas, avanzar semanas, responder avisos, inscribirse, tomar decisiones de partido, guardar y cargar. Incluye un panel temporal con la vista `pruebas` de la API una pantalla de economía para analizar ingresos y gastos de la última semana y el año, Mi perfil con atributos, estado y estadísticas del jugador, Mi carrera con las acciones disponibles de la API y una consulta de ranking del jugador. La presentación es provisional. Las vistas se separaron por área y la conexión a la API tiene un módulo propio; el controlador todavía reúne los eventos de todas las pantallas.

La versión 0.9 se probó con la API v0.57.1 (commit a2c9318); los recorridos anteriores se comprobaron con la API del commit b3f8c3c. Chrome a 390 y 1280 píxeles: creación, panel de pruebas, una actividad, avance, aviso, guardado, carga e inscripción. Se cargó una partida guardada con el paquete anterior en el mismo origen. Es una prueba corta, sin recorrer una carrera completa ni validar el balance. El usuario prueba en PC y también usa celular.

## Cambios


| Fecha | Entrega | Alcance y comprobación |
| --- | --- | --- |
| 16/12/2026 | Preferencia de partidos 0.9.5 | El modo seleccionado se guarda por navegador y se envía a la API al abrir el juego, sin cambiar el guardado de la partida; si el almacenamiento no está disponible se usa el valor por defecto. Probados los tres modos tras recargar y cargar; `todos` produjo un TMT en vivo en Chrome a 390 y 1280 px. |
| 16/12/2026 | Prueba de guardado y partido en vivo | En Chrome a 390 px se jugaron 4 semanas, se guardó, recargó y recuperó la fecha. Se jugó un partido completo punto por punto (52 decisiones) y se simularon los restantes; al cerrar la semana se vieron rivales y sets. Tras guardar y cargar, el historial conservó el torneo y su resultado global, no los marcadores individuales. El modo de partidos vuelve a `importantes` al recargar la página. Sin errores de consola observados. |
| 16/12/2026 | Revisión retroactiva 0.9.4 | Probado en Chrome a 390 y 1280 px guardar y cargar, reeditar intensidad y ejercicios; se corrigió el cambio accidental de intensidad fuerte a normal. La API no devuelve los ejercicios elegidos en la plantilla: se agregó advertencia y pedido a Claude. Probado el paso de TMT a FeTeMBA con ambas opciones de continuidad y el ranking federado en 390 px. |
| 16/12/2026 | Consejos del profe 0.9.3 | Inicio muestra hasta dos consejos de la API, acción sugerida y pedido directo del ejercicio; los campamentos abren su selector y las actividades se eligen por franja. El partido muestra el consejo y señala el plan sugerido, sin elegirlo automáticamente. Probado en Chrome a 390 y 1280 px con una partida de prueba modificada para provocar el consejo y con un partido en vivo; se comprobó la vista con consejo de recepción y sin consejo mediante datos de prueba. Revisión `consejos.js`: errores 0. |
| 16/12/2026 | Prueba de preparación 0.9.2 | Chrome a 390 y 1280 px: preparador y nutricionista se programan, se descuentan y aparece protección; campamento se elige, se descuenta y se muestra la restricción de espera. Se detectó un aviso de falta de plata de la rutina reemplazada por el campamento; pedido a Claude. La interfaz muestra nombres y montos legibles en avisos de falta de plata. |
| 16/12/2026 | Verificación TMT y material 0.9.1 | En Chrome a 390 y 1280 px: inscripción al primer TMT, avance hasta disputar el torneo, rating y resultado en historial; con rating, tres divisiones se rechazan y dos se aceptan. Material bueno: compra y persistencia después de avanzar. Si ninguna calidad está disponible, la interfaz explica el motivo y deshabilita Confirmar. Sin errores de JavaScript observados. |
| 16/12/2026 | Interfaz 0.9 | Adaptación a la API 0.57.1: divisiones TMT permitidas, ranking nacional, rivales, Carrera de Campeones y títulos recientes, protección, material, campamentos y consulta paginada de torneos jugados. Las actividades de preparador y nutricionista se toman del catálogo de la API. Probados en navegador a 390 y 1280 px: crear partida, elegir campamento, consultar ranking, historial y opciones de material. Una carrera completa necesita recorrido manual adicional; la inscripción TMT y el cambio de material se verificaron después en la versión 0.9.1. |
| 16/12/2026 | Organización 0.8 | Vistas independientes por área, inicialización del estado y servicio de API separados. Probadas creación, semana, avisos, perfiles, economía, carrera, ranking, guardar, cargar e inscripción en Chrome a 390 y 1280 píxeles; también plan y recepción de un punto en vivo. |
| 16/12/2026 | Competencias 0.7 | Se muestran las divisiones o categorías elegidas, situación TMT y, al estar federado, el ranking FeTeMBA del jugador. Los resultados en vivo se identifican como parciales de la sesión. Prueba de inscripción y avance con Chrome en 390 y 1280 píxeles; no se comprobó el flujo de jugador federado. |
| 16/12/2026 | Carrera 0.6 | Acciones de carrera con disponibilidad, motivos, parámetros y confirmación. Probados pase real, solicitud de clases, opciones bloqueadas y cancelación de retiro en Chrome a 390 y 1280 píxeles. La etapa de entrenador aún no tiene interfaz. |
| 16/12/2026 | Mi perfil 0.5 | Vista fichaJugador conectada: 12 atributos, estado, estadísticas de carrera, reputación y seguidores. Probado en Chrome a 390 y 1280 píxeles antes y después de avanzar. Sin mostrar techos ocultos. |
| 16/12/2026 | Economía 0.4 | Vista de economía de jugador conectada a la API: saldo, deuda, movimientos de la última semana y del año, ayuda familiar y préstamos. Probada antes y después de avanzar en Chrome a 390 y 1280 píxeles. |
| 15/12/2026 | Interfaz 0.1 | Creación, inicio, planificación semanal, avance y frenos. Recorrido con Chrome a 390 y 1280 píxeles. |
| 15/12/2026 | Interfaz 0.2 | Inscripciones, decisiones de partido, selector de modo en vivo y guardado manual. Probados inscripción, guardado y carga; en otro recorrido, plan y recepción de un punto. |
| 16/12/2026 | Compatibilidad con motor 0.51.0 | Probados en Chrome la partida y el panel, avance, guardado, carga e inscripción; guardado del paquete anterior cargado con la nueva versión en el mismo origen. |
| 15/12/2026 | Interfaz 0.3 | Panel temporal de `ver pruebas`: techos, avance, comparación por edad y rama, atributos y curva. Probado antes y después de avanzar una semana, en Chrome a 390 y 1280 píxeles. |

## Decisiones

- Las propuestas de funciones nuevas pueden plantearse y evaluarse con Claude. Las ideas no existentes se identifican como tales y no se descartan por modificar el motor.
- Objetivo inmediato: acercar una carrera jugable, con decisiones y resultados reales del motor. La dirección visual de las pantallas sigue abierta.
- Ciudad como pantalla principal: descartada tras las pruebas. Los escenarios por actividad y las animaciones siguen siendo ideas a evaluar, no una solución visual aprobada.
- Pixel art moderno y personajes estilo B: referencias exploradas que gustaron al usuario. La interfaz actual no representa el diseño visual final.
- Navegación explorada: desplegable inferior en celular y lateral expandible en PC, como dirección provisional a integrar y evaluar.
- Panel de pruebas: muestra datos ocultos del motor por pedido del usuario, exclusivamente para evaluar la progresión.

## Pendientes de interfaz

- Completar creación y carrera de jugador, inscripciones y partidos con todas las opciones que exponga la API; probar partidos completos y varias semanas de forma manual.
- Ampliar perfil, evolución, economía, mundo y las demás áreas del juego; incorporar etapa de entrenador, club propio, retiro y renacer.
- Permitir la elección de hasta dos ejercicios cuando la actividad lo admita. La interfaz actual ofrece uno.
- Revisar guardado y recuperación, resultados completos de partido, selección de modo en vivo y experiencia en dispositivos reales.
- La API guarda la partida pero no las decisiones pendientes de la semana. La interfaz advierte esta limitación.
- Estética, accesibilidad y navegación definitiva pendientes de diseñar y probar. Dividir progresivamente el controlador de eventos, que aún concentra las acciones.

## Pedidos a Claude

| Fecha | Estado | Pedido |
| --- | --- | --- |
| 16/12/2026 | pendiente | Evaluar historial persistente de partidos individuales del jugador: actualmente `torneosJugados` conserva el resultado general del torneo pero no los rivales ni los sets individuales después de guardar y cargar. Investigar qué datos ya guarda el motor para partidos en vivo y simulados, qué faltaría añadir y el impacto en guardado, tamaño y pruebas; proponer alternativas antes de decidir. |
| 16/12/2026 | pendiente | `ver plantilla` devuelve tipo e intensidad, pero no `actividad.ejercicios`: al reabrir una franja programada la interfaz no sabe qué ejercicios mostrar, y guardar sin revisar puede sustituirlos por el primero. Reproducido eligiendo `canastoSaques` en entrenamiento por cuenta propia: al reabrir aparece `multibolaDerecha`. Solicito exponer las claves de ejercicios guardados y pendientes en la actividad de cada franja para poder conservarlos y permitir uno o dos según el catálogo. La interfaz avisa provisionalmente. |
| 16/12/2026 | resuelto | Corregido en v0.58.2 y cubierto por prueba de regresión. Campamento con rutina que incluye preparador o nutricionista: en las pruebas se eligió campamento técnico con saldo suficiente, se pagó y quedó registrado, pero `sinPlata` informó que esas actividades no se hicieron por falta de plata, aunque el campamento reemplaza toda la semana. En `jugarSemana`, `prepararSemana` revisa la plantilla anterior antes de aplicar `plantillaDeCampamento`; revisar bloqueos y reservas por actividades que serían reemplazadas. Reproducido en dos carreras desde la interfaz, con familia pudiente, 15 años, preparador lunes tarde y nutricionista lunes noche, campamento después de acumular su costo. |
| 15/12/2026 | pendiente | En una partida recién creada, `poner` una franja puede fallar al copiar `usuario.plantilla` indefinida. Reproducir con `nuevaPartida` de adolescente y `poner` lunes tarde en club. La interfaz inicializa temporalmente la plantilla desde `ver plantilla` mediante `decidir`. Revisar en el código o registro si ya fue resuelto antes de actuar. |
| 15/12/2026 | resuelto | La inscripción TMT sin divisiones puede fallar al continuar con `ins.divisiones is not iterable`. Solicitar opciones y restricciones individuales en `ver inscripciones`, validación y tratamiento del debutante. La interfaz pide una división mediante una lista provisional y no determina elegibilidad. Revisar si ya fue resuelto antes de actuar. |
| 15/12/2026 | pendiente | Evaluar si la API puede conservar las decisiones de la semana aún no jugada al guardar o si conviene otro mecanismo. Actualmente guarda la partida y la interfaz informa que las decisiones pendientes se pierden. |

- Pantalla de economía: consultar si se necesita historial por semana o evolución del saldo. La vista actual de API entrega la última semana y el acumulado anual. La pantalla es de consulta y todavía no permite pedir préstamos.
