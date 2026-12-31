# Laboratorio de animaciones

Pruebas para ver qué calidad de animación se puede conseguir en un partido de tenis de mesa. **No es parte del juego:** no lo usa ninguna pantalla, no cambia la versión y no se publica con él.

- **Verlo:** <https://claude.ai/artifact/HCzfYHYNYy1imr7W9HyVjw> (privado, de Román). En la PC: `python3 -m http.server` dentro de `sitio/` y abrir `http://localhost:8000`. Necesita internet, porque baja three.js.
- **Prueba 1 (25/12/2026), terminada:** un topspin de derecha repetido. Román aprobó la **animación**. Los tres estilos de dibujo (realista, anime y pixel art) **no** van para el juego.
- **Prueba 2 (25/12/2026):** el mismo topspin en la miniatura 3D del juego. Román: "Está muy bien". Falta medir la fluidez en su PC y en su celular. Está en `miniatura/` y se explica más abajo.
- **Segundo golpe (25/12/2026):** un topspin de revés, en la misma página de la prueba 2 (botón "Revés"). Sale de videos públicos y con un proceso nuevo, pensado para sumar golpes: `golpes/`. Román: "me pareció correcto" (26/12/2026).

- **Saque péndulo corto (26/12/2026):** en la misma página, botón "Saque". Lo pidió Román para saber si con este método sale mejor que las pruebas a mano (47 a 61, con GPT). Román: "está mucho mejor logrado", y el pase de la posición de saque a la de juego "quedó bien". Vio que la paleta atravesaba la mesa en la posición de juego y que el codo quedaba muy atrás porque no se alejaba lo suficiente: corregido el mismo día, igual que la mano en la posición de juego. **Aprobado por Román el 26/12/2026** (la versión del commit `4cc958f`).
- **Saque y drive (26/12/2026):** en la misma página, botón "Saque y drive". El saque aprobado y el drive aprobado, uno atrás del otro. **Aprobado por Román el 26/12/2026** tal como salió (la versión del commit `54f373f`). El rival sigue siendo un relleno.
- **Toque corto de derecha (26/12/2026):** en la misma página, botón "Toque corto". Es la primera recepción: el rival hace el saque corto aprobado y el nuestro la deja corta. Román: "está bien el movimiento", y vio que al volver a la posición de juego el brazo quedaba muy atrás: corregido el mismo día. **Aprobado por Román el 26/12/2026** (la versión del commit `ba6e1e8`).
- **Saque, corta y larga (26/12/2026):** en la misma página, botón "Punto corto". Un comienzo de punto con todo capturado: saque corto, el rival la deja corta y el que sacó la toca larga. Román: después de sacar "se desliza en vez de moverse", y lo demás "está bastante bien". Rehechos los pasos el mismo día. **Aprobado por Román el 26/12/2026** (la versión del commit `ca6d949`).
- **El mismo golpe en cinco lugares (26/12/2026):** en la misma página, botones "Drive en 5 lugares" y "Toque en 5 lugares". Es una prueba, no golpes nuevos: Román preguntó si los movimientos quedan atados a una pelota y habría que rehacerlos para simular un partido. **Falta que la mire.**

## Carpetas

| Carpeta | Qué tiene |
|---|---|
| `sitio/` | La página: personaje 3D, movimiento, ropa simulada, pelota con física, cámaras y estilos |
| `proceso/` | Los programas que van de los videos a la página, un paso por archivo |
| `datos/` | Lo medido en los videos (posiciones del cuerpo, cámara y agarre). Es la entrada del proceso |
| `revisar/` | Programas para comprobar el resultado |
| `golpes/` | El proceso para golpes nuevos, con varias cámaras, y una carpeta por golpe con lo medido en sus videos |
| `miniatura/` | La prueba 2, con su propio `proceso/`, `sitio/` y `revisar.py` |
| `trabajo/` | Lo que genera el proceso y lo que se baja aparte. No se sube |

**No están en el repo**, a propósito: los videos de referencia (son de otros y el repo es público), las fotos sacadas de ellos, los modelos de captura y los recursos de MakeHuman.

## Cómo se rehace

Todo se corre desde `laboratorio/`. Lo que es propio de esta toma (cuadros, lente, ritmo del brazo) está solo en `proceso/toma.py`.

| Paso | Archivo de `proceso/` | Qué hace | Necesita |
|---|---|---|---|
| Captura | `captura_1_detectar.py`, `captura_2_cuerpo.py`, `captura_3_camara.py` | Del video a `datos/` | El video, MediaPipe, NLF |
| | `captura_4_piso.py`, `captura_5_pulir.py` | Lleva el cuerpo a un piso real y le quita el temblor | |
| | `captura_6_brazo.py` | Pone el brazo del golpe, la mano y la paleta | PyTorch |
| Personaje | `personaje_1_crear.py`, `personaje_2_preparar.py`, `personaje_3_exportar.py` | Crea el jugador y lo deja listo para la página | Blender, MPFB, recursos |
| Armado | `armado_1_lazo.py`, `armado_2_vestir.py`, `armado_3_postura.py` | Hace el lazo, lo pasa al personaje y suma dedos, mirada, músculos y peloteo | El personaje, PyTorch, Node |
| Ropa | `ropa_1_simular.py`, `ropa_2_repasar.py`, `ropa_3_empacar.py` | Simula la remera y el short (10 a 15 minutos) | El armado, Blender |

