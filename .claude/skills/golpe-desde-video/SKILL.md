---
name: golpe-desde-video
description: Usar al sumar o corregir la animación 3D de un golpe del simulador de tenis de mesa a partir de videos (top, corte, saque, bloqueo) en el laboratorio de animaciones.
---

# Un golpe nuevo desde videos

Lleva un golpe filmado a la miniatura 3D del juego. Los programas están en el repo del simulador, en `laboratorio/`: este skill dice en qué orden usarlos, qué cambia en cada golpe y qué comprobar. Antes de empezar, `git pull --rebase` y leer `laboratorio/LEEME.md` entero: manda sobre este skill si algo cambió.

**Otra ubicación de la pelota no pide otra captura:** se probó con el drive y el toque corto en los cinco lugares del motor (`correrse` y `cae` en `componer.py`). El gesto se traslada y para llegar salta de costado (`SALTO`, medido en el video del drive). De costado no se camina: lo marcó el usuario. Y antes de inventar un movimiento, buscarlo en los videos que ya hay.

**Antes de capturar, ver si hace falta.** Sin video se puede cambiar poco: la postura, la altura del toque, el lugar y el enganche con otro golpe. Un golpe con otra intención (con efecto, de potencia) se captura: se probó fabricarlo variando el top normal (`VARIANTES` en `laboratorio/miniatura/proceso/golpes.py`) y al usuario se le notó la diferencia de calidad.

**Hasta dónde está probado:** el proceso de golpes repetidos se usó con el topspin de revés, y el de gestos únicos, con un saque péndulo con un toque corto visto por una sola cámara y con un toque largo filmado desde atrás en un punto y de frente en otro. El topspin de derecha salió con otro anterior. Lo que cambie en un golpe distinto (corte, bloqueo) no está probado: avisarlo y no prometer tiempos.

## Reglas

- Todo en español. Cambios solo dentro de `laboratorio/`.
- El repo es público: no se suben los videos, ni fotos sacadas de ellos, ni nombres de jugadores reales (tampoco en nombres de archivo).
- No se empieza un golpe que el usuario no haya aprobado. Los videos los elige él.
- Un golpe ya aprobado no puede cambiar: al terminar se comprueba que sus archivos sigan iguales.

## 1. Elegir el video

Mirarlo entero en hojas de contacto antes de aceptar. Sirve si tiene:

- El mismo golpe repetido muchas veces (10 o más), sin cortes en el medio.
- Una vista **de frente** y una **de costado**. Una sola vista deja mal la profundidad.
- Al menos una toma con cuerpo entero, pies incluidos: de ahí sale el cuerpo.
- Mejor si hay cámara lenta del momento del toque.
- Goma de color visible, distinto de la ropa y del fondo.

Tomas de videos distintos se pueden mezclar si es el mismo jugador haciendo el mismo golpe. Si es zurdo, espejar el video. Decirle al usuario qué tramos sirven y cuáles no.

## 2. Crear la carpeta del golpe

Copiar `laboratorio/golpes/reves/toma.py` a `laboratorio/golpes/<golpe>/toma.py` y completar:

- `VISTAS`: tramos, cuadros por segundo reales, tamaño de imagen y colores de la goma. La **primera** es la del cuerpo entero. Tiene que haber una llamada `frente`: de ella sale la dirección de la mesa. Las otras cámaras continuas se toman como derechas, sin inclinación.
- `fijos`: carteles y logos pegados a la imagen. Si no se tapan, la cámara parece quieta aunque se mueva.
- `repetido`: los videos lentos repiten cuadros. Contar cuántos distintos quedan.
- `CONTACTO`: fase del toque. Se busca mirando los cuadros donde la pelota toca la goma.
- `MARCAS`: se completa en el paso 4. Las marcas dependen de la numeración de cuadros: si se cambia el recorte de tramos, se rehacen.

Los videos van en `laboratorio/trabajo/<golpe>/`, que no se sube.

## 3. Capturar

Desde `laboratorio/golpes/proceso/`, siempre con el nombre del golpe al final:

1. `python3 paso_1_cuadros.py <golpe>`
2. Por cada vista, desde `laboratorio/proceso/`: `captura_1_detectar.py` (salida `<vista>-detector.npz`) y `captura_2_cuerpo.py` (salida `<vista>-cuerpo.npz`, con el mismo lente que `toma.py`). Tarda unos 45 minutos en total sin placa de video: correrlo en segundo plano y comprobar que no se cortó. Necesita `nlf.pt` y PyTorch 2.6 (ver el LEEME).
3. `python3 paso_2_medir.py <golpe>`
4. `python3 paso_3_fusion.py <golpe>`

