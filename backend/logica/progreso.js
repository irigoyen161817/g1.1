const { calcularNuevaRacha } = require('./racha');
const { calcularMultiplicador, calcularPuntos } = require('./puntos');

const PROGRESO_INICIAL = {
  puntosTotales: 0,
  rachaActual: 0,
  mejorRacha: 0,
  fechaUltimaPartida: null
};

function actualizarProgreso(progreso, aciertos, ahora) {
  const progresoActual = progreso ?? PROGRESO_INICIAL;
  const racha = calcularNuevaRacha(
    progresoActual.rachaActual,
    progresoActual.fechaUltimaPartida,
    ahora
  );
  const puntosGanados = calcularPuntos(aciertos, racha);
  const multiplicador = calcularMultiplicador(racha);
  const puntosTotales = progresoActual.puntosTotales + puntosGanados;

  return {
    progreso: {
      puntosTotales,
      rachaActual: racha,
      mejorRacha: Math.max(progresoActual.mejorRacha, racha),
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

module.exports = { actualizarProgreso };
