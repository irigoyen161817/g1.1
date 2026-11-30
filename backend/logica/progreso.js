const { calcularNuevaRacha } = require('./racha');
const { calcularMultiplicador, calcularPuntos } = require('./puntos');

function actualizarProgreso(progreso, aciertos, ahora) {
  const racha = calcularNuevaRacha(progreso.rachaActual, progreso.fechaUltimaPartida, ahora);
  const puntosGanados = calcularPuntos(aciertos, racha);

  return {
    puntosTotales: progreso.puntosTotales + puntosGanados,
    rachaActual: racha,
    mejorRacha: Math.max(progreso.mejorRacha, racha),
    fechaUltimaPartida: ahora.toISOString(),
    puntosGanados,
    multiplicador: calcularMultiplicador(racha)
  };
}

module.exports = { actualizarProgreso };
