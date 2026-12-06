const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { crearAplicacion } = require('../app');
const { crearRepositorioPreguntas } = require('../baseDatos/repositorioPreguntas');
const { registrarYEntrar } = require('./utilidades');

function crearAplicacionDePrueba(t) {
  const aplicacion = crearAplicacion();
  t.after(() => aplicacion.cerrar());
  return aplicacion;
}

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
      id, id_tematica, enunciado, opciones, respuesta_correcta, estado, id_usuario_autor, fecha_creacion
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
