# Partido jugable (prueba)

Jugar un partido **en el cuaderno**, suelto del juego: cada golpe se dibuja con lápiz sobre la mesa vista de arriba. No cambia nada del juego ni se publica con él. La otra manera que se probó, la mesa en perspectiva, se descartó el 26/12/2026 (está en la historia de git); de esa prueba había quedado leer el saque, que Román sacó el 29/12/2026 (muy fácil y no aportaba).

- **El partido** es el del motor (`js/partido.js`): dos jugadores parejos inventados, al mejor de 5. Contestar rehace el partido con la misma semilla, como `api/enVivo.js`. Se ofrecen todos los golpes que el motor deja hacer con cada pelota (`CUANDO_SE_PUEDE` de `data/golpes.js`).
- **El orden** lo lleva `js/juego.js`, que no sabe dibujar; `js/cuaderno/` es la vista.
- **Los golpes** (`cuaderno/golpes.js`) van en tres columnas por lo que se busca —atacar, seguir, aguantar; los saques, por el largo— y cada uno con la pelota dibujada de costado. Las pistas de la lectura táctica (`lectura.js`) también se dibujan: tachado, tilde y ojo.
- **Lo que dijo el profe** queda señalado con su lápiz azul: el golpe subrayado o el lado rodeado (`loQueMarca` de `profe.js`), antes del partido, entre sets y en el minuto. Cómo salió del minuto se ve en la foto de Nico mientras dura.
- **La página de dibujos** (botón "?", `cuaderno/ayuda.js`) dice qué significa cada golpe y cada marca, con los mismos dibujos del cuaderno; mientras está abierta el partido espera.
- **Cómo se llega** a cada pelota (`llegada.js`) se ve en el dibujo y no se escribe: cuánto se estira el brazo, y rayas y gotas cuando llega exigido. Cuenta lo buena que es la pelota y lo que hay que correr hasta ella. Después de pegarle, cada uno vuelve hasta donde le da el tiempo, que es donde lo encuentra la próxima. La presión que cada uno viene juntando en el punto (`engine/partido/aprieto.js`) son vueltas de lápiz naranja a su alrededor, de una a tres. El riesgo de cada golpe, de una a cinco marcas, sale de todo eso.
- **Los puntos que se juegan solos** (`ritmo.js`) se ven rápido, normal o lento; en lento dice cada golpe. La velocidad queda guardada en el navegador.
- **El minuto** es el del motor (`engine/partido/minuto.js`): lo pide el profe, con el carácter y lo bueno que se eligió en el menú. Arrancando en el quinto set nadie lo gastó, y si lo pide antes de los ocho iguales se empieza a decidir desde ahí. Nico llega nervioso a un partido y tranquilo al siguiente, para comparar.
- **El profe** (`profe.js`) escribe además antes del partido y entre sets. Qué ve antes del partido y cómo recibir el saque que más repiten sale de `engine/carrera/consejos.js`; el lado que más le cuesta al rival sale de lo que se vio en esta prueba, y en el motor no existe como consejo entre sets.
- **Una hoja por set** (`cuaderno/hojas.js`, `giro.js`) con la diferencia punto a punto y dónde se definió (`momentos.js`), y una final con el partido entero.
- **Lo tenso** (`momentos.js`, `cuaderno/camara.js`, `fondo` de `sonido.js`) va por escalones: desde los 8 iguales, desde los 9 iguales o con un punto de set, y con el partido en juego. En el último el lápiz se frena antes de mostrar si entró, también en golpes que entran, para que no se sepa antes.
- **Sin sonido** (Román, 29/12/2026): por ahora el juego va sin sonido. Las grabaciones que había elegido están en la historia de git (hasta el commit anterior a sacarlas).
- Reusa sin tocarlos la geometría de `interfaz/prototipos/partido-01/lugar.js`, la hoja que gira de `comun/libro/`, las caras y el cuaderno. `preparar/` rehace `imagenes/`.

Armarla en una carpeta que se abre sola: `node armar.mjs <carpeta>`. Probarla en el navegador: `python3 -I probar.py <carpeta> <fotos>` (con `principio` juega un partido entero; las otras opciones están al principio del archivo).

## Cuánto pesa elegir

`node medir.mjs [partidos] [carácter del profe] [bueno|flojo]` juega los mismos partidos con distintas formas de elegir y dice cuánto gana cada una (100 partidos: ~4 min).