Con lo que hay en `datos/`, se puede empezar desde `captura_4_piso.py` sin ningún video. `captura_6_brazo.py` usa además `paleta_medida.py`, la paleta medida a mano, y `datos/agarre-y-camara-lenta.npz`, que salió de un ajuste anterior y no se rehace con estos programas.

Parámetros usados en la captura: video de frente, cuadros 95 a 400, 5 pasadas y lente 4000; video en cámara lenta, cuadros 500 a 1350, 3 pasadas, lente 762 y un cuadro de cada 2.

Comprobado el 25/12/2026 al ordenar los programas: la cámara, el piso, el brazo, el lazo, el armado y el personaje dan lo mismo que la versión aprobada. No se volvieron a correr `captura_1_detectar.py` ni `captura_2_cuerpo.py`. La ropa cambia un poco cada vez que se simula, sobre todo los pliegues del short: **la aprobada es la que está en `sitio/datos/`**, así que hay que guardar una copia antes de rehacerla.

Lo que se baja aparte y va en `trabajo/`:

- `pose_landmarker_heavy.task`: el detector de MediaPipe.
- `nlf.pt`: el modelo NLF, `nlf_l_multi` en TorchScript (github.com/isarandi/nlf). Necesita PyTorch 2.6: las versiones nuevas ya no lo abren.
- `recursos/`: en `as/`, los recursos base de MakeHuman; en `packs/`, los paquetes `shirts01_cc0` y `pants03_ccby`.
- Blender como módulo de Python (`bpy` 5.3.1) con la extensión MPFB 2.0.18.

Para comprobar:

- `revisar/pagina.py`: abre la página, prueba los controles y saca una foto de cada cámara y cada estilo.
- `revisar/ritmo.py`: compara cuándo arranca y termina cada parte del cuerpo en el video y en el personaje.
- `revisar/muneco.py`: video del muñeco al lado del video real.

## Golpes nuevos, con varias cámaras

La prueba 1 usó dos videos y muchas medidas a mano. Este proceso junta todas las repeticiones de todas las cámaras: cada una corrige lo que la otra ve mal. Un golpe nuevo es una carpeta en `golpes/` con su `toma.py` (tramos de video, colores de la goma, marcas a mano) y sus `datos/`.

| Paso | Archivo de `golpes/proceso/` | Qué hace |
|---|---|---|
| 1 | `paso_1_cuadros.py` | Corta los tramos y saca los cuadros repetidos de los videos lentos |
| | `proceso/captura_1_detectar.py` y `captura_2_cuerpo.py` | El cuerpo en cada cuadro (unos 45 minutos sin placa de video) |
| 2 | `paso_2_medir.py` | Movimiento de la cámara y goma de la paleta. Es el último paso que necesita los videos |
| 3 | `paso_3_fusion.py` | Un solo ciclo del golpe con todas las repeticiones. Las cámaras no se miden: su lugar sale de que todas ven el mismo cuerpo |
| 4 | `paso_4_paleta.py` | La paleta en cada momento, con un mismo agarre para todas las cámaras |
| 5 | `paso_5_lazo.py` | Vertical, apoyo de los pies y lazo: `trabajo/lazo-<golpe>.npz` |

Las instrucciones completas, con qué cambia en cada golpe y cuándo frenar, están en el skill `.claude/skills/golpe-desde-video`.

Para comprobar, en `golpes/revisar/`:

- `paleta_en_video.py`: dibuja la paleta calculada sobre los cuadros reales (necesita los videos).
- `distancias.py`: avisa si la paleta, los brazos, las manos o la pelota atraviesan algo en la miniatura, la mesa incluida, y si el codo queda muy atrás en la posición de juego. También informa cuánto se arrastra cada pie.
- `velocidad.py`: dibuja la velocidad de cada parte y avisa si la hoja frena y vuelve a acelerar. En un saque cuenta solo el golpe, porque al armar la hoja también se mueve rápido.

Los dos últimos se probaron el 25/12/2026: dan bien con los dos golpes hechos y detectan dos versiones malas de ese día (la hoja atravesando el brazo libre y la paleta con frenos).

Los pasos se corren todos igual: `python3 paso_3_fusion.py reves`. Con lo que hay en `datos/` se empieza desde el paso 3, sin ningún video. En `trabajo/<golpe>/` van los videos y, por cada vista, `<vista>-detector.npz` y `<vista>-cuerpo.npz`.

