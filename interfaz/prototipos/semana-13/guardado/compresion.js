// Compresión gzip con lo que trae el navegador (CompressionStream), también disponible en Node para las pruebas.

const codificador = new TextEncoder();
const decodificador = new TextDecoder();

async function pasarPor(flujo, bytes) {
  const respuesta = new Response(new Blob([bytes]).stream().pipeThrough(flujo));
  return new Uint8Array(await respuesta.arrayBuffer());
}

/** Los bytes de un texto, comprimidos con gzip. */
export function comprimir(texto) {
  return pasarPor(new CompressionStream('gzip'), codificador.encode(texto));
}

/** El texto de unos bytes gzip. */
export async function descomprimir(bytes) {
  return decodificador.decode(await pasarPor(new DecompressionStream('gzip'), bytes));
}

/** true si los bytes empiezan con la marca de gzip. */
export function esGzip(bytes) {
  return bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

export const aBytes = (texto) => codificador.encode(texto);
export const aTexto = (bytes) => decodificador.decode(bytes);
