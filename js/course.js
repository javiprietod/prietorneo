// La Faisanera Golf (Palazuelos de Eresma, Segovia). Fuente: docs/campo-la-faisanera.md
// Club publica una sola columna de hándicap de hoyo: se usa para hombres y mujeres.

export const COURSE = {
  name: 'La Faisanera Golf',
  par: [5, 3, 4, 3, 4, 5, 3, 4, 4, 3, 4, 3, 5, 4, 5, 4, 3, 5],
  si: [8, 18, 4, 14, 2, 10, 12, 6, 16, 13, 1, 17, 7, 3, 15, 9, 11, 5],
  meters: {
    M: [492, 126, 363, 149, 388, 470, 179, 363, 268, 160, 407, 126, 487, 401, 494, 365, 144, 443],
    F: [423, 97, 312, 101, 342, 425, 145, 316, 227, 115, 358, 110, 434, 357, 443, 321, 113, 395],
  },
  tees: {
    M: { name: 'Amarillas', color: '#e8c547', cr: 69.8, slope: 120 },
    F: { name: 'Rojas', color: '#c8432f', cr: 71.2, slope: 128 },
  },
  holeImage: (n) => `https://lafaisaneragolf.es/wp-content/uploads/2026/09/golf-_HOYO-${n}-768x1075.jpg`,
};

export const TOTAL_PAR = COURSE.par.reduce((a, b) => a + b, 0);
