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
  const multiplicador = calcularMultiplicador(racha);
  const puntosTotales = progreso.puntosTotales + puntosGanados;

  return {
    progreso: {
      puntosTotales,
      rachaActual: racha,
      mejorRacha: Math.max(progreso.mejorRacha, racha),
      fechaUltimaPartida: ahora.toISOString()
    },
    gamificacion: {
      racha,
      puntosGanados,
      multiplicador,
      puntosTotales
    }
  };
}

module.exports = { actualizarProgreso, PROGRESO_INICIAL };