El paso 3 está bien si las cámaras difieren entre 1 y 3 cm en lo que cada una ve de frente. La diferencia en profundidad puede ser mucho mayor: es normal.

**Qué puede cambiar en otro golpe:** el paso 3 encuentra cada repetición por el momento en que la mano sube más rápido. En un corte la mano va hacia abajo y adelante, y en un saque hay más de un movimiento: ahí hay que elegir otra señal. Que sea una opción de `toma.py`, no un caso especial metido en el programa.

**Si el gesto se hace una sola vez (un saque),** después del paso 2 van los programas `unico_*.py` en lugar de los pasos 3 a 5 (ver "Un gesto que se hace una sola vez" en el LEEME). Cambia lo que se necesita:

- Alcanza con una repetición por video, pero en dos ángulos y con la mesa a la vista: en `MESA` de `toma.py` van 4 a 6 puntos de la mesa y la red por video, y de ahí sale la cámara.
- La primera vista es la que se copia. La segunda puede ser otro saque del mismo jugador, si el gesto y el ritmo son parecidos.
- `PELOTA` dice dónde empezar a seguirla y cuándo cae libre. `POR_SEGUNDO` sale de ahí: con el ritmo correcto cae con la gravedad.
- La hoja se marca en unos 70 cuadros por vista, con el centro, la inclinación, el ancho y la punta del mango: ampliar un recorte alrededor de la muñeca y leerlo ahí.
- Mirar si el video llega hasta la posición de juego. Si se corta antes, el final sale de la segunda vista (`LISTO`). En la miniatura tiene que alejarse de la mesa más que una persona (`aleja`): si no, el codo se va para atrás.
- El agarre del saque no es el de juego: después del toque la mano se vuelve a cerrar sobre el mango (`agarra`, `manos.py`) y la paleta queda nivelada (`en_juego`). Comparar la posición de juego con una foto real, no solo con el video.
- Para seguir el punto después del saque: una entrada en `PUNTOS` (`golpes.py`). El saque ya resuelto se copia y no se vuelve a calcular; comprobar que quede igual al aprobado.
- **Con una sola cámara** (un momento de un partido), en el paso 3 va `unico_3_una.py` en vez de `unico_3_unir.py`: la distancia sale de los pies en el piso, así que tienen que verse. La profundidad queda floja: decirlo. `SUAVE` en `toma.py` sube el promedio del brazo si la hoja tiembla en un gesto lento.
- **Dos vistas de repeticiones hechas en lugares distintos:** `OTRO_LUGAR` y `TOCA_OTRA`. Copiar la de cuerpo entero aunque no se vea la paleta, y marcar la hoja en la otra. Dibujar la captura sobre los dos videos antes de seguir: si la muñeca está corrida, marcarla en `MUNECA`.
- **A velocidad real** (50 cuadros por segundo) bajar el suavizado de la hoja (`FIRME`).
- **Los pies de un desplazamiento no se copian de la captura:** se deslizan, y el usuario lo nota enseguida. Contar los pasos en el video (cuándo se levanta y cuándo pisa cada pie) y cargarlos en `pasos`. `distancias.py` dice cuánto se arrastra cada uno.
- **Un punto con todo capturado** va en `PUNTOS_CORTOS`: el rival usa una recepción ya armada y la pelota sigue desde ahí.
- **Una recepción** va en `RECEPCIONES` y usa el saque aprobado para el rival. Confirmar con el usuario quién toca y en qué momento del video antes de capturar.
- `TAPADO`: los cuadros en que una cámara no ve un brazo. Se notan como un salto en la curva de la mano libre.
- En la miniatura va en `SAQUES`, no en `GESTOS`. Comparar cada foto con el cuadro del video desde el mismo ángulo: las cámaras "De frente" e "Impacto" del saque son las de los dos videos.

## 4. La paleta

1. Correr `python3 paso_4_paleta.py <golpe>` y después `python3 ../revisar/paleta_en_video.py <golpe>`: dibuja la paleta calculada sobre los cuadros reales de **todas** las vistas (`trabajo/<golpe>/paleta-<vista>.jpg`). Mirarlas enteras.
2. Donde no coincida (casi siempre con la goma de canto y en el latigazo), marcar a mano unas pocas posiciones en `MARCAS` y repetir. En el revés hicieron falta 35.
3. Está bien si el error típico queda por debajo de 0,25 radios y si el lado de la goma a la vista es el correcto.

Con otro jugador u otro agarre, probar más puntos de partida en `paso_4_paleta.py` (`semilla`) y ver que lleguen al mismo resultado. No sacar la mano del giro que da la captura: sale de la hoja y del agarre fijo.

