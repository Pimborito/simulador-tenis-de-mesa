# Recorrido 01: avanzar la semana dentro del cuaderno

Prototipo de Claude (23/12/2026), con la idea de Román: las barras de los atributos se llenan con cada entrenamiento y, al llenarse, cambian de número. **Falta que Román lo apruebe.** Reemplaza la presentación de Semana 13, que no se había aprobado.

Se abre en https://pimborito.github.io/simulador-tenis-de-mesa/interfaz/prototipos/recorrido-01/ (o con un servidor en la raíz del repo). Usa la API actual, sin copia del motor.

## Qué pasa al avanzar

1. Los siete días se tachan uno por uno. Los comunes pasan rápido.
2. El día de entrenamiento recibe su sello (malo, normal, inspirado) y se llenan las barras de lo que trabajó. En naranja, lo ganado en la semana; en azul, lo que se movió por otra cosa.
3. Hasta dos fotos de actividades se pegan en la hoja. Las competencias muestran su planilla, partido por partido, y quedan enganchadas (se vuelven a abrir tocándolas).
4. El balance: lo que cambió aparte, cómo queda el jugador y la plata.
5. Los avisos del motor, que llegan siempre con la semana ya jugada, cada uno con su papel: certificado, carta, mensaje, folleto, circular, hoja de fin de año, formulario.

Tocar el cuaderno adelanta el paso, "Ver todo" va al final y "Siempre rápido" acorta todo. Una semana común dura unos 11 segundos y una con torneo, unos 16.

"Hasta que pase algo" saltea semanas (hasta 12) y para cuando hay un aviso, se jugó una competencia o se puede anotar a un torneo; el balance suma todas.

## Lo que completa la prueba

El valor con decimales de cada atributo lo da el trabajador de la prueba (`valoresDeAtributos`), hasta que la API mande el progreso (pedido al motor del 23/12/2026).

## Archivos

| Archivo | Qué hace |
|---|---|
| `principal.js` | Qué hace cada botón y el orden: jugar, mostrar, avisos |
| `datos.js` | Juega la semana y junta lo que se cuenta |
| `recorrido.js` | La coreografía: qué se mueve, en qué orden y cuánto dura (`DURA`) |
| `ritmo.js` | Las esperas que se adelantan, se saltean o se acortan |
| `vistas/` | La semana, el balance y lo que se pega (los avisos y la planilla están en `../comun/avisos/`) |
| `estilos/` | Una hoja por parte |
| `taller/cuaderno.py` | El cuaderno en Blender; usa las piezas de `placard-01/taller/` y `lata-01/taller/` |
| `prueba/` | Casos, partidas (`armar.mjs` las rehace) y `prueba.py` |

Las figuritas y las fotos son las láminas de Semana 13 (GPT), a través de `../cuaderno-01/dibujos.js`. Si se cambia una imagen del cuaderno, las hojas tienen que quedar en el mismo lugar (`estilos/cuaderno.css`).
