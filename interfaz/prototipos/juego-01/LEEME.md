# Juego 01: todo en una página

Las pantallas conectadas, con una sola partida. El motor arranca una vez, al abrir, y las pantallas se cambian adentro con un fundido corto: la nueva se prepara con la anterior todavía a la vista.

- `principal.js`: qué pantallas hay, el paso de una a otra (`ir`) y la dirección, que recuerda dónde se está (`?pantalla=habitacion&vida=2`) para que ande el botón de volver del celular.
- `trabajador.js`: el único trabajador, con los mensajes propios de las pantallas.
- **La casa de cada etapa** (`casaDe` de `comun/vidas/vidas.js`): la habitación del jugador y la oficina del entrenador; recién retirado, sin club, el resumen de la carrera con las propuestas; sin tipo de entrenador, `tipo-01/`, donde lo elige. A una vida se entra con `ir('casa', { vida })`, y una pantalla de otra etapa (por la dirección o por volver atrás) también lleva ahí.
- `?prueba=comedor|club|torneo|vacia` muestra las mesas con vidas inventadas.

## Que nada aparezca por partes

- **La carga:** al abrir, `carga.js` baja todo lo del juego con la barra a la vista (la mesa sale de las hojas de la portada). Publicado, queda guardado en el equipo (`publicacion/`) y la próxima vez no baja nada.
- **Las letras** están en `comun/letras.css` y en las `letras` de cada pantalla, y quedan puestas siempre: con una letra propia en una hoja de pantalla, el texto cambia de forma al entrar.
- **Antes de mostrar** una pantalla o una sección se abren sus fotos con `bajarFotos`. Las de las hojas de estilo van solas. Quedan abiertas hasta 100 MB; las que hace más que no se usan se sueltan. `deEstilo(selector)`, opcional, deja afuera las de las reglas que no tocan en ese momento.
- **La prueba:** `python3 prueba/aparece_entero.py celular` (y `pc`) graba todos los cuadros con red y procesador de celular y falla si algo se ve a medias o si se baja algo que no estaba en la carga. Cuándo se pasa depende del riesgo del cambio (punto 8 de `registro/cambios-interfaz-claude.md`): en riesgo medio, con `--solo=cuaderno,celular` (las pantallas tocadas y las que usen la misma pieza); en riesgo alto, entera; en riesgo bajo y en borradores, no se pasa. Una pantalla nueva se suma ahí, en su propia sección (`@seccion`).

## El menú y el guardado

- **El menú** (`comun/menu/`) vive en `principal.js`, por encima de las pantallas: lleva a cualquiera sin pasar por la habitación, guarda, abre los ajustes (`comun/ajustes/`, los mismos de la pantalla principal) y sale. Cada pantalla solo pone su botón, `BOTON_DEL_MENU` (las tres rayitas, arriba a la izquierda), con `HOJAS_DEL_BOTON` antes que sus hojas, que lo corren si ahí tienen algo. Lo atiende `data-menu`, así que no se cruza con los `data-a` de la pantalla. Qué tiene algo para hacer sale de `pendientes.js`, que también usa la habitación. Mientras pasa la semana no está.
- **Se guarda a mano** (`comun/vidas/vidas.js`). Una pantalla que cambia algo llama a `vidas.cambio()`; nadie guarda por su cuenta. Salir con algo sin guardar pregunta, también con el botón de volver.
- **La copia de rescate** va en su propia ranura (`rescate1` a `rescate3`) y nunca pisa lo guardado: se hace al pasar cada semana y al dejar la app. Si el juego se cerró sin guardar, la pantalla principal pregunta desde dónde seguir. Se borra al guardar o al salir sin guardar.
- **El automático** se elige en Ajustes: nunca (como viene), cada año o cada mes. El del motor queda apagado.
- **La prueba:** `python3 prueba/guardado.py` recorre todo eso en celular y PC.
- El menú del entrenador tiene sus lugares (`LUGARES` de `comun/menu/vista.js`). El paso a entrenador, jugado entero: `python3 prueba/entrenador.py`.

## Sumar una pantalla

Su carpeta exporta `pantalla` desde `pantalla.js` y se anota en `PANTALLAS`:

- `etapa`: `'jugador'` o `'entrenador'`, si es de una vida (la portada y crear no la dicen).
- `hojas`: sus hojas de estilo, `{ href, media }` (`media` es opcional). Una puede ser de varias pantallas. Solo valen mientras se ve, así que no se pisan con las de otra. `cuerpo`: el HTML con que arranca.
- `fotos()`: las fotos que ponen sus vistas, para la carga del principio. `letras`: las hojas con sus letras propias, si tiene.
- `preparar({ vidas, datos })`: pide los datos y baja las fotos; devuelve lo que necesita `montar`. Si tira un error, se va a la pantalla principal y se lo muestra.
- `montar(modelo, { vidas, ir, volver, senal })`: la dibuja. `volver` va a la pantalla de donde se vino sin sumar pasos al botón de volver del celular; si `montar` devuelve `alVolver`, ese botón le pregunta primero (`true`: se resolvió adentro). Lo que quede andando (escuchas, relojes, cuadros) termina con `senal`.
- Con `montar` corriendo la pantalla está congelada: lo pesado va antes, en `preparar`, o en un trabajador aparte. Todo botón responde en el momento (`.tocado`, en `comun/objetos/base.css`, lo deja apretado hasta que aparece lo que abre).
- `comun/pantalla/`: lo que comparten (`fotos.js`, `avisar.js` y `suelta.js` para abrir una pantalla sola con sus casos de prueba).
- `adelantar({ vidas })`: lo que conviene tener listo de antes, y `despues`: a cuáles se suele ir desde ella.

## Panel de pruebas

`comun/situaciones/`: una vida de prueba, en un lugar aparte de la mesa (`DE_PRUEBA` de `comun/vidas/vidas.js`, la ranura `prueba` del motor) y que se guarda sola: las vidas del jugador no se tocan. Se empieza con una partida ya jugada, una situación del motor o la copia de una vida; con ella abierta se le cambian cosas, se adelanta y se elige qué aviso o evento sale (la API: "Las vidas de prueba" de `api/LEEME.md`), y el panel está también en el menú. No está a la vista: la llave es `llave.js` (siete toques en el título de Ajustes y una clave, que no se escribe en el proyecto: ahí está solo su huella). `vista.js` es lo que se ve y `panel.js`, lo que hace. Una situación nueva es una partida en su carpeta y una fila en `situaciones.js`; las del motor aparecen solas. La de entrenador a punto de retirarse espera a la pantalla del final (`SIN_PANTALLA` de `vista.js`). Prueba: `prueba/pruebas.py`.