**Topspin de revés:** cuatro tramos (diagonal con cuerpo entero, frente, costado y uno en cámara lenta), 37 repeticiones en total.

- Las cámaras coinciden entre sí en 1 a 3 cm en lo que cada una ve de frente.
- La goma se detectó sola en 179 cuadros. A mano se marcaron 35 posiciones, solo del final del armado al toque, donde queda de canto. La paleta calculada cae a 1 o 2 cm de la real en la mayoría de los cuadros. Lo más flojo es el latigazo, donde la imagen sale movida.
- Justo después del toque, visto de frente, la paleta calculada viene alrededor de medio cuadro atrasada.
- La hoja llega al toque a unos 9 m/s. Es una estimación: los videos tienen 24 y 25 cuadros por segundo y el toque dura mucho menos que un cuadro.

## Un gesto que se hace una sola vez: el saque

No hay repeticiones para promediar, así que tiene sus propios pasos. A cambio, en los videos se ve la mesa: con ella y con la caída de la pelota sale dónde está cada cámara, y todo queda medido en ejes de mesa, con el piso y la vertical reales.

| Paso | Archivo de `golpes/proceso/` | Qué hace |
|---|---|---|
| 1 y 2 | `paso_1_cuadros.py`, la captura del cuerpo y `paso_2_medir.py` | Igual que en los otros golpes |
| 2 | `unico_2_pelota.py` | Sigue la pelota. Es el último paso que necesita los videos |
| 3 | `unico_3_unir.py` | Ubica las dos cámaras y junta las dos vistas en un cuerpo |
| 4 | `unico_4_paleta.py` | La hoja en cada cuadro, sin suponer un agarre fijo |
| 5 | `unico_5_gesto.py` | Pies apoyados, huesos de largo fijo y suavizado: `trabajo/lazo-saque.npz` |

Con lo que hay en `golpes/saque/datos/` se empieza desde el paso 3: `python3 unico_3_unir.py saque`.

**Saque péndulo corto:** dos videos públicos en cámara lenta del mismo jugador, desde dos ángulos. El corto es el que se copia; el otro, un saque largo, corrige la profundidad, muestra la cara de la hoja y pone el final, porque el corto se corta antes de que llegue a la posición de juego (`LISTO` en `toma.py`).

- Los dos saques llevan casi el mismo ritmo: del lanzamiento al toque pasan 0,86 s. La diferencia entre las dos vistas es de 6 cm en los hombros y 9 cm en el brazo que pega.
- La hoja se marcó a mano en 137 cuadros (68 y 69). En el video que se copia, la calculada cae a menos de 1 cm de la real en la mitad de los cuadros y a unos 2 cm en los peores.
- Al pegar, la hoja va hacia adelante, abajo y a la izquierda, a unos 6 m/s y con la cara abierta: por eso sale con corte y efecto lateral.

**En la miniatura:**

- `SAQUES` en `golpes.py`. La espera en posición y la vuelta caminando no están en el video: las arma `componer.py` para poder verlo en continuado. En un partido no hace falta la caminata: cada punto arrancaría directo en la posición de saque (Román, 26/12/2026).
- Después de sacar se aparta 30 cm más que en el video (`aleja` en `SAQUES`), cada pie solo mientras da su paso: con los brazos y la paleta de la miniatura, el lugar de una persona no alcanza. El codo queda detrás del hombro lo mismo que en el video, a unos 100°.
- La mano cambia dos veces (`manos.py`, `agarres` en los datos). Para sacar pellizca la paleta con el pulgar y el índice y suelta el mango, como en el video. A los 0,44 s del toque, mientras la paleta gira, la vuelve a cerrar sobre el mango con el agarre de los otros golpes. La paleta y el resto del personaje no cambian.
- En la posición de juego la paleta queda nivelada, a 85 cm del piso y casi en línea con el antebrazo (`en_juego` en `golpes.py`). Sale de una foto que pasó Román, no de los videos: ahí el jugador ya la bajó para esperar.
- La pelota tiene su propia física (`pelota_del_saque.py`), con el giro en tres dimensiones. Con los datos actuales pica una vez de su lado, pasa la red a 2,5 cm y pica dos veces del otro.
- El rival espera en posición y no devuelve.

## Un gesto visto por una sola cámara: el toque corto

Sale de un partido, a los 6,5 s del último video de `videos-de-referencia.md`. No hay repeticiones ni otro ángulo, así que cambia el paso 3:

| Paso | Archivo de `golpes/proceso/` | Qué hace |
|---|---|---|
| 1 y 2 | Los mismos | La captura del cuerpo recorta alrededor del jugador: en un partido se ve chico y el cuadro es muy grande |
| 3 | `unico_3_una.py` | Ubica la cámara con la mesa y saca la distancia de los pies, que están en el piso |
| 4 y 5 | `unico_4_paleta.py`, `unico_5_gesto.py` | Los mismos del saque |

