# Cuaderno 02: armar la semana y avanzarla

Una sola pantalla con dos formas de verse: en PC, el cuaderno abierto en dos páginas; en el celular, el de una hoja de `cuaderno-01/`. El corte es 861 px de ancho y 540 de alto (`vista.js` y los `media` de `pantalla.js`). Disposición y avance aprobados por Román sobre imágenes quietas (24/12/2026); reemplaza a Recorrido 01.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/cuaderno-02/ (o con un servidor en la raíz del repo). Con `?caso=clave` abre un caso de prueba.

## El profe, la escuela y los campamentos

**Borrador del 26/12/2026, sin publicar.**

- **Los consejos** (`profe.js`): como mucho dos papelitos amarillos por semana. En PC van en la hoja derecha; en el celular, en el papel que abre "Mi profe", con un numerito. Cada uno trae su botón: poner una actividad (queda elegida y se toca el horario, con los que convienen pintados), pedir un ejercicio, ver el campamento o ir a los torneos.
- **Pedir un ejercicio** (`profe.js`): la lista sale de `ejerciciosParaPedir`, con lo que trabaja cada uno, y arriba va qué tan probable es que lo escuche (`chanceDelPedido`). El pedido sigue en pie hasta que lo cambie. El profe contesta al jugar la semana y se lee en el balance, si hubo turnos del club.
- **El campamento** (`campamento.js`): es el primer renglón de la lista de actividades y se elige en un folleto. Con uno puesto, un papel tapa las mañanas y las tardes de lunes a viernes, y se puede sacar antes de avanzar.
- **La escuela** (`escuela.js`): un renglón debajo de la fecha con las vacaciones, los exámenes o las franjas para ponerse al día. Cuando toca estudiar, se toca el renglón y se eligen los horarios (`plantilla.estudio`, motor v0.138.0): valen solo esa semana y después vuelve lo que había. Los que no elija llevan un librito: ahí va a estudiar si no elige otros. El plan del profe y deshacer respetan lo elegido.

## Qué pasa al avanzar

1. La hoja gira y aparecen los días; el motor juega la semana mientras tanto.
2. Pasan los siete días. Cada entrenamiento trae su sello y llena sus barras (en PC están todas; en el celular aparecen solo las suyas). Cada día deja una foto, que se ve en grande y queda pegada. Los torneos muestran su planilla.
3. La hoja gira otra vez: el balance. "Seguir" trae los avisos del motor, cada uno con su papel (algunos llevan a otra pantalla: `DESTINOS`, en `comun/avisos/`), y después la semana nueva (en el juego, la habitación).

Un toque adelanta, "Ver todo" va al balance y tocar una foto pegada frena para mirarla. Dura de 20 a 30 segundos, según los entrenamientos (`DURA`, en `avance/recorrido.js`). El balance muestra energía, ánimo, cansancio y estrés con barras de 0 a 100: verde, amarillo o rojo según cómo está, y rayado lo que cambió.

## "Hasta que pase algo"

Saltea semanas tranquilas y el balance suma todas y dice por qué paró. La tuerquita abre "¿Qué te frena?" (`avance/frenos.js`):

- **Se elige, para cada vida:** un TMT en mi club (sí), un TMT en otro club (no), los torneos más grandes (sí) y cuántas semanas como máximo (12).
- Si frena por un torneo para anotarse, al lado de "Seguir" aparece "Ver torneos", que va a la laptop (antes salen los avisos pendientes).
- **Frena siempre:** un aviso, una competencia jugada, un estado que llega a rojo (no mientras sigue ahí) y una actividad que no se pudo pagar. Si sigue sin alcanzar para la misma, el aviso se contesta solo y no vuelve a frenar.

## Archivos

| Archivo | Qué hace |
|---|---|
| `pantalla.js` | La pantalla del juego: qué hace cada botón, los mensajes, el guardado y la vuelta a la habitación |
| `principal.js` | La misma pantalla suelta, con los casos de prueba y sin guardar |
| `servicio.js` | La conexión con la API: la pone el juego o la prueba |
| `modelo.js` | La semana que se arma: lo que dice la API, lo que se elige y qué se guarda |
| `vista.js`, `paginas.js` | Cómo se ve al armarla, en PC y en celular |
| `profe.js`, `campamento.js`, `escuela.js` | Los consejos y el pedido al profe, los campamentos y el renglón de la escuela |
| `foto.js` | El dibujo de una actividad, ya recortado |
| `avance/avance.js` | El orden del avance: jugar, mostrar, balance, avisos |
| `avance/datos.js` | Juega la semana y junta lo que se cuenta |
| `avance/frenos.js` | Qué frena a "Hasta que pase algo" y el papel donde se elige |
| `avance/fotos.js` | Qué foto queda de cada día, sin repetir mientras haya otra |
| `avance/resultados.js` | Junta los resultados de la semana por torneo, con su categoría y modalidad, y dice si en un selectivo clasificó |
| `avance/paginas.js` | Lo escrito en las hojas del avance y del balance |
| `avance/recorrido.js`, `avance/ritmo.js` | La coreografía y las esperas |
| `avance/giro.js` | El cambio de hoja (usa `../comun/libro/`) |
| `estilos/` | `libro` y `derecha`, PC; `celular`, celular; `avance` y `papeles`, las dos |
| `prueba/` | Los casos: los de Cuaderno 01 y los de Recorrido 01 |
| `taller/` | La mesa y el título |

## En el juego

Se abre desde la habitación con la partida de verdad. No guarda por su cuenta: avisa que hay algo sin guardar y, al terminar la semana, deja la copia de rescate (ver `juego-01/LEEME.md`); cerrar en el medio vuelve al momento antes de avanzar. Con `poner` en la dirección se llega eligiendo el horario de esa actividad. El botón de volver del celular va de una lista o del plan a la semana, y de ahí a la habitación; mientras pasan los días no saca.

Para que no se trabe: lo que se mueve va con `transform` u `opacity` (nunca `width` ni variables que cambien en cada cuadro), lo que se copia en la hoja que gira pasa por `aliviar` y las fotos se muestran recién abiertas (`avance/fotos.js`).

Los avisos y la planilla son de `../comun/avisos/`; las láminas de las fotos, de Semana 13 (GPT). En las fotos todavía aparece Nico y no el personaje creado.
