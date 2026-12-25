// Lo común a los textos que escribe el motor (consejos, planes y propuestas): completar las variables y que concuerden con la persona.

/** Completa las variables `{nombre}` de un texto (la que falta queda vacía). */
export const llenar = (texto, vars) => texto.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

/** Como `llenar`, y con mayúscula al empezar cada oración: para los textos que pueden arrancar con una variable. */
export const llenarOraciones = (texto, vars) => llenar(texto, vars).replace(/^./, (l) => l.toUpperCase()).replace(/\. ([a-záéíóú])/g, (_, l) => `. ${l.toUpperCase()}`);

export const minuscula = (texto) => texto.charAt(0).toLowerCase() + texto.slice(1);
export const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Las variables que concuerdan con una persona: {o} (cansado, cansada), {lo} (lo, la) y {el} (él, ella). */
export const concordancia = ({ sexo }) => (sexo === 'f' ? { o: 'a', lo: 'la', el: 'ella' } : { o: 'o', lo: 'lo', el: 'él' });

/** Las variables que concuerdan con varias personas: {los} (los, las) y {ellos} (ellos, ellas). */
export const concordanciaDeVarios = (personas) => (personas.every((p) => p.sexo === 'f') ? { los: 'las', ellos: 'ellas' } : { los: 'los', ellos: 'ellos' });