Con lo que hay en `golpes/corto/datos/` se empieza desde el paso 3: `python3 unico_3_una.py corto`.

- La cámara da un error de 2 a 3 píxeles. El esqueleto y la paleta calculados, dibujados sobre el video, coinciden. La paleta se marcó a mano en 35 cuadros.
- **Lo más flojo es la profundidad:** hacia la cámara no hay nada que la corrija.
- La hoja va a unos 3 m/s y el video tiene 50 cuadros por segundo: lo que salta de un cuadro a otro es la captura. `SUAVE` en `toma.py` dice cuánto se promedia el brazo.

### Dos cámaras, pero de dos puntos distintos: el toque largo

Del mismo partido: 45,5 s, desde atrás y de cuerpo entero (el que se copia), y 70,6 s, de frente, donde se ve la paleta tocando la pelota. Desde atrás el cuerpo la tapa justo ahí. Usa los pasos del saque (`unico_3_unir.py`), con esto en `toma.py`:

- `OTRO_LUGAR`: en cada punto está parado en otro lado, así que el lugar sale solo del primer video, por los pies.
- `TOCA_OTRA`: los dos videos se hacen coincidir en el toque.
- `MUNECA`: cuando el brazo apunta a la cámara la captura corre la muñeca 5 a 8 cm. Se marcó a mano en 15 cuadros.
- `FIRME`: cuánto se suaviza la hoja. Estaba pensado para cámara lenta, y a velocidad real la hacía girar tarde.

Las cámaras quedan con 1 a 2 píxeles de error. La hoja se marcó en 36 cuadros, y de frente la calculada cae a 1,5 cm de la real en la mitad de ellos.

**En la miniatura** (`PUNTOS_CORTOS` en `golpes.py`, `contestar` en `componer.py`):

- El saque es el aprobado, idéntico hasta 0,3 s después de tocar. El rival hace el toque corto aprobado y la pelota es la misma hasta que él la toca.
- La captura empieza cuando el jugador todavía está bajando de su saque, y pega 1,32 s después de sacar. En la miniatura son 1,28 s: por eso se une sin inventar nada en el medio.
- **Los pies van paso por paso** (`pasos` en `PUNTOS_CORTOS`, `pisar` en `componer.py`), contados mirando el video: baja del saque y pisa, saltito con los dos pies mientras toca el rival, entra el derecho y después salta corto el izquierdo. Para volver, dos pasos con cada uno. Clavado, el pie gira sobre la punta y levanta el talón como en la captura.
- El brazo de la miniatura es más largo y llega más lejos que en el video: se corre el cuerpo (`alcanza`), no el brazo.
- El rival deja la pelota más hacia el lado de derecha que en el toque corto suelto. Su movimiento es el mismo.
- La devolución corta pasa la red a 5 cm; la larga, a 6 cm, y pica cerca del fondo. El rival no contesta y ahí se corta.
- Hay que armar antes el saque y el toque corto.

**El toque corto en la miniatura** (`RECEPCIONES` en `golpes.py`, `recibir` en `componer.py`):

- El saque es el aprobado, hecho por el rival (`mov_del_rival` en los datos). La pelota tampoco cambia: llega a 5 cm del centro de la hoja y el resto se corrige en el vuelo.
- La espera antes del paso no se ve en ese video, porque el jugador ya viene moviéndose: usa la posición de juego. La posición de recepción propia sigue pendiente.
- El pie derecho entra debajo de la mesa con la punta levantada. La zancada es, en proporción, la del video.
- La devolución pasa la red a 4 cm y pica corto. El rival se queda en posición: no contesta.

## Prueba 2: la miniatura del juego

- **Verla:** <https://claude.ai/artifact/1NnXpFfhe2dfKZUQ72JrvA> (privado, de Román). En la PC: `python3 -m http.server` dentro de `miniatura/sitio/`.
- **Ajustar los golpes** (31/12/2026, pedido de Román): <https://claude.ai/artifact/DRoRz7R5Q9SSxz6rkLFE5z> (privado) o `miniatura/sitio/ajustes.html`. Controles de rebote de la cadera, cuánto más agachado, despegue de los pies, lo más bajo de la paleta, giro del pie derecho, rodilla según el pie y brazo lejos de la pierna. `js/correcciones.js` corrige la pose al leerla (el brazo entero gira desde el hombro: redoblarlo deformaba el codo); los datos y `index.html` no cambian.
- **Valores que más convencen a Román** (31/12/2026, sin darlos por aprobados): rebote 30, agachado 4, pies 100, paleta 1, giro 60, rodilla 63, brazo 2. No se pasaron al movimiento de base.
- **Qué es:** el movimiento aprobado en la prueba 1, puesto en el personaje aprobado del juego, dentro del club de las ilustraciones. Todo en tiempo real y con cámara libre.
- **No se inventó el estilo:** la cabeza, el pelo, las zapatillas y la mano con la paleta son los de `interfaz/prototipos/crear-01/taller`. Las camisetas son las aprobadas de Deportivo Berazategui y Remanso, y los escudos salen de `comun/escudos.js`. El club se modeló siguiendo las láminas `golpes.webp` y `deporte.webp`. Esos archivos solo se leen.

