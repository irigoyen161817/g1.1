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

  const respuestas = respuestasDeTematica('cat-filosofia', { correctas: 5 });
  respuestas[0].idPregunta = propuesta.body.id;
  const correccion = await enviarCorreccion(
    aplicacion,
    { tematicaId: 'cat-filosofia', respuestas },
    token
  );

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
