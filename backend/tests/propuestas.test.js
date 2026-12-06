const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { PREGUNTAS_POR_CUESTIONARIO } = require('../app');
const { crearRepositorioPreguntas } = require('../baseDatos/repositorioPreguntas');
const {
  PREGUNTA_VALIDA,
  crearAplicacionDePrueba,
  respuestasDeTematica,
  enviarCorreccion,
  enviarPropuesta,
  obtenerMetadatosPregunta,
  capturarErroresConsola,
  comprobarFalloAlGuardarPregunta,
  registrarYEntrar
} = require('./utilidades');

test('POST /api/propuestas guarda una pregunta pendiente y la atribuye al alumno', async (t) => {
  const ahora = new Date('2026-12-05T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token, usuario } = await registrarYEntrar(aplicacion);
  const respuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, token);

  assert.equal(respuesta.status, 201);
  assert.deepEqual(respuesta.body, {
    ...PREGUNTA_VALIDA,
    id: respuesta.body.id,
    estado: 'pendiente'
  });

  const fila = obtenerMetadatosPregunta(aplicacion.baseDatos, respuesta.body.id);

  assert.deepEqual(fila, {
    estado: 'pendiente',
    idUsuarioAutor: usuario.id,
    fechaCreacion: ahora.toISOString()
  });
});

test('una propuesta pendiente no se sirve ni se puede corregir', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion);
  const propuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, token);

  const cuestionario = await request(aplicacion).get('/api/preguntas?id=cat-filosofia');

  assert.equal(cuestionario.status, 200);
  assert.equal(cuestionario.body.length, PREGUNTAS_POR_CUESTIONARIO);
  assert.ok(cuestionario.body.every(({ id }) => id !== propuesta.body.id));
  assert.equal(
    crearRepositorioPreguntas(aplicacion.baseDatos)
      .obtenerPorTematica('cat-filosofia')
      .some(({ id }) => id === propuesta.body.id),
    false
  );

  const correccion = await corregirConPregunta(aplicacion, propuesta.body.id, token);

  assert.equal(correccion.status, 404);
  assert.equal(correccion.body.error, 'La pregunta solicitada no existe');
});

test('POST /api/propuestas responde 401 sin sesion', async (t) => {
  const respuesta = await enviarPropuesta(crearAplicacionDePrueba(t), PREGUNTA_VALIDA);

  assert.equal(respuesta.status, 401);
});

test('POST /api/propuestas responde 403 a un docente', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  const respuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, token);

  assert.equal(respuesta.status, 403);
});

test('POST /api/propuestas reutiliza la validacion y responde 400 con datos invalidos', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion);
  const respuesta = await enviarPropuesta(
    aplicacion,
    { ...PREGUNTA_VALIDA, opciones: ['Kant', 'kant', 'Descartes', 'Hume'] },
    token
  );

  assert.equal(respuesta.status, 400);
  assert.equal(respuesta.body.error, 'Las opciones no pueden repetirse');
});

test('POST /api/propuestas responde 404 si la tematica no existe', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion);
  const respuesta = await enviarPropuesta(
    aplicacion,
    { ...PREGUNTA_VALIDA, tematicaId: 'cat-inexistente' },
    token
  );

  assert.equal(respuesta.status, 404);
  assert.equal(respuesta.body.error, 'La tematica solicitada no existe');
});

test('POST /api/propuestas responde 500 si falla al guardar', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion);
  await comprobarFalloAlGuardarPregunta(aplicacion, 'pendiente', () =>
    enviarPropuesta(aplicacion, PREGUNTA_VALIDA, token)
  );
});

function revisarPropuesta(aplicacion, idPropuesta, cuerpo, token) {
  const peticion = request(aplicacion).patch(`/api/propuestas/${idPropuesta}`);
  return (token ? peticion.set('Authorization', `Bearer ${token}`) : peticion).send(cuerpo);
}

function listarPropuestas(aplicacion, token) {
  const peticion = request(aplicacion).get('/api/propuestas');
  return token ? peticion.set('Authorization', `Bearer ${token}`) : peticion;
}