| Paso | Archivo de `miniatura/proceso/` | Qué hace |
|---|---|---|
| Personaje | `modelo.py`, `medidas.py` | Arma al jugador en reposo, con los brazos y las piernas como cadenas de huesos que se doblan redondo |
| Golpes y secuencias | `golpes.py`, `componer.py` | Corrige la postura, hace las variantes de un gesto y engancha un golpe con otro |
| Movimiento | `movimiento.py` | Pasa cada golpe a ese cuerpo y corrige lo justo para que el brazo y la paleta no atraviesen la cabeza, el torso, las piernas ni el brazo libre |
| Ropa y uniones | `telas.py`, `empacar.py` | Camisetas y escudos; a qué hueso sigue cada punto |
| Peloteo | `armar.py` | Resuelve los tiros con la física de la prueba 1 |
| Club | `club.py`, `luz.py` | Modela el salón y calcula cómo rebota la luz (unos 10 minutos) |

Necesita antes el lazo de cada golpe: `trabajo/lazo.npz` (derecha), que hace `proceso/armado_1_lazo.py`, y `trabajo/lazo-reves.npz`, que hace `golpes/proceso/paso_5_lazo.py`. Se corre desde `miniatura/proceso/`, en este orden: `modelo.py`, `movimiento.py`, `telas.py`, `empacar.py`, `armar.py`, `club.py`, `luz.py`. `componer.py`, `movimiento.py` y `armar.py` van en ese orden y llevan el nombre del golpe o de la secuencia: `python3 componer.py variados`. Para sumar un golpe alcanza con una entrada en `golpes.py`, esos tres programas y su nombre en `GOLPES` de `sitio/js/principal.js`; el personaje, la ropa y el club no se tocan. `club.py foto` saca tres fotos del salón sin calcular la luz.

Una diferencia con la prueba 1: el cuerpo se mueve entero con huesos, también la ropa. Otro golpe con este mismo personaje suma unos 260 KB. La ropa simulada de la prueba 1 ocupaba 10 MB por golpe.

### Un punto: saque y drive (26/12/2026)

Lo pidió Román para saber si con lo que hay ya se puede armar un punto corto. Se define en `PUNTOS` (`golpes.py`) y lo arma `jugar` en `componer.py`: mientras el que sacó está en posición, entra un gesto capturado y después vuelve.

- **Tiempos:** pega 1,32 s después de sacar, como en el punto de partido del que se sacaron (ver `videos-de-referencia.md`). El saque llega a la posición a los 0,8 s y el drive se arma en medio segundo, así que no llega a quedarse quieto.
- **La unión no sale de un video.** Los pies se acomodan con un paso cada uno y avanza 25 cm para pegar; cuando pega el rival hay un rebote de piernas. Después del drive vuelve a la posición.
- **El saque es el aprobado:** `movimiento.py` copia sus brazos ya resueltos (`copia`) y quedan a 0,2 cm en promedio. El drive tiene la misma curva de velocidad que en el peloteo.
- **La pelota no es la misma:** el saque corto pica dos veces y el rival no podría atacarlo. Acá sale más largo y con menos corte, el rival lo devuelve con efecto hacia arriba y llega a la derecha.
- **El rival es un relleno:** hace el mismo drive, corrido para que la pelota le llegue a la paleta. Se cambia cuando haya una recepción.
- **Un corte, como en la televisión:** al terminar el punto la imagen se apaga y arranca el saque siguiente, sin la caminata (`corta` en los datos).

Para rehacerlo hay que correr antes el saque: `componer.py`, `movimiento.py` y `armar.py` con `saque`, y después con `saque-y-drive`.

### El mismo golpe en cinco lugares (26/12/2026)

Los lugares son los que usa el motor (`ZONAS_FINAS` de `engine/partido/pelota.js`): muy abierta al revés, al revés, al medio, a la derecha y muy abierta a la derecha. Sin videos nuevos.

