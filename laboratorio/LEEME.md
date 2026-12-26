# Laboratorio de animaciones

Pruebas para ver qué calidad de animación se puede conseguir en un partido de tenis de mesa. **No es parte del juego:** no lo usa ninguna pantalla, no cambia la versión y no se publica con él.

- **Verlo:** <https://claude.ai/artifact/HCzfYHYNYy1imr7W9HyVjw> (privado, de Román). En la PC: `python3 -m http.server` dentro de `sitio/` y abrir `http://localhost:8000`. Necesita internet, porque baja three.js.
- **Prueba 1 (25/12/2026), terminada:** un topspin de derecha repetido. Román aprobó la **animación**. Los tres estilos de dibujo (realista, anime y pixel art) **no** van para el juego.
- **Prueba 2 (25/12/2026):** el mismo topspin en la miniatura 3D del juego. Román: "Está muy bien". Falta medir la fluidez en su PC y en su celular. Está en `miniatura/` y se explica más abajo.

## Carpetas

| Carpeta | Qué tiene |
|---|---|
| `sitio/` | La página: personaje 3D, movimiento, ropa simulada, pelota con física, cámaras y estilos |
| `proceso/` | Los programas que van de los videos a la página, un paso por archivo |
| `datos/` | Lo medido en los videos (posiciones del cuerpo, cámara y agarre). Es la entrada del proceso |
| `revisar/` | Programas para comprobar el resultado |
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

## Prueba 2: la miniatura del juego

- **Verla:** <https://claude.ai/artifact/1NnXpFfhe2dfKZUQ72JrvA> (privado, de Román). En la PC: `python3 -m http.server` dentro de `miniatura/sitio/`.
- **Qué es:** el movimiento aprobado en la prueba 1, puesto en el personaje aprobado del juego, dentro del club de las ilustraciones. Todo en tiempo real y con cámara libre.
- **No se inventó el estilo:** la cabeza, el pelo, las zapatillas y la mano con la paleta son los de `interfaz/prototipos/crear-01/taller`. Las camisetas son las aprobadas de Deportivo Berazategui y Remanso, y los escudos salen de `comun/escudos.js`. El club se modeló siguiendo las láminas `golpes.webp` y `deporte.webp`. Esos archivos solo se leen.

| Paso | Archivo de `miniatura/proceso/` | Qué hace |
|---|---|---|
| Personaje | `modelo.py`, `medidas.py` | Arma al jugador en reposo, con los brazos y las piernas como cadenas de huesos que se doblan redondo |
| Movimiento | `movimiento.py` | Pasa el topspin a ese cuerpo y corrige lo justo para que el brazo no atraviese la cabeza grande |
| Ropa y uniones | `telas.py`, `empacar.py` | Camisetas y escudos; a qué hueso sigue cada punto |
| Peloteo | `armar.py` | Resuelve los tiros con la física de la prueba 1 |
| Club | `club.py`, `luz.py` | Modela el salón y calcula cómo rebota la luz (unos 10 minutos) |

Necesita antes `trabajo/lazo.npz`, que hace `proceso/armado_1_lazo.py`. Se corre desde `miniatura/proceso/`, en este orden: `modelo.py`, `movimiento.py`, `telas.py`, `empacar.py`, `armar.py`, `club.py`, `luz.py`. `club.py foto` saca tres fotos del salón sin calcular la luz.

Una diferencia con la prueba 1: el cuerpo se mueve entero con huesos, también la ropa. Otro golpe con este mismo personaje suma unos 260 KB. La ropa simulada de la prueba 1 ocupaba 10 MB por golpe.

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
| La pelota picaba del lado propio | Cada tiro se comprueba entero: red, pique y llegada |

## Pendientes

Nada de esto está aprobado todavía:

- Más golpes (la lista está en `registro/13-animaciones-del-punto.md`) y otros cuerpos.
- Medir la fluidez en una placa de video real y en un celular.
