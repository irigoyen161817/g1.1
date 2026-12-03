const { test } = require('node:test');
const assert = require('node:assert/strict');
const { crearAplicacion } = require('../app');
const {
  respuestasDeTematica,
  enviarCorreccion,
  obtenerHistorial,
  registrarYEntrar
} = require('./utilidades');

const TEMATICA_ID = 'cat-filosofia';

test('GET /api/historial responde 401 sin sesion', async () => {
  const respuesta = await obtenerHistorial(crearAplicacion());

  assert.equal(respuesta.status, 401);
});

test('GET /api/historial responde 403 si el usuario es docente', async () => {
  const aplicacion = crearAplicacion();
  const { token } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  const respuesta = await obtenerHistorial(aplicacion, token);

  assert.equal(respuesta.status, 403);
});

test('GET /api/historial de un alumno nuevo llega vacio', async () => {
  const aplicacion = crearAplicacion();
  const { token } = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  const respuesta = await obtenerHistorial(aplicacion, token);

  assert.equal(respuesta.status, 200);
  assert.deepEqual(respuesta.body, { historial: [], estadisticas: [] });
});

test('GET /api/historial registra las partidas y calcula las estadisticas', async () => {
  const aplicacion = crearAplicacion();
  const { token } = await registrarYEntrar(aplicacion, { rol: 'alumno' });

  for (const correctas of [5, 2]) {
    await enviarCorreccion(
      aplicacion,
      {
        tematicaId: TEMATICA_ID,
        respuestas: respuestasDeTematica(TEMATICA_ID, { correctas })
      },
      token
    ).expect(200);
  }

  const respuesta = await obtenerHistorial(aplicacion, token);

  assert.equal(respuesta.status, 200);
  assert.deepEqual(
    respuesta.body.historial.map(({ id, aciertos, total, nota }) => ({
      id,
      aciertos,
      total,
      nota
    })),
    [
      { id: 'hist-1', aciertos: 5, total: 5, nota: 10 },
      { id: 'hist-2', aciertos: 2, total: 5, nota: 4 }
    ]
  );
  assert.deepEqual(respuesta.body.estadisticas, [
    { tematicaId: TEMATICA_ID, tematicaNombre: 'Filosofía', totalTests: 2, notaMedia: 7 }
  ]);
});

test('GET /api/historial aisla las partidas por alumno y oculta las antiguas sin usuario', async () => {
  const aplicacion = crearAplicacion();
  const alumnoA = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  const alumnoB = await registrarYEntrar(aplicacion, { rol: 'alumno' });

  // Partida heredada sin id_usuario (anterior a la migracion): ningun alumno debe verla
  aplicacion.baseDatos
    .prepare(
      `INSERT INTO historial (id, fecha, id_tematica, nombre_tematica, aciertos, total, nota, id_usuario)
       VALUES ('hist-0', '2026-01-01T00:00:00.000Z', ?, 'Filosofía', 5, 5, 10, NULL)`
    )
    .run(TEMATICA_ID);

  await enviarCorreccion(
    aplicacion,
    {
      tematicaId: TEMATICA_ID,
      respuestas: respuestasDeTematica(TEMATICA_ID, { correctas: 4 })
    },
    alumnoA.token
  ).expect(200);

  await enviarCorreccion(
    aplicacion,
    {
      tematicaId: 'cat-lengua',
      respuestas: respuestasDeTematica('cat-lengua', { correctas: 2 })
    },
    alumnoB.token
  ).expect(200);

  const historialA = await obtenerHistorial(aplicacion, alumnoA.token);
  const historialB = await obtenerHistorial(aplicacion, alumnoB.token);

  assert.equal(historialA.status, 200);
  assert.equal(historialA.body.historial.length, 1);
  assert.equal(historialA.body.historial[0].tematicaId, TEMATICA_ID);

  assert.equal(historialB.status, 200);
  assert.equal(historialB.body.historial.length, 1);
  assert.equal(historialB.body.historial[0].tematicaId, 'cat-lengua');
});

test('GET /api/historial no comparte partidas entre aplicaciones', async () => {
  const cuerpo = {
    tematicaId: 'cat-lengua',
    respuestas: respuestasDeTematica('cat-lengua', { correctas: 3 })
  };

  for (const aplicacion of [crearAplicacion(), crearAplicacion()]) {
    const { token } = await registrarYEntrar(aplicacion, { rol: 'alumno' });
    await enviarCorreccion(aplicacion, cuerpo, token).expect(200);
    const respuesta = await obtenerHistorial(aplicacion, token);

    assert.equal(respuesta.body.historial.length, 1);
    assert.equal(respuesta.body.historial[0].id, 'hist-1');
  }
});
