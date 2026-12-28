// Números de las vistas de la API (v0.46; en api/vistas desde v0.49): cuándo una cosa se marca como aviso y cómo se nombran los meses. Se editan sin tocar
// ni la lógica del motor ni los datos que arma la API.

// Desde qué valor un alumno "necesita algo" (estrés alto, ánimo bajo) y desde cuál es urgente.
export const AVISOS_DE_ALUMNOS = {
  estresAlto: 60, estresUrgente: 75,
  animoBajo: 35,
};

// Los 12 meses, para mostrar la fecha de la semana (el año tiene 52 semanas y empieza en enero).
export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

// Cuántos alumnos se ven en el plantel antes del enlace "Ver los otros" (en el boceto: 6 en PC y 3 en celular).
export const PLANTEL = { visiblesEnPc: 6, visiblesEnCelular: 3 };

export const DIAS_DE_LA_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Cómo se agrupan en la ficha del alumno los 12 atributos del motor (cada uno trae su `categoria` en data/atributos.js).
export const GRUPOS_DE_ATRIBUTOS = [['tecnico', 'Técnica'], ['fisico', 'Físico'], ['mental', 'Mental']];

// Cuánto cumple el alumno el plan del time-out (0 a 1) y cómo se lee: [hasta, texto].
export const LECTURA_DEL_PLAN = [[0.4, 'Baja'], [0.7, 'Regular'], [1.01, 'Buena']];

// Desde qué edad se le puede pasar un video y mandar a kinesiología (los mismos números del motor: ver semanaDelEntrenador.js).
export const EDAD_MINIMA_DE_VIDEO = 14;

// Torneos (v0.48): cuántas de las próximas competencias se listan en "Más adelante" (una por tipo de evento).
export const TORNEOS = { proximas: 3 };

/** Por qué no se puede hacer algo con un alumno (ficha del entrenador). */
export const MOTIVOS_DE_NO_HACER = { sinAcciones: 'Sin acciones esta semana', edad: (edad) => `Es desde los ${edad} años` };