- **El drive** (`drive-lugares` en `SECUENCIAS`, `correrse` en `componer.py`): un peloteo donde los toques van de 84 cm a la derecha del centro a 90 cm a la izquierda. El tronco y los brazos solo se trasladan, y entre golpe y golpe el jugador salta de costado.
- **El toque corto** (`toque-lugar-1` a `5` en `RECEPCIONES`): el que recibe espera siempre donde lo hace en el aprobado. Apenas ve a dónde va el saque salta de costado y después entra con el derecho, como en la captura. Los toques van de 50 cm a la derecha a 66 cm a la izquierda.
- **El salto de costado** (`SALTO` en `golpes.py`, `saltar` en `componer.py`) está medido en el video del drive, cuadros 118 a 132. Dura 0,28 s. Se despega el pie que empuja y enseguida el otro, hay un momento con los dos en el aire, y caen casi juntos con la base abierta, 0,27 s antes de pegar. La cadera sube 9 cm y se hunde al caer. A más de 62 cm da dos saltos seguidos.
- **La primera versión estaba mal:** iba con pasos, siempre con un pie en el piso. Román: "se usan saltos laterales para moverse para los costados, ya tenías una referencia". Estaba en el mismo video del que salió el drive y no se había mirado.
- **El gesto casi no cambia:** alrededor del toque, la paleta se aparta como mucho 11 cm y 12° de la referencia en el drive, y 7 cm y 5° en el toque corto.
- **Dónde está el límite:** en el toque muy abierto al revés no llega a volver del todo a su posición antes del corte: ahí haría falta un paso más. En un partido, además, esas pelotas se juegan casi siempre de revés.
- **Lo que no prueba:** cada lugar está calculado aparte, en la PC. Falta que el ajuste se haga en el momento, en la página, y a distinta profundidad.
- El cálculo de la pelota (`volar`) se reescribió sin vectores: da lo mismo y tarda unas 30 veces menos.

### Variantes y enganche (26/12/2026)

La pregunta era si hay que capturar cada golpe o si alcanza con variar unos pocos y encadenarlos. La página tiene dos secuencias: "Drive y revés", sin variar nada, y "Efecto y potencia" (drive y revés con efecto, drive y revés de potencia).

- **Postura:** los dos gestos quedan con los pies a unos 55 cm y el revés con las piernas alineadas; en el video tenía la derecha 24 cm atrás. El torso y el brazo no se tocan. "Piernas como antes" muestra las versiones anteriores (`derecha-antes` y `reves-antes`, que se borran cuando se apruebe).
- **Enganche:** a mitad de camino entre dos toques la paleta está casi en el mismo lugar en los dos gestos. Ahí el cuerpo pasa de a poco de uno al otro y cada pie da un paso, primero uno y después el otro.
- **El pase no es igual en los dos sentidos:** la captura del drive es de drives seguidos, y apenas termina uno la mano se tira abajo para armar otro. Por eso el drive se suelta antes (`suelta` y `espera` en `GESTOS`) y la mano baja con el armado del revés.
- **Variantes** (`VARIANTES` en `golpes.py`): el efecto sale de muy abajo, agachado, y termina arriba de la cabeza, con la paleta abierta. La potencia sale de la cintura con más giro de torso, el cuerpo se va encima de la pelota y termina adelante, con la paleta cerrada.

| Al pegar | Hoja | Sube | Paleta cerrada | Recorrido de abajo hacia arriba | Pelota |
|---|---|---|---|---|---|
| Drive con efecto | 19 m/s | 36° | 16° | 191 cm | 11 m/s |
| Drive de potencia | 29 m/s | 16° | 31° | 103 cm | 20 m/s |
| Revés con efecto | 12 m/s | 34° | 11° | 109 cm | 10 m/s |
| Revés de potencia | 15 m/s | 36° | 34° | 70 cm | 13 m/s |

Primera versión (26/12/2026): Román notó raro el armado del revés cuando venía del drive y no distinguía los golpes con efecto de los de potencia. Segunda versión: el pase del drive al revés está mejor, pero los golpes con efecto y de potencia no quedan bien y se nota la diferencia de calidad con los capturados. **Resultado: los golpes con otra intención se capturan, no se fabrican variando otro.**

Límites conocidos: el revés de potencia no llega a salir más plano que el de efecto; al forzarlo, la paleta da un tirón. El rival hace la misma secuencia, así que a la salida con efecto le llega una pelota de un rival que no cortó, porque el corte todavía no está capturado.

## Licencias

| Qué | Licencia | Qué implica |
|---|---|---|
| NLF (captura del cuerpo) | Solo investigación, no comercial | El movimiento sale de ahí. Román confirmó que el juego no se va a vender |
| Personaje, remera, zapatillas y pelo (MakeHuman) | CC0 | Uso libre |
| Short (Mindfront) | CC BY 4.0 | Hay que nombrar al autor: está en la página |
| three.js | MIT | Uso libre |

## Decisiones

