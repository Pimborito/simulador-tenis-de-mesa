# La repisa de los retratos

La pareja, los hijos y la casa, del jugador y del entrenador: la repisa del living con un cuadro para cada uno. Se entra desde el portarretratos de la habitación o de la oficina y desde el menú («Mi familia»); las dos entradas aparecen solo con pareja o hijos.

- Arriba va la pareja; al lado, la ecografía si hay un hijo en camino y, si no, un trofeo. Abajo, los hijos. Cada cuadro dice cómo está cada uno; los menores de 6 van con un dibujo hecho por ellos.
- La casa es un papel aparte, clavado en la pared: dice si los chicos entran y si hay un arreglo pendiente, y deja sumar un lugar o pagar el arreglo. Comprar o vender la casa sigue en Mis ahorros.
- El tiempo con ellos: el jugador lo anota en su semana (el cuaderno) y el entrenador lo decide acá, con una acción.
- `datos.js`: de la API (`familia` y `bienes`) a lo que se ve. La cara de cada uno sale de su `aspecto`; mientras el motor no lo mande, va una silueta con su inicial (pedido anotado en `registro/cambios-interfaz-claude.md`).
- `vistas/`: la pared (`repisa.js`), los cuadros (`cuadro.js`) y el papel de cada cosa (`papeles.js`). `pantalla.js`: las dos pantallas, una por etapa.
- `estilos/`: `repisa.css`, dónde cae cada cosa en la foto parada y en la apaisada; `papeles.css`.
- `taller/`: `repisa.py` (la pared, los marcos, los adornos y la chinche, en 3D) y `dibujos.py` (los dibujos de los chicos y la ecografía).
- `index.html` y `prueba/`: la pantalla suelta con sus casos (`?caso=novios`, `?etapa=entrenador`).
