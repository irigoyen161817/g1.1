const { test } = require('node:test');
const assert = require('node:assert/strict');
const { actualizarProgreso } = require('../logica/progreso');

test('actualizarProgreso inicializa el progreso cuando aun no existe', () => {
  const resultado = actualizarProgreso(null, 5, new Date('2026-11-30T10:00:00.000Z'));

  assert.deepEqual(resultado.progreso, {
    puntosTotales: 50,
    rachaActual: 1,
    mejorRacha: 1,
    fechaUltimaPartida: new Date('2026-11-30T10:00:00.000Z')
  });
  assert.deepEqual(resultado.gamificacion, {
    racha: 1,
    puntosGanados: 50,
    multiplicador: 1,
    puntosTotales: 50
  });
});

test('actualizarProgreso acumula puntos y conserva la mejor racha', () => {
  const primera = actualizarProgreso(
    {
      puntosTotales: 50,
      rachaActual: 2,
      mejorRacha: 2,
      fechaUltimaPartida: '2026-11-29T10:00:00.000Z'
    },
    5,
    new Date('2026-11-30T10:00:00.000Z')
  );

  assert.equal(primera.progreso.rachaActual, 3);
  assert.equal(primera.progreso.mejorRacha, 3);
  assert.equal(primera.progreso.puntosTotales, 110);
  assert.deepEqual(primera.gamificacion, {
    racha: 3,
    puntosGanados: 60,
    multiplicador: 1.2,
    puntosTotales: 110
  });

  const reiniciada = actualizarProgreso(
    {
      puntosTotales: 110,
      rachaActual: 3,
      mejorRacha: 3,
      fechaUltimaPartida: '2026-11-30T10:00:00.000Z'
    },
    5,
    new Date('2026-12-02T10:00:00.000Z')
  );

  assert.equal(reiniciada.progreso.rachaActual, 1);
  assert.equal(reiniciada.progreso.mejorRacha, 3);
  assert.equal(reiniciada.progreso.puntosTotales, 160);
  assert.deepEqual(reiniciada.gamificacion, {
    racha: 1,
    puntosGanados: 50,
    multiplicador: 1,
    puntosTotales: 160
  });
});