| Fecha | Decisión |
|---|---|
| 25/12/2026 | Se prueba sin limitaciones, para ver hasta dónde se llega; después se decide qué sirve para el juego |
| 25/12/2026 | El movimiento sale de videos reales y no se anima a mano |
| 25/12/2026 | El cuerpo sale de una toma continua a 50 cuadros por segundo. El brazo del golpe y la paleta, de otro video en cámara lenta donde se ven enteros |
| 25/12/2026 | Primero se aprueba el muñeco sin ropa y después se viste: los errores de movimiento se ven antes y se corrigen más rápido |
| 25/12/2026 | Román aprueba la animación y descarta los tres estilos de dibujo para el juego |
| 25/12/2026 | Se guarda en esta carpeta, sin tocar el juego y sin los videos |
| 26/12/2026 | Los golpes de cerca de la mesa salen de la misma base: pies a unos 55 cm y alineados (Román). El revés del video tenía una postura menos usada hoy, y el drive venía de un jugador que abre mucho las piernas. Así cualquier golpe engancha con cualquiera |
| 26/12/2026 | Cada golpe con otra intención (con efecto, de potencia) se captura de un video. Variar uno ya hecho queda solo para ajustes chicos: postura, altura del toque, lugar y enganche (Román, después de ver dos versiones) |
| 26/12/2026 | Antes de capturar más golpes se prueba variar y encadenar los que ya están (Román propuso intercalarlos) |
| 25/12/2026 | Variedad de golpes: topspin de revés, después el corte común (el de empujar, no el de defensor) y al final el saque péndulo. De videos públicos, porque Román vuelve al club en un mes. Si uno se complica, se frena y se espera a filmarlo |
| 26/12/2026 | Se prueba un solo saque, el péndulo corto (Román). Es lo único que quiere probar por ahora. Si no sale en dos o tres intentos, se corta |
| 26/12/2026 | **El saque péndulo corto queda aprobado** (Román). Los saques del juego se pueden sacar de videos con este método, que le gustó mucho más que las pruebas a mano |
| 26/12/2026 | **El saque con el drive queda aprobado** (Román). Dos golpes capturados se pueden unir en un punto sin capturar el paso entre los dos |
| 26/12/2026 | **El toque corto de derecha queda aprobado** (Román). Un golpe se puede capturar de un solo momento de un partido, con una sola cámara |
| 26/12/2026 | **El punto corto (saque, corta y larga) queda aprobado** (Román). Se puede armar un comienzo de punto entero con golpes capturados de un partido |
| 26/12/2026 | El pie izquierdo se arrastra un poco al volver del saque aprobado: se deja así, porque a Román no le molesta. En los desplazamientos hacia la pelota sí se nota y se corrige |
| 25/12/2026 | Se prueba el golpe con el estilo del juego (aprobado por Román). Según el registro, ese estilo es la miniatura 3D, así que se usa el personaje ya aprobado y no uno nuevo |

## Descartado

| Qué | Por qué |
|---|---|
| Estilos realista, anime y pixel art | Román no los usaría para el juego |
| Capturar todo con MediaPipe | Le faltaba la rotación del cuerpo y dejaba el brazo libre mal: el cuerpo se veía duro |
| Promediar varias repeticiones del golpe | Borraba los pasos y las diferencias entre golpes. Cada golpe tiene que ser distinto del anterior |
| Pies clavados al piso | Endurecían todo el cuerpo |
| SAM 3D Body | Hay que pedir acceso y aceptar su licencia a nombre propio |

## Problemas y reglas

