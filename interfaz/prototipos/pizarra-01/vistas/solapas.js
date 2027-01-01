// Las hojas de la pizarra. El punto rojo avisa que en la escuelita hay algo para mirar.

const HOJAS = { alumnos: 'Mis alumnos', escuelita: 'La escuelita', chicos: 'Ver chicos' };

export const solapas = (elegida, avisa) => `<nav class="solapas">${Object.entries(HOJAS).map(([clave, nombre]) => `<button data-a="hoja:${clave}" aria-pressed="${clave === elegida}"${clave === 'escuelita' && avisa ? ' class="avisa"' : ''}>${nombre}</button>`).join('')}</nav>`;
