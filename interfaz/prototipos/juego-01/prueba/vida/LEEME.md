# La vida entera, en las pantallas de verdad

Busca lo que se traba, se sale de la pantalla o se lee mal en situaciones que tardan años en aparecer (Selección, WTT, Europa, deudas, lesiones). Trabaja en `/tmp/vida/` (crear antes `partidas/` y `cap/`).

1. `node juntar.mjs <chico|fuerte|medio|elite|grande> <semanas>`: juega una vida solo con la API y guarda la partida de justo antes de cada situación nueva; las anota en `situaciones.jsonl`. Unas 400 semanas, 7 minutos.
2. `node decidir.mjs`: a las partidas de `cubre.json` (`{ archivo: [situaciones] }`, la menor cantidad que las cubre todas) les suma las inscripciones de esa semana. Quedan como `D-<archivo>`.
3. Con un servidor en la raíz (`python3 -m http.server 8766`): `python3 pasada.py <p|c> <archivos…>` abre cada una en PC o celular, mira laptop, perfil, club, celular y cuaderno, avanza la semana y contesta los avisos. Da una línea por partida con las fallas y deja capturas en `cap/`. Las capturas hay que mirarlas: la prueba no ve si un dato falta o confunde.