| Problema | Regla |
|---|---|
| Se dio por bueno un movimiento duro mirando fotos quietas | El movimiento se revisa en video, a velocidad real y en cámara lenta, desde atrás, de frente y desde la TV, al lado del original |
| El brazo hacía pequeños frenos y la mano quedaba siempre hacia adelante | El brazo sale del video donde se ve entero, y la muñeca tiene límites reales |
| El brazo llegaba al final antes que el cuerpo | Se mide cuándo termina cada parte (`revisar/ritmo.py`) y se corrige con `compas` en `toma.py` |
| El brazo libre quedaba mal y arruinaba el conjunto | Mirar también lo que no pega: brazo libre, cabeza y pies |
| La ropa se rasgaba o dejaba ver la piel | Después de simular, siempre pasar `ropa_2_repasar.py` |
| La cámara y la cabeza grande: el brazo capturado atravesaba la cara de la miniatura | El movimiento se copia en direcciones y tiempos, y después se corrige lo mínimo contra la cabeza, el torso y las piernas |
| La luz calculada dejaba negro un paño y colaba sol por las juntas | Mirar unas fotos de cada pared antes de lanzar el cálculo largo |
| Las animaciones del juego se habían frenado al querer sumar variedad de golpes (aclarado por Román el 25/12/2026), no por tener que repetirlas para cada jugador | Antes de pensar en el partido, comprobar que un golpe nuevo y distinto sale rápido y sin acomodar poses a mano |
| Los brazos de la miniatura son más largos y gruesos: en el revés la hoja atravesaba el brazo libre y el toque quedaba bajo la mesa | Medir las distancias entre paleta, brazo libre y pelota, no mirarlas. El brazo libre se aparta y el toque lleva su altura (`alto` en `golpes.py`) |
| Al esquivar el muslo, el brazo saltaba de un lado al otro. El drive aprobado ya tenía un latigazo así entre dos golpes y no se había visto | El control de velocidad mira también entre golpe y golpe. El cálculo se guía por arriba del muslo, prueba dos caminos y reparte el desvío en el tiempo |
| Dos variantes con números distintos se veían iguales a velocidad real | Lo que se lee es la silueta: de dónde sale la mano, dónde termina y cuánto baja el cuerpo. Comparar las dos en las mismas fases, una arriba de la otra, desde el costado |
| Al pasar del drive al revés la mano caía a plomo | Cada captura termina preparando lo que venía después en su video: al enganchar hay que soltarla antes de eso |
| Forzar la altura justa del toque aplastaba el golpe: el de efecto subía menos que el normal | Mover todo el recorrido y medir la dirección de la hoja al pegar, no solo la altura |
| La velocidad de la hoja subía, frenaba y volvía a subir, y en las fotos no se notaba | Mirar siempre la curva de velocidad: tiene que haber una sola subida por golpe |
| La captura no da bien cuánto gira el antebrazo sobre sí mismo, y la mano quedaba espejada | La mano sale de la hoja y de un agarre fijo, no del giro que da la captura |
| La cámara del video se movía y los logos fijos la hacían parecer quieta | Tapar lo que está pegado a la imagen (`fijos` en `toma.py`) |
| Cuando un brazo queda tapado, la captura lo inventa y la mano pega un salto | Marcar esos cuadros en `TAPADO` de `toma.py`: ahí manda la otra cámara |
| La miniatura es más baja que una persona y la mesa no: las manos quedaban por debajo de la mesa | En un saque se copia la altura de las manos respecto de la mesa (`alturas` en `componer.py`) |
| La paleta atravesaba la mesa en la posición de juego y ningún control lo avisaba: el cálculo ubicaba la mesa con el toque del video y no con el de la miniatura | La mesa se ubica con el toque de la miniatura, igual que en `armar.py`, y `distancias.py` mide también la hoja y las manos contra la mesa |
| En la posición de juego el codo quedaba tirado para atrás. Lo vio Román: el jugador no se alejaba lo suficiente de la mesa | El brazo no se acomoda para esquivar: se corre el cuerpo. Y comprobar que el video llegue hasta el final del gesto; si no, completarlo con otra toma |
| El codo volvió a quedar tirado para atrás, ahora al final del toque corto (25 cm detrás del hombro, contra 7 en la posición aprobada). El límite del saque no se había puesto en la recepción | Todo gesto que termina en posición de juego usa ese límite (`codo` en `componer.py`), y `distancias.py` avisa si el codo queda a más de 12 cm con el brazo quieto. Comparar la foto final con la del saque aprobado |
| En el toque corto la hoja pegaba un tirón antes de tocar que en el video no estaba: era temblor de la captura a 50 cuadros por segundo | El suavizado se mide en tiempo, no en cuadros, y se compara la curva de velocidad de la miniatura con la del video |
| Después del toque largo la cabeza se daba vuelta: seguía mirando el lugar donde había tocado | La mirada acompaña a la pelota hasta el otro lado. Mirar también la cabeza después del golpe |
| Al entrar a la mesa el personaje se deslizaba: los pies avanzaban casi un metro sin levantarse. De tan lejos la captura no ve bien cuánto se levantan, y la unión con el saque mezclaba dos pasos | Los pasos se cuentan mirando el video y cada pie está clavado o en el aire. `distancias.py` dice cuántos cm avanza un pie sin levantarse |
| Los traslados se inventaron con pasos y había una referencia en el propio video del drive | Antes de calcular un movimiento que no está capturado, buscarlo en los videos que ya hay y medirlo ahí. De costado se salta; hacia adelante, a una pelota corta, se entra con un paso |
| La pelota picaba del lado propio | Cada tiro se comprueba entero: red, pique y llegada |

## Pendientes

Nada de esto está aprobado todavía:

- **La prueba de los cinco lugares espera que la vea Román.** Si sirve, el paso siguiente que se le propuso es que el golpe se acomode en el momento, en la página.
- **El ataque a una pelota con corte no está capturado:** el drive que hay es de peloteo.
- La posición de recepción es un poco distinta de la posición de juego después de sacar (Román, 26/12/2026). El toque corto también espera en esa misma pose, como relleno.
- En pausa por lo mismo: el corte común, con videos que elija él.
- **En pausa (Román, 26/12/2026):** capturar cada variedad de golpe con videos. Por ahora no quiere hacerlo; no volver a proponerlo hasta que lo pida. Las variantes fabricadas quedan en la página hasta decidir si se sacan. Si el enganche no convence, hay videos del ejercicio "uno de derecha y uno de revés" para capturar el pase real.
- Más golpes (la lista está en `registro/13-animaciones-del-punto.md`) y otros cuerpos.
- **Videos ya analizados** (26/12/2026): [`videos-de-referencia.md`](videos-de-referencia.md) dice qué tiene cada uno, en qué momento y para qué alcanza. Leerlo antes de seguir animando: incluye el paso de un saque real al ataque, la recepción, el flip y los golpes compactos.
- Ver la fluidez en un celular. En la PC de Román (RTX 4060) se ve fluido (26/12/2026).
