const { calcularNuevaRacha } = require('./racha');
const { calcularMultiplicador, calcularPuntos } = require('./puntos');

const PROGRESO_INICIAL = {
  puntosTotales: 0,
  rachaActual: 0,
  mejorRacha: 0,
  fechaUltimaPartida: null
};

function actualizarProgreso(progreso, aciertos, ahora) {
  const racha = calcularNuevaRacha(progreso.rachaActual, progreso.fechaUltimaPartida, ahora);
  const puntosGanados = calcularPuntos(aciertos, racha);

  return {
    progreso: {
      puntosTotales: progreso.puntosTotales + puntosGanados,
      rachaActual: racha,
      mejorRacha: Math.max(progreso.mejorRacha, racha),
      fechaUltimaPartida: ahora.toISOString()
    },
    puntosGanados,
    multiplicador: calcularMultiplicador(racha)
  };
}

module.exports = { actualizarProgreso, PROGRESO_INICIAL };
