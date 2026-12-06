const { test } = require('node:test');
const assert = require('node:assert/strict');
const { crearAplicacion } = require('../app');
const { crearRepositorioPreguntas } = require('../baseDatos/repositorioPreguntas');
const {
  enviarPregunta,
  obtenerMetadatosPregunta,
  provocarFalloAlGuardarPregunta,
  capturarErroresConsola,
  registrarYEntrar
} = require('./utilidades');

const PREGUNTA_VALIDA = {
  tematicaId: 'cat-filosofia',
  enunciado: '¿Quién escribió la Crítica de la razón pura?',
  opciones: ['Kant', 'Hegel', 'Descartes', 'Hume'],
  respuestaCorrecta: 0
};

async function crearComoDocente(cuerpo) {
  const aplicacion = crearAplicacion();
  const { token, usuario } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  const respuesta = await enviarPregunta(aplicacion, cuerpo, token);
  return { aplicacion, respuesta, usuario };
}

test('POST /api/preguntas crea la pregunta del docente en su tematica', async () => {
  const { aplicacion, respuesta, usuario } = await crearComoDocente(PREGUNTA_VALIDA);

  assert.equal(respuesta.status, 201);
  assert.ok(respuesta.body.id.startsWith('preg-'));
  assert.deepEqual(respuesta.body, {
    ...PREGUNTA_VALIDA,
    id: respuesta.body.id,
    estado: 'aprobada'
  });

  const preguntasTematica = crearRepositorioPreguntas(aplicacion.baseDatos).obtenerPorTematica(
    'cat-filosofia'
  );
  const guardada = preguntasTematica.find(({ id }) => id === respuesta.body.id);

  assert.deepEqual(guardada, {
    id: respuesta.body.id,
    enunciado: PREGUNTA_VALIDA.enunciado,
    opciones: PREGUNTA_VALIDA.opciones,
    respuestaCorrecta: PREGUNTA_VALIDA.respuestaCorrecta
  });
  const metadatos = obtenerMetadatosPregunta(aplicacion.baseDatos, respuesta.body.id);

  assert.equal(metadatos.estado, 'aprobada');
  assert.equal(metadatos.idUsuarioAutor, usuario.id);
  assert.ok(Number.isFinite(Date.parse(metadatos.fechaCreacion)));
});

test('POST /api/preguntas recorta los espacios del enunciado y las opciones', async () => {
  const { respuesta } = await crearComoDocente({
    ...PREGUNTA_VALIDA,
    enunciado: `   ${PREGUNTA_VALIDA.enunciado}  `,
    opciones: [' Kant ', 'Hegel  ', '  Descartes', 'Hume']
  });

  assert.equal(respuesta.status, 201);
  assert.equal(respuesta.body.enunciado, PREGUNTA_VALIDA.enunciado);
  assert.deepEqual(respuesta.body.opciones, PREGUNTA_VALIDA.opciones);
});

test('POST /api/preguntas responde 401 sin sesion', async () => {
  const respuesta = await enviarPregunta(crearAplicacion(), PREGUNTA_VALIDA);

  assert.equal(respuesta.status, 401);
});

test('POST /api/preguntas responde 403 a un alumno', async () => {
  const aplicacion = crearAplicacion();
  const { token } = await registrarYEntrar(aplicacion, { rol: 'alumno' });
  const respuesta = await enviarPregunta(aplicacion, PREGUNTA_VALIDA, token);

  assert.equal(respuesta.status, 403);
});

test('POST /api/preguntas responde 404 si la tematica no existe', async () => {
  const { respuesta } = await crearComoDocente({
    ...PREGUNTA_VALIDA,
    tematicaId: 'cat-inexistente'
  });

  assert.equal(respuesta.status, 404);
  assert.equal(respuesta.body.error, 'La tematica solicitada no existe');
});

test('POST /api/preguntas responde 500 si falla al guardar', async () => {
  const aplicacion = crearAplicacion();
  const { token } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  provocarFalloAlGuardarPregunta(aplicacion, 'aprobada');

  const { resultado: respuesta, errores } = await capturarErroresConsola(() =>
    enviarPregunta(aplicacion, PREGUNTA_VALIDA, token)
  );

  assert.equal(respuesta.status, 500);
  assert.deepEqual(respuesta.body, { error: 'No se pudo crear la pregunta' });
  assert.equal(errores[0][0], 'Error al crear la pregunta:');
  assert.ok(errores[0][1] instanceof Error);
});

const CASOS_INVALIDOS = [
  {
    descripcion: 'opciones repetidas sin distinguir mayusculas',
    cambios: { opciones: ['Kant', 'kant ', 'Descartes', 'Hume'] }
  },
  { descripcion: 'tres opciones', cambios: { opciones: ['Kant', 'Hegel', 'Descartes'] } },
  { descripcion: 'una opcion vacia', cambios: { opciones: ['Kant', '   ', 'Descartes', 'Hume'] } },
  {
    descripcion: 'una opcion de mas de 150 caracteres',
    cambios: { opciones: ['Kant', 'a'.repeat(151), 'Descartes', 'Hume'] }
  },
  { descripcion: 'enunciado vacio', cambios: { enunciado: '' } },
  {
    descripcion: 'enunciado de 9 caracteres tras recortar',
    cambios: { enunciado: '  123456789  ' }
  },
  { descripcion: 'enunciado de mas de 300 caracteres', cambios: { enunciado: 'a'.repeat(301) } },
  { descripcion: 'respuesta correcta 4', cambios: { respuestaCorrecta: 4 } },
  { descripcion: 'respuesta correcta no entera', cambios: { respuestaCorrecta: '0' } },
  { descripcion: 'la tematica sin indicar', cambios: { tematicaId: undefined } }
];

for (const { descripcion, cambios } of CASOS_INVALIDOS) {
  test(`POST /api/preguntas responde 400 con ${descripcion}`, async () => {
    const { respuesta } = await crearComoDocente({ ...PREGUNTA_VALIDA, ...cambios });

    assert.equal(respuesta.status, 400);
    assert.equal(typeof respuesta.body.error, 'string');
  });
}
