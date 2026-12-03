const { test } = require('node:test');
const assert = require('node:assert/strict');
const { crearAplicacion } = require('../app');
const { crearRepositorioProgreso } = require('../baseDatos/repositorioProgreso');
const {
  respuestasDeTematica,
  enviarCorreccion,
  obtenerHistorial,
  registrarYEntrar
} = require('./utilidades');

const TEMATICA_ID = 'cat-filosofia';

function crearAplicacionDePrueba(t, opciones) {
  const aplicacion = crearAplicacion(opciones);
  t.after(() => aplicacion.cerrar());
  return aplicacion;
}

function enviarCorreccionDeTematica(
  aplicacion,
  token,
  { tematicaId = TEMATICA_ID, correctas = 0 } = {}
) {
  return enviarCorreccion(
    aplicacion,
    {
      tematicaId,
      respuestas: respuestasDeTematica(tematicaId, { correctas })
    },
    token
  );
}

async function corregir(cuerpo, t) {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  return enviarCorreccion(aplicacion, cuerpo, token);
}

test('POST /api/corregir responde 401 sin sesion iniciada', async (t) => {
  const respuestas = respuestasDeTematica(TEMATICA_ID, { correctas: 4 });
  const respuesta = await enviarCorreccion(crearAplicacionDePrueba(t), {
    tematicaId: TEMATICA_ID,
    respuestas
  });

  assert.equal(respuesta.status, 401);
});

test('POST /api/corregir responde 403 si el usuario es docente', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  const respuesta = await enviarCorreccion(
    aplicacion,
    {
      tematicaId: TEMATICA_ID,
      respuestas: respuestasDeTematica(TEMATICA_ID)
    },
    token
  );

  assert.equal(respuesta.status, 403);
});

test('POST /api/corregir calcula aciertos, fallos y nota', async (t) => {
  const respuestas = respuestasDeTematica(TEMATICA_ID, { correctas: 4 });
  const respuesta = await corregir({ tematicaId: TEMATICA_ID, respuestas }, t);

  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.body.aciertos, 4);
  assert.equal(respuesta.body.fallos, 1);
  assert.equal(respuesta.body.nota, 8);
  assert.deepEqual(
    respuesta.body.detalle.map(({ esCorrecta }) => esCorrecta),
    [true, true, true, true, false]
  );
});

test('POST /api/corregir conserva puntos y actualiza la racha por dias consecutivos', async (t) => {
  let ahora = new Date('2026-11-30T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token } = await registrarYEntrar(aplicacion);

  const primerDia = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 });
  assert.equal(primerDia.status, 200);
  assert.deepEqual(primerDia.body.gamificacion, {
    racha: 1,
    puntosGanados: 50,
    multiplicador: 1,
    puntosTotales: 50,
    logrosNuevos: [
      {
        id: 'primer-cuestionario',
        nombre: 'Primeros pasos',
        descripcion: 'Completa tu primer cuestionario'
      },
      {
        id: 'nota-perfecta',
        nombre: 'Matrícula de honor',
        descripcion: 'Saca un 10 en un cuestionario'
      }
    ]
  });

  ahora = new Date('2026-12-01T10:00:00.000Z');
  const segundoDia = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 });
  assert.equal(segundoDia.status, 200);
  assert.deepEqual(segundoDia.body.gamificacion, {
    racha: 2,
    puntosGanados: 55,
    multiplicador: 1.1,
    puntosTotales: 105,
    logrosNuevos: []
  });
});

test('POST /api/corregir suma dos partidas perfectas del mismo dia', async (t) => {
  const ahora = new Date('2026-11-30T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token } = await registrarYEntrar(aplicacion);
  const primera = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 });
  const segunda = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 });

  assert.equal(primera.body.gamificacion.puntosGanados, 50);
  assert.equal(segunda.body.gamificacion.racha, 1);
  assert.equal(segunda.body.gamificacion.puntosGanados, 50);
  assert.equal(segunda.body.gamificacion.puntosTotales, 100);
});

