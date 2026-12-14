// El cliente del trabajador (v0.46): la pantalla le manda un mensaje y espera la respuesta (una promesa).

export function crearMotor() {
  const trabajador = new Worker(new URL('./trabajador.js', import.meta.url), { type: 'module' });
  const esperando = new Map();
  let siguiente = 1;
  trabajador.onmessage = ({ data: { id, ok, respuesta, error } }) => {
    const { resolver, rechazar } = esperando.get(id);
    esperando.delete(id);
    if (ok) resolver(respuesta); else rechazar(new Error(error));
  };
  trabajador.onerror = (e) => { for (const { rechazar } of esperando.values()) rechazar(new Error(e.message)); esperando.clear(); };
  return {
    pedir(mensaje) {
      return new Promise((resolver, rechazar) => {
        const id = siguiente++;
        esperando.set(id, { resolver, rechazar });
        trabajador.postMessage({ id, mensaje });
      });
    },
  };
}
