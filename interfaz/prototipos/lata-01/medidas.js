// Dónde está cada hoja en las fotos del escritorio, de 0 a 1: arriba izquierda, arriba derecha, abajo derecha y abajo izquierda.
// Lo escribe `taller/lata.py`: si se cambia una foto y no el encuadre, no hay que tocar nada.

export const MEDIDAS = {
  pc: {
    hojaI: [[0.4371, 0.1551], [0.634, 0.1641], [0.6326, 0.6338], [0.4241, 0.6238]],
    hojaD: [[0.6817, 0.1662], [0.8792, 0.1752], [0.8921, 0.6463], [0.6831, 0.6362]],
    pagare: [[0.7814, 0.7475], [0.9528, 0.7222], [0.9721, 0.9001], [0.7972, 0.9265]],
  },
  celular: {
    hojaI: [[0.1168, 0.4667], [0.4655, 0.4716], [0.4476, 0.73], [0.0821, 0.7245]],
    hojaD: [[0.55, 0.4728], [0.8996, 0.4778], [0.9025, 0.7368], [0.5361, 0.7313]],
    pagare: [[0.4698, 0.7907], [0.8477, 0.7793], [0.8695, 0.9002], [0.4836, 0.9122]],
  },
};