test('POST /api/corregir conserva mejor racha, persiste el progreso y usa la fecha inyectada', async (t) => {
  let ahora = new Date('2026-11-29T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token, usuario } = await registrarYEntrar(aplicacion);

  await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 }).expect(200);

  ahora = new Date('2026-11-30T10:00:00.000Z');
  await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 }).expect(200);

  ahora = new Date('2026-12-02T10:00:00.000Z');
  const partidaTrasDiaSaltado = await enviarCorreccionDeTematica(aplicacion, token, {
    correctas: 5
  });

  assert.equal(partidaTrasDiaSaltado.body.gamificacion.racha, 1);
  assert.equal(partidaTrasDiaSaltado.body.gamificacion.puntosTotales, 155);

  const progreso = crearRepositorioProgreso(aplicacion.baseDatos).obtener(usuario.id);

  assert.deepEqual(progreso, {
    idUsuario: usuario.id,
    puntosTotales: 155,
    rachaActual: 1,
    mejorRacha: 2,
    fechaUltimaPartida: '2026-12-02T10:00:00.000Z'
  });

  const historial = await obtenerHistorial(aplicacion, token);
  assert.equal(historial.body.historial.at(-1).fecha, '2026-12-02T10:00:00.000Z');
});

test('POST /api/corregir separa racha y puntos entre distintos alumnos', async (t) => {
  let ahora = new Date('2026-11-30T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const alumno1 = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  const alumno2 = await registrarYEntrar(aplicacion, { rol: 'alumno' });

  await enviarCorreccionDeTematica(aplicacion, alumno1.token, { correctas: 5 }).expect(200);
  await enviarCorreccionDeTematica(aplicacion, alumno2.token, { correctas: 3 }).expect(200);

  ahora = new Date('2026-12-01T10:00:00.000Z');
  const segundoDiaAlumno1 = await enviarCorreccionDeTematica(aplicacion, alumno1.token, {
    correctas: 5
  });

  assert.equal(segundoDiaAlumno1.status, 200);
  assert.deepEqual(segundoDiaAlumno1.body.gamificacion, {
    racha: 2,
    puntosGanados: 55,
    multiplicador: 1.1,
    puntosTotales: 105,
    logrosNuevos: []
  });

  const progresoAlumno2 = crearRepositorioProgreso(aplicacion.baseDatos).obtener(
    alumno2.usuario.id
  );
  assert.equal(progresoAlumno2.rachaActual, 1);
  assert.equal(progresoAlumno2.puntosTotales, 30);
});

test('POST /api/corregir actualiza la racha con una partida suspendida', async (t) => {
  const ahora = new Date('2026-11-30T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token, usuario } = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  const respuesta = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 0 });

  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.body.gamificacion.racha, 1);
  assert.equal(respuesta.body.gamificacion.puntosGanados, 0);

  const progreso = crearRepositorioProgreso(aplicacion.baseDatos).obtener(usuario.id);

  assert.equal(progreso.rachaActual, 1);
  assert.equal(progreso.fechaUltimaPartida, ahora.toISOString());
});

test('POST /api/corregir usa el dia local de Madrid cerca de medianoche', async (t) => {
  let ahora = new Date('2026-11-30T23:30:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token } = await registrarYEntrar(aplicacion);

  await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 }).expect(200);

  ahora = new Date('2026-12-01T10:00:00.000Z');
  const respuesta = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 });

  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.body.gamificacion.racha, 1);
  assert.equal(respuesta.body.gamificacion.puntosTotales, 100);
});

