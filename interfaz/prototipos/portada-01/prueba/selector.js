// Cambia de mesa sin tocar la dirección a mano. En el celular solo se ve la que sigue.
const CASOS = [['comedor', 'comedor'], ['club', 'club'], ['torneo', 'torneo'], ['vacia', 'vacía']];

export function selector(actual) {
  const n = document.createElement('nav'); n.className = 'selector';
  const sigue = (CASOS.findIndex(([c]) => c === actual) + 1) % CASOS.length;
  n.innerHTML = CASOS.map(([c, t], i) => `<a href="?prueba=${c}"${c === actual ? ' aria-current="true"' : ''}${i === sigue ? ' class="sigue"' : ''}>${t}</a>`).join('');
  document.body.append(n);
}
