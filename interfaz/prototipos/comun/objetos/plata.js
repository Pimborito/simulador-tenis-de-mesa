/** Un monto en pesos como lo escribe la API, sin signo: "$ 186.509". */
export const pesos = (n) => `$ ${Math.round(Math.abs(n)).toLocaleString('es-AR')}`;
