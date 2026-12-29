# Planilla 01: la semana del entrenador

Una tablilla con broche. Hoja "La semana": una fila por alumno y una columna por cosa (pedido, charla, psicólogo, video, kinesio); abajo, lo del entrenador (redes, curso, vacaciones y lo que ya tiene ocupado); pegada, la nota del principal (sus consejos al ayudante o, de principal, la propuesta, que además aparece en lápiz en la grilla). Hoja "Torneos": a cuáles de la semana acompaña y los que vienen.

- Reutiliza: el cartón de "Mis torneos", la madera, las fotos de cada alumno y los datos de la pizarra (`pizarra-01/datos.js`). El broche está dibujado en la hoja de estilo.
- Pasar la semana (`avance.js`): botón abajo a la derecha, la hoja se levanta y queda el balance (`balance.js` y `vistas/balance.js`): títulos, lo que se hizo con las acciones, estrés, plata y lo que entrenó cada alumno, con los números que subieron. Al seguir, los avisos con los papeles de `comun/avisos/`, y la semana nueva. Los avisos de alumnos se completan con sus nombres.
- "Hasta que pase algo" (`saltar.js`, `avance.js` y `vistas/saltar.js`): junto a "Avanzar la semana", con el engranaje para elegir qué frena (competencia importante, cualquier otra, pedidos, alumno estresado y el máximo de 4, 8 o 12 semanas), con el mismo papel que el del jugador. Siempre frenan los demás avisos, la falta de plata la primera vez y el estrés al llegar a rojo. Mientras pasan, un renglón por semana y "Frenar acá"; al final, un balance de todas con el motivo por el que frenó. La primera semana usa lo marcado; las siguientes no usan acciones ni van a competencias.
- Falta: cómo le fue a cada alumno en cada torneo (el motor ya lo da, en la pantalla `torneosDeAlumnos`; primero va el borrador).
- Probar: `python3 -m http.server 8766` en la raíz y `python3 prueba/prueba.py [carpeta]`; suelta, con sus casos, en `index.html`.
- El trabajador de prueba es el de la pizarra (`pizarra-01/prueba/alumnos.js`).
