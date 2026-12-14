// Números de las pantallas (v0.46): cuándo una cosa se marca como aviso y cómo se nombran los meses. Se editan sin tocar
// ni la lógica del motor ni el dibujo.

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

// Qué acciones de la ficha del alumno hay y qué ejercicios muestra la evolución (los atributos que más se miran).
export const ATRIBUTOS_DE_EVOLUCION = ['derecha', 'reves', 'saque', 'resistencia'];

// Cuánto cumple el alumno el plan del time-out (0 a 1) y cómo se lee: [hasta, texto].
export const LECTURA_DEL_PLAN = [[0.4, 'Baja'], [0.7, 'Regular'], [1.01, 'Buena']];

// Desde qué edad se le puede pasar un video y mandar a kinesiología (los mismos números del motor: ver semanaDelEntrenador.js).
export const EDAD_MINIMA_DE_VIDEO = 14;