async function corregirConPregunta(aplicacion, idPregunta, token) {
  const respuestas = respuestasDeTematica('cat-filosofia', { correctas: 5 });
  respuestas[0].idPregunta = idPregunta;
  return enviarCorreccion(aplicacion, { tematicaId: 'cat-filosofia', respuestas }, token);
}

async function prepararRevision(t, opciones) {
  const aplicacion = crearAplicacionDePrueba(t, opciones);
  const alumno = await registrarYEntrar(aplicacion);
  const docente = await registrarYEntrar(aplicacion, { rol: 'docente' });
  return { aplicacion, alumno, docente };
}

test('GET /api/propuestas lista solo las pendientes de la mas antigua a la mas reciente', async (t) => {
  let ahora;
  const { aplicacion, alumno, docente } = await prepararRevision(t, {
    obtenerAhora: () => ahora
  });
  const proponerEn = async (fecha, enunciado) => {
    ahora = new Date(fecha);
    const respuesta = await enviarPropuesta(
      aplicacion,
      { ...PREGUNTA_VALIDA, enunciado },
      alumno.token
    );
    return respuesta.body.id;
  };

  const idReciente = await proponerEn('2026-12-03T10:00:00.000Z', '¿Propuesta reciente?');
  const idAntigua = await proponerEn('2026-12-01T10:00:00.000Z', '¿Propuesta antigua?');
  const idAprobada = await proponerEn('2026-12-02T10:00:00.000Z', '¿Propuesta aprobada?');
  const idRechazada = await proponerEn('2026-12-02T11:00:00.000Z', '¿Propuesta rechazada?');
  await revisarPropuesta(aplicacion, idAprobada, { estado: 'aprobada' }, docente.token);
  await revisarPropuesta(aplicacion, idRechazada, { estado: 'rechazada' }, docente.token);

  const respuesta = await listarPropuestas(aplicacion, docente.token);

  assert.equal(respuesta.status, 200);
  assert.deepEqual(
    respuesta.body.map(({ id }) => id),
    [idAntigua, idReciente]
  );
  assert.deepEqual(respuesta.body[0], {
    id: idAntigua,
    tematicaId: 'cat-filosofia',
    tematicaNombre: 'Filosofía',
    enunciado: '¿Propuesta antigua?',
    opciones: PREGUNTA_VALIDA.opciones,
    respuestaCorrecta: PREGUNTA_VALIDA.respuestaCorrecta,
    autorNombre: alumno.usuario.nombre,
    fechaCreacion: '2026-12-01T10:00:00.000Z'
  });
});

test('GET /api/propuestas responde 401 sin sesion y 403 al alumno', async (t) => {
  const { aplicacion, alumno } = await prepararRevision(t);

  assert.equal((await listarPropuestas(aplicacion)).status, 401);
  assert.equal((await listarPropuestas(aplicacion, alumno.token)).status, 403);
});

test('PATCH /api/propuestas/:id aprueba la propuesta y se puede corregir en su tematica', async (t) => {
  const { aplicacion, alumno, docente } = await prepararRevision(t);
  const propuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, alumno.token);

  const respuesta = await revisarPropuesta(
    aplicacion,
    propuesta.body.id,
    { estado: 'aprobada' },
    docente.token
  );

  assert.equal(respuesta.status, 200);
  assert.deepEqual(respuesta.body, { id: propuesta.body.id, estado: 'aprobada' });
  assert.ok(
    crearRepositorioPreguntas(aplicacion.baseDatos)
      .obtenerPorTematica('cat-filosofia')
      .some(({ id }) => id === propuesta.body.id)
  );
  assert.equal(
    (await corregirConPregunta(aplicacion, propuesta.body.id, alumno.token)).status,
    200
  );
});