## 5. El lazo

`python3 paso_5_lazo.py <golpe>`. Tiene que empalmar con 1 o 2 cm de diferencia como mucho y dar una velocidad de la hoja y una altura del toque creíbles para ese golpe.

Dibujar un muñeco simple al lado del video, desde las mismas cámaras, y corregir ahí antes de vestirlo.

## 6. Pasarlo a la miniatura

1. Sumar el golpe a `GESTOS` en `laboratorio/miniatura/proceso/golpes.py`: `cara` (1 si pega con el lado de derecha, -1 con el de revés), `lugar`, `antes`, `alto` si el toque queda bajo la mesa, y `postura`. Los golpes de cerca de la mesa usan todos los pies a `ANCHO` y alineados, para que enganchen entre sí; preguntarle al usuario si la postura del video es la que se usa hoy.
2. Desde esa carpeta, en este orden: `python3 componer.py <golpe>`, `python3 movimiento.py <golpe>` y `python3 armar.py <golpe>`. El personaje, la ropa y el club no se tocan.
3. Todos los tiros tienen que pasar la red y picar del otro lado. `armar.py` supone un peloteo en el que los dos repiten el mismo golpe; un saque lleva su propia pelota (`pelota_del_saque.py`).
4. Probarlo enganchado con otro golpe, en una entrada de `SECUENCIAS`: a mitad de camino entre toques la paleta tiene que estar cerca de la del otro golpe. Probar los dos sentidos: cada captura termina preparando lo que venía en su video, y si eso no es lo que sigue hay que soltarla antes (`suelta` y `espera`).
5. Sumar el nombre en `GOLPES` de `sitio/js/principal.js`, el botón en `sitio/index.html` y el golpe en la lista de `revisar.py`.

## 7. Comprobar

Las fotos quietas engañan. Antes de mostrarlo:

- **Curva de velocidad:** `python3 laboratorio/golpes/revisar/velocidad.py <golpe>` y mirar el dibujo que deja en `trabajo/`. La hoja sube una sola vez por golpe y no da latigazos entre golpe y golpe: el usuario los ve como tirones. En una variante, medir también hacia dónde va la hoja al pegar: que el de efecto suba más que el normal. Los números no alcanzan: poner las variantes una arriba de la otra, desde el costado y en las mismas fases, y ver que la silueta cambie.
- **Distancias medidas**, no miradas: `python3 laboratorio/golpes/revisar/distancias.py <golpe>`. No mide el torso: eso se mira. También avisa si el codo queda tirado para atrás en la posición de juego, un error que el usuario marcó dos veces: comparar además la foto final con la del saque aprobado. Los brazos de la miniatura son más largos y gruesos que los de una persona.
- **El brazo no llega antes que el cuerpo**, y también se mira lo que no pega: brazo libre, cabeza y pies. Los pies no se clavan al piso.
- **Vistas:** de frente, de atrás, TV e impacto, a lo largo del golpe.
- `python3 laboratorio/miniatura/revisar.py`: sin fallas en PC y en celular.
- Los golpes aprobados, idénticos byte a byte (`cmp`), salvo que el cambio sea justamente en ellos: en ese caso se guarda la versión anterior para comparar.

Los dos controles leen lo que usa la página, así que sirven para cualquier golpe sin rehacer nada. Si uno avisa, mirar primero si el aviso tiene razón: si el error es del control, se corrige el control y se vuelve a probar con los golpes aprobados y con una versión mala.

## 8. Mostrarlo y guardarlo

1. Actualizar el artifact de la prueba 2 (el link está en el LEEME) y pasarle el link al usuario.
2. Decirle qué quedó más flojo y desde qué cámara y a qué velocidad mirarlo, y cuántas marcas a mano hicieron falta. Lo que se revisó con fotos y números se dice así: el movimiento lo juzga él.
3. Actualizar `laboratorio/LEEME.md` (qué se hizo, decisiones, problemas y reglas, pendientes) y subirlo con commit en español. `git pull --rebase` antes, nunca `--force`.

## Cuándo frenar

Si una pose no se resuelve después de dos o tres intentos con los datos que hay, no seguir retocando a mano: decir qué falta ver y pedir otro video. En el juego, el saque péndulo ya se había trabado por insistir a mano. Acordado con el usuario: si un golpe se complica, se espera a filmarlo en el club.

## Mantenerlo al día

Al terminar cada golpe, corregir este skill en el mismo commit: qué hubo que cambiar para ese tipo de golpe y qué error nuevo apareció.
