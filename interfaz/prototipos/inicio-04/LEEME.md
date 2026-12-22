# Una Vida de Mesa · Inicio 04
Prototipo externo de navegación. Base del repositorio Pimborito/Simulador-tenis-de-mesa en ba6fc010aab70635753a7d19b97378b32684f1b6, motor 0.66.2. Habitación 01 con encuadre adaptado al espacio disponible. La habitación y sus recuerdos son ilustrativos. El modelo ya viene preparado en jugador.gz.
 
Abrir Inicio-04.html en Chrome con WebGL 2. La prueba comienza siempre con Nico (semilla 1, zona Berazategui, adolescente, familia media) y una agenda de ejemplo. Elegir un día para editar. Los iconos resumen la primera actividad opcional programada. Abrir el día muestra las tres franjas. Los partidos se simulan. El resumen compara estados semanales. Esta prueba no incluye la carrera completa.
 
La ranura manual habitacion-demo-04 usa IndexedDB y depende del navegador y del origen. Para retomar, abrir el ícono de guardado y elegir Cargar partida. El autoguardado se desactiva. No cargar partidas del juego publicado.
 
Para reconstruir con Node 24, Python 3 y Linux, desde la raíz de esta copia ejecutar:
 
```
npm install --no-save --ignore-scripts=false three@0.180.0 esbuild@0.25.5
cd interfaz/inicio
python3 build.py
```
 
El empaquetado incluye el trabajador de la API en el HTML. No hace falta servidor para jugar. Para repetir las comprobaciones, instalar Playwright para Python y pasar la ruta local de Chromium mediante la variable CHROMIUM antes de ejecutar flow.py.

La partida de ejemplo usa la versión de la API incluida en Inicio 01. La pantalla de inicio y el perfil muestran un alias visual según el clubId de la sesión. Para tmr el nombre completo es Club Deportivo Berazategui y su forma breve es Deportivo Berazategui. También hay gráficos para gtm y studio. El motor y las partidas conservan sus nombres originales. Otros textos del motor pueden mostrarlos.

La brisa afecta las hojas de la ventana y las motas de polvo. El sol y la luz de la ventana varían suavemente. El movimiento se detiene al abrir un diálogo, al ocultar la pestaña o al activar movimiento reducido en el sistema. Se puede girar la escena y acercarse con doble toque o con la rueda.

Inicio 03 incorpora gestos.js. La división del cuerpo depende del orden de los vértices de jugador.gz de Habitación 01. Al reemplazar la malla se deben actualizar los límites del torso y la cabeza. Los codos siguen el movimiento de las manos y el celular. El movimiento incluye una mirada a la ventana y cambios de luz. Para probar las tres zonas y el movimiento reducido se puede ejecutar ambiente.py desde interfaz/inicio.

Inicio 04 mantiene gestos.js de Inicio 03. Para activar u ocultar el contador, abrí el menú y tocá la última opción. El valor es el promedio por segundo de fotogramas que la aplicación envía a WebGL durante la animación. El contador se reinicia al reanudar. No mide la presentación física del panel. Con movimiento reducido el reposo es estático.

El visor espera al cuadro anterior si la GPU sigue ocupada. Se adapta la resolución de la escena tras dos intervalos por debajo de 48 FPS y se recupera en pasos más lentos tras seis intervalos de al menos 57 FPS. Los controles y textos mantienen su resolución. Las piezas estáticas comparten una malla. Los bordes redondeados y objetos pequeños usan menos triángulos.

Para medir en Chromium con renderizado por software, ejecutá python3 rendimiento.py Inicio-04.html. video.py genera una muestra a 60 cuadros por segundo con reloj controlado y FFmpeg. Se genera cuadro a cuadro independientemente del rendimiento en vivo.

## Fuentes compartidas
Esta carpeta conserva Inicio 04 por separado: Semana 13 hereda parte de la habitación pero no reemplaza este prototipo original. `api/`, `engine/`, `data/` y `guardado/` son una instantánea histórica para reproducirlo, no el contrato actual. Los recursos se mantienen separados del HTML generado.
