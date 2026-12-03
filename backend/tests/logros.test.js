const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  CATALOGO_LOGROS,
  obtenerLogrosCumplidos,
  obtenerLogrosNuevos
} = require('../logica/logros');

const ESTADISTICAS_VACIAS = {
  cuestionariosCompletados: 0,
  notaMaxima: 0,
  mejorRacha: 0,
  tematicasDisponibles: [],
  tematicasJugadas: [],
  puntosTotales: 0
};

function obtenerIdsLogros(estadisticas) {
  return obtenerLogrosCumplidos(estadisticas).map(({ id }) => id);
}

test('el catalogo contiene los seis logros definidos', () => {
  assert.deepEqual(
    CATALOGO_LOGROS.map(({ id }) => id),
    ['primer-cuestionario', 'nota-perfecta', 'racha-3', 'racha-7', 'todas-tematicas', 'puntos-500']
  );
});

test('un alumno sin partidas no tiene logros', () => {
  assert.deepEqual(obtenerLogrosCumplidos(ESTADISTICAS_VACIAS), []);
});

test('el primer cuestionario desbloquea el logro una sola vez', () => {
  const estadisticasTrasPrimeraPartida = {
    ...ESTADISTICAS_VACIAS,
    cuestionariosCompletados: 1
  };

  assert.deepEqual(obtenerIdsLogros(estadisticasTrasPrimeraPartida), ['primer-cuestionario']);
  assert.deepEqual(
    obtenerIdsLogros({ ...estadisticasTrasPrimeraPartida, cuestionariosCompletados: 2 }),
    ['primer-cuestionario']
  );
  assert.deepEqual(obtenerLogrosNuevos(ESTADISTICAS_VACIAS, estadisticasTrasPrimeraPartida), [
    CATALOGO_LOGROS[0]
  ]);
  assert.deepEqual(
    obtenerLogrosNuevos(estadisticasTrasPrimeraPartida, estadisticasTrasPrimeraPartida),
    []
  );
});

test('respeta los umbrales de racha y puntos', () => {
  const estadisticas = {
    ...ESTADISTICAS_VACIAS,
    cuestionariosCompletados: 1,
    mejorRacha: 3,
    puntosTotales: 499
  };

  assert.deepEqual(obtenerIdsLogros(estadisticas), ['primer-cuestionario', 'racha-3']);
  assert.deepEqual(obtenerIdsLogros({ ...estadisticas, puntosTotales: 500 }), [
    'primer-cuestionario',
    'racha-3',
    'puntos-500'
  ]);
});

test('una nota perfecta y una racha de siete dias desbloquean sus logros', () => {
  const estadisticas = {
    ...ESTADISTICAS_VACIAS,
    cuestionariosCompletados: 1,
    notaMaxima: 10,
    mejorRacha: 7
  };

  assert.deepEqual(obtenerIdsLogros(estadisticas), [
    'primer-cuestionario',
    'nota-perfecta',
    'racha-3',
    'racha-7'
  ]);
});

test('el logro de tematicas requiere haber jugado todas las disponibles', () => {
  const tematicasDisponibles = ['cat-filosofia', 'cat-biologia'];
  const estadisticas = {
    ...ESTADISTICAS_VACIAS,
    tematicasDisponibles,
    tematicasJugadas: ['cat-filosofia']
  };

  assert.deepEqual(obtenerIdsLogros(estadisticas), []);
  assert.deepEqual(obtenerIdsLogros({ ...estadisticas, tematicasJugadas: tematicasDisponibles }), [
    'todas-tematicas'
  ]);
});