test('PATCH /api/propuestas/:id rechaza la propuesta y no se puede corregir', async (t) => {
  const { aplicacion, alumno, docente } = await prepararRevision(t);
  const propuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, alumno.token);

  const respuesta = await revisarPropuesta(
    aplicacion,
    propuesta.body.id,
    { estado: 'rechazada' },
    docente.token
  );

  assert.equal(respuesta.status, 200);
  assert.deepEqual(respuesta.body, { id: propuesta.body.id, estado: 'rechazada' });
  assert.ok(
    crearRepositorioPreguntas(aplicacion.baseDatos)
      .obtenerPorTematica('cat-filosofia')
      .every(({ id }) => id !== propuesta.body.id)
  );
  assert.equal(
    (await corregirConPregunta(aplicacion, propuesta.body.id, alumno.token)).status,
    404
  );
});

test('PATCH /api/propuestas/:id responde 400 si el estado no es valido', async (t) => {
  const { aplicacion, docente } = await prepararRevision(t);
  const respuesta = await revisarPropuesta(
    aplicacion,
    'prop-cualquiera',
    { estado: 'pendiente' },
    docente.token
  );

  assert.equal(respuesta.status, 400);
});

test('PATCH /api/propuestas/:id responde 404 si no existe o ya fue revisada', async (t) => {
  const { aplicacion, alumno, docente } = await prepararRevision(t);
  const propuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, alumno.token);
  await revisarPropuesta(aplicacion, propuesta.body.id, { estado: 'rechazada' }, docente.token);

  const inexistente = await revisarPropuesta(
    aplicacion,
    'no-existe',
    { estado: 'aprobada' },
    docente.token
  );
  const yaRevisada = await revisarPropuesta(
    aplicacion,
    propuesta.body.id,
    { estado: 'aprobada' },
    docente.token
  );

  assert.equal(inexistente.status, 404);
  assert.deepEqual(inexistente.body, { error: 'La propuesta no existe o ya fue revisada' });
  assert.equal(yaRevisada.status, 404);
});

test('PATCH /api/propuestas/:id responde 401 sin sesion y 403 al alumno', async (t) => {
  const { aplicacion, alumno } = await prepararRevision(t);
  const cuerpo = { estado: 'aprobada' };

  assert.equal((await revisarPropuesta(aplicacion, 'prop-cualquiera', cuerpo)).status, 401);
  assert.equal(
    (await revisarPropuesta(aplicacion, 'prop-cualquiera', cuerpo, alumno.token)).status,
    403
  );
});

test('GET /api/propuestas responde 500 si falla al leer las propuestas', async (t) => {
  const { aplicacion, alumno, docente } = await prepararRevision(t);
  const propuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, alumno.token);
  aplicacion.baseDatos
    .prepare("UPDATE preguntas SET opciones = 'no-es-json' WHERE id = ?")
    .run(propuesta.body.id);

  const { resultado: respuesta, errores } = await capturarErroresConsola(() =>
    listarPropuestas(aplicacion, docente.token)
  );

  assert.equal(respuesta.status, 500);
  assert.deepEqual(respuesta.body, { error: 'No se pudieron obtener las propuestas' });
  assert.equal(errores[0][0], 'Error al obtener las propuestas:');
});

test('PATCH /api/propuestas/:id responde 500 si falla al guardar la revision', async (t) => {
  const { aplicacion, alumno, docente } = await prepararRevision(t);
  const propuesta = await enviarPropuesta(aplicacion, PREGUNTA_VALIDA, alumno.token);
  aplicacion.baseDatos.exec(`
    CREATE TRIGGER provocar_fallo_revision
    BEFORE UPDATE ON preguntas
    BEGIN
      SELECT RAISE(ABORT, 'fallo provocado');
    END;
  `);

  const { resultado: respuesta, errores } = await capturarErroresConsola(() =>
    revisarPropuesta(aplicacion, propuesta.body.id, { estado: 'aprobada' }, docente.token)
  );

  assert.equal(respuesta.status, 500);
  assert.deepEqual(respuesta.body, { error: 'No se pudo revisar la propuesta' });
  assert.equal(errores[0][0], 'Error al revisar la propuesta:');
});
