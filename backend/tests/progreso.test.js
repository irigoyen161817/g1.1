const { test } = require('node:test');
const assert = require('node:assert/strict');
const { actualizarProgreso } = require('../logica/progreso');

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

  assert.equal(primera.rachaActual, 3);
  assert.equal(primera.mejorRacha, 3);
  assert.equal(primera.puntosTotales, 110);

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

  assert.equal(reiniciada.rachaActual, 1);
  assert.equal(reiniciada.mejorRacha, 3);
  assert.equal(reiniciada.puntosTotales, 160);
});
