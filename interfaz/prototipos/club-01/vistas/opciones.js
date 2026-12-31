// Una fila de botones para elegir una cosa, con su título arriba. La usan las pestañas del club propio.

/** @param {Array<{ accion: string, puesto: boolean, texto: string, abajo?: string }>} lista  @param {string} [clase] cómo se acomodan (`en-fila`, `en-tres`, `en-cuatro`) */
export const opciones = (titulo, lista, clase = '') => `${titulo ? `<p class="que-elijo">${titulo}</p>` : ''}<div class="para-elegir ${clase}">${lista.map(({ accion, puesto, texto, abajo }) => `<button data-a="${accion}" aria-pressed="${puesto}">${texto}${abajo ? `<small>${abajo}</small>` : ''}</button>`).join('')}</div>`;