test('POST /api/corregir revierte el progreso si falla al guardar el historial', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token, usuario } = await registrarYEntrar(aplicacion);
  aplicacion.baseDatos.exec(`
    CREATE TRIGGER provocar_fallo_historial
    BEFORE INSERT ON historial
    BEGIN
      SELECT RAISE(ABORT, 'fallo provocado');
    END;
  `);
  const respuesta = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 });

  assert.equal(respuesta.status, 500);
  assert.deepEqual(respuesta.body, {
    error: 'No se pudo guardar la correccion'
  });
  assert.equal(crearRepositorioProgreso(aplicacion.baseDatos).obtener(usuario.id), null);
  assert.equal(
    aplicacion.baseDatos.prepare('SELECT COUNT(*) AS total FROM historial').get().total,
    0
  );
});

test('POST /api/corregir responde 500 si obtenerAhora devuelve una fecha invalida', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t, {
    obtenerAhora: () => new Date('fecha invalida')
  });
  const { token } = await registrarYEntrar(aplicacion);
  const respuesta = await enviarCorreccionDeTematica(aplicacion, token, { correctas: 5 });

  assert.equal(respuesta.status, 500);
  assert.deepEqual(respuesta.body, {
    error: 'No se pudo guardar la correccion'
  });
});

test('POST /api/corregir responde 400 si el cuerpo es invalido', async (t) => {
  const sinTematica = await corregir({ respuestas: [] }, t);
  const sinRespuestas = await corregir({ tematicaId: TEMATICA_ID }, t);
  const respuestaNula = await corregir(
    {
      tematicaId: TEMATICA_ID,
      respuestas: [null, ...respuestasDeTematica(TEMATICA_ID).slice(1)]
    },
    t
  );

  assert.equal(sinTematica.status, 400);
  assert.equal(sinRespuestas.status, 400);
  assert.equal(respuestaNula.status, 400);
  assert.equal(sinTematica.body.error, 'El cuerpo de la peticion es invalido');
});

test('POST /api/corregir responde 400 si el numero de respuestas no coincide', async (t) => {
  const respuestas = respuestasDeTematica(TEMATICA_ID).slice(0, 4);
  const respuesta = await corregir({ tematicaId: TEMATICA_ID, respuestas }, t);

  assert.equal(respuesta.status, 400);
  assert.equal(respuesta.body.error, 'Se esperaban 5 respuestas y se han recibido 4');
});

test('POST /api/corregir responde 400 si hay preguntas duplicadas', async (t) => {
  const respuestas = respuestasDeTematica(TEMATICA_ID);
  respuestas[1] = { ...respuestas[0] };
  const respuesta = await corregir({ tematicaId: TEMATICA_ID, respuestas }, t);

  assert.equal(respuesta.status, 400);
  assert.equal(respuesta.body.error, 'Las respuestas contienen preguntas duplicadas');
});

test('POST /api/corregir responde 400 si un indice no es un entero entre 0 y 3', async (t) => {
  for (const indiceInvalido of [4, -1, 1.5, '1']) {
    const respuestas = respuestasDeTematica(TEMATICA_ID);
    respuestas[0].indiceRespuesta = indiceInvalido;
    const respuesta = await corregir({ tematicaId: TEMATICA_ID, respuestas }, t);

    assert.equal(respuesta.status, 400, `indice ${JSON.stringify(indiceInvalido)}`);
  }
});

test('POST /api/corregir responde 404 si la tematica no existe', async (t) => {
  const respuestas = respuestasDeTematica(TEMATICA_ID);
  const respuesta = await corregir({ tematicaId: 'cat-inexistente', respuestas }, t);

  assert.equal(respuesta.status, 404);
  assert.equal(respuesta.body.error, 'La tematica solicitada no existe');
});

test('POST /api/corregir responde 404 si una pregunta no existe', async (t) => {
  const respuestas = respuestasDeTematica(TEMATICA_ID);
  respuestas[0].idPregunta = 'preg-inexistente';
  const respuesta = await corregir({ tematicaId: TEMATICA_ID, respuestas }, t);

  assert.equal(respuesta.status, 404);
  assert.equal(respuesta.body.error, 'La pregunta solicitada no existe');
});
