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

function insertarPropuesta(
  aplicacion,
  {
    id,
    tematicaId = 'cat-filosofia',
    autorId,
    enunciado = `Propuesta de prueba ${id}`,
    fechaCreacion = '2026-12-01T10:00:00.000Z',
    estado = 'pendiente'
  }
) {
  aplicacion.baseDatos
    .prepare(
      `
    INSERT INTO preguntas (
      id, id_tematica, enunciado, opciones, respuesta_correcta, estado, id_usuario, fecha_creacion
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `
    )
    .run(
      id,
      tematicaId,
      enunciado,
      JSON.stringify(['A', 'B', 'C', 'D']),
      0,
      estado,
      autorId,
      fechaCreacion
    );
}

test('GET /api/propuestas lista solo las pendientes de la mas antigua a la mas reciente', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token, usuario } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  insertarPropuesta(aplicacion, {
    id: 'prop-reciente',
    autorId: usuario.id,
    fechaCreacion: '2026-12-03T10:00:00.000Z'
  });
  insertarPropuesta(aplicacion, {
    id: 'prop-antigua',
    autorId: usuario.id,
    fechaCreacion: '2026-12-01T10:00:00.000Z'
  });
  insertarPropuesta(aplicacion, { id: 'prop-aprobada', autorId: usuario.id, estado: 'aprobada' });

  const respuesta = await request(aplicacion)
    .get('/api/propuestas')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuesta.status, 200);
  assert.deepEqual(
    respuesta.body.map(({ id }) => id),
    ['prop-antigua', 'prop-reciente']
  );
  assert.deepEqual(respuesta.body[0], {
    id: 'prop-antigua',
    tematicaId: 'cat-filosofia',
    tematicaNombre: 'Filosofía',
    enunciado: 'Propuesta de prueba prop-antigua',
    opciones: ['A', 'B', 'C', 'D'],
    respuestaCorrecta: 0,
    autorNombre: 'Usuario Test',
    fechaCreacion: '2026-12-01T10:00:00.000Z'
  });
});

test('GET /api/propuestas responde 401 sin sesion y 403 al alumno', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const respuestaSinSesion = await request(aplicacion).get('/api/propuestas');
  const { token } = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  const respuestaAlumno = await request(aplicacion)
    .get('/api/propuestas')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuestaSinSesion.status, 401);
  assert.equal(respuestaAlumno.status, 403);
});

test('PATCH /api/propuestas/:id aprueba la propuesta y la incluye en el cuestionario', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token, usuario } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  insertarPropuesta(aplicacion, { id: 'prop-aprobada', autorId: usuario.id });
  const repositorioPreguntas = crearRepositorioPreguntas(aplicacion.baseDatos);

  assert.ok(
    repositorioPreguntas
      .obtenerPorTematica('cat-filosofia')
      .every(({ id }) => id !== 'prop-aprobada')
  );

  const respuesta = await request(aplicacion)
    .patch('/api/propuestas/prop-aprobada')
    .set('Authorization', `Bearer ${token}`)
    .send({ estado: 'aprobada' });

  assert.equal(respuesta.status, 200);
  assert.deepEqual(respuesta.body, { id: 'prop-aprobada', estado: 'aprobada' });
  assert.ok(
    repositorioPreguntas
      .obtenerPorTematica('cat-filosofia')
      .some(({ id }) => id === 'prop-aprobada')
  );
});

test('PATCH /api/propuestas/:id rechaza la propuesta y no la incluye en el cuestionario', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token, usuario } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  insertarPropuesta(aplicacion, { id: 'prop-rechazada', autorId: usuario.id });
  const repositorioPreguntas = crearRepositorioPreguntas(aplicacion.baseDatos);

  const respuesta = await request(aplicacion)
    .patch('/api/propuestas/prop-rechazada')
    .set('Authorization', `Bearer ${token}`)
    .send({ estado: 'rechazada' });

  assert.equal(respuesta.status, 200);
  assert.deepEqual(respuesta.body, { id: 'prop-rechazada', estado: 'rechazada' });
  assert.ok(
    repositorioPreguntas
      .obtenerPorTematica('cat-filosofia')
      .every(({ id }) => id !== 'prop-rechazada')
  );
});

test('PATCH /api/propuestas/:id responde 400 si el estado no es valido', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  const respuesta = await request(aplicacion)
    .patch('/api/propuestas/prop-cualquiera')
    .set('Authorization', `Bearer ${token}`)
    .send({ estado: 'pendiente' });

  assert.equal(respuesta.status, 400);
});

test('PATCH /api/propuestas/:id responde 404 si no existe o ya fue revisada', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token, usuario } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  insertarPropuesta(aplicacion, { id: 'prop-revisada', autorId: usuario.id, estado: 'rechazada' });

  const inexistente = await request(aplicacion)
    .patch('/api/propuestas/no-existe')
    .set('Authorization', `Bearer ${token}`)
    .send({ estado: 'aprobada' });
  const yaRevisada = await request(aplicacion)
    .patch('/api/propuestas/prop-revisada')
    .set('Authorization', `Bearer ${token}`)
    .send({ estado: 'aprobada' });

  assert.equal(inexistente.status, 404);
  assert.deepEqual(inexistente.body, { error: 'La propuesta no existe o ya fue revisada' });
  assert.equal(yaRevisada.status, 404);
});

test('PATCH /api/propuestas/:id responde 401 sin sesion y 403 al alumno', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const respuestaSinSesion = await request(aplicacion)
    .patch('/api/propuestas/prop-cualquiera')
    .send({ estado: 'aprobada' });
  const { token } = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  const respuestaAlumno = await request(aplicacion)
    .patch('/api/propuestas/prop-cualquiera')
    .set('Authorization', `Bearer ${token}`)
    .send({ estado: 'aprobada' });

  assert.equal(respuestaSinSesion.status, 401);
  assert.equal(respuestaAlumno.status, 403);
});
