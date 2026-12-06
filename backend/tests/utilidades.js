const assert = require('node:assert/strict');
const request = require('supertest');
const { crearAplicacion, PREGUNTAS_POR_CUESTIONARIO, OPCIONES_POR_PREGUNTA } = require('../app');
const datosPreguntas = require('../datos/preguntas.json');

const PREGUNTA_VALIDA = {
  tematicaId: 'cat-filosofia',
  enunciado: '¿Quién escribió la Crítica de la razón pura?',
  opciones: ['Kant', 'Hegel', 'Descartes', 'Hume'],
  respuestaCorrecta: 0
};

// Construye un cuerpo valido para POST /api/corregir: las primeras `correctas` respuestas aciertan
// y el resto elige la opcion siguiente a la correcta (modulo OPCIONES_POR_PREGUNTA), que siempre es un fallo
function respuestasDeTematica(tematicaId, { correctas = 0 } = {}) {
  const categoria = datosPreguntas.categorias.find(({ id }) => id === tematicaId);

  if (!categoria) {
    throw new Error(`La tematica ${tematicaId} no existe en datos/preguntas.json`);
  }

  return categoria.preguntas
    .slice(0, PREGUNTAS_POR_CUESTIONARIO)
    .map(({ id, respuestaCorrecta }, indice) => ({
      idPregunta: id,
      indiceRespuesta:
        indice < correctas ? respuestaCorrecta : (respuestaCorrecta + 1) % OPCIONES_POR_PREGUNTA
    }));
}

function conToken(peticion, token) {
  return token ? peticion.set('Authorization', `Bearer ${token}`) : peticion;
}

function enviarCorreccion(aplicacion, cuerpo, token) {
  return conToken(request(aplicacion).post('/api/corregir'), token).send(cuerpo);
}

function enviarPregunta(aplicacion, cuerpo, token) {
  return conToken(request(aplicacion).post('/api/preguntas'), token).send(cuerpo);
}

function enviarPropuesta(aplicacion, cuerpo, token) {
  return conToken(request(aplicacion).post('/api/propuestas'), token).send(cuerpo);
}

// Cierra la base de datos al terminar el test para no dejar conexiones abiertas
function crearAplicacionDePrueba(t, opciones) {
  const aplicacion = crearAplicacion(opciones);
  t.after(() => aplicacion.cerrar());
  return aplicacion;
}

function obtenerMetadatosPregunta(baseDatos, idPregunta) {
  return baseDatos
    .prepare(
      'SELECT estado, id_usuario AS idUsuarioAutor, fecha_creacion AS fechaCreacion FROM preguntas WHERE id = ?'
    )
    .get(idPregunta);
}

// Un trigger que aborta el INSERT simula un fallo de la base de datos solo para las preguntas del estado
// indicado, sin tener que sustituir el repositorio ni cerrar la conexion
function provocarFalloAlGuardarPregunta(aplicacion, estado) {
  aplicacion.baseDatos.exec(`
    CREATE TRIGGER provocar_fallo_${estado}
    BEFORE INSERT ON preguntas
    WHEN NEW.estado = '${estado}'
    BEGIN
      SELECT RAISE(ABORT, 'fallo provocado');
    END;
  `);
}

// Sustituye console.error mientras dura la accion para comprobar el registro del error
// sin ensuciar la salida de los tests; se restaura aunque la accion falle
async function capturarErroresConsola(accion) {
  const errores = [];
  const consoleErrorOriginal = console.error;
  console.error = (...argumentos) => errores.push(argumentos);

  try {
    const resultado = await accion();
    return { resultado, errores };
  } finally {
    console.error = consoleErrorOriginal;
  }
}

// Provoca el fallo al guardar, envia la pregunta con `enviar` y comprueba que la API responde 500
// y registra el error, sin ensuciar la salida de los tests
async function comprobarFalloAlGuardarPregunta(aplicacion, estado, enviar) {
  provocarFalloAlGuardarPregunta(aplicacion, estado);

  const { resultado: respuesta, errores } = await capturarErroresConsola(enviar);

  assert.equal(respuesta.status, 500);
  assert.deepEqual(respuesta.body, { error: 'No se pudo crear la pregunta' });
  assert.equal(errores[0][0], 'Error al crear la pregunta:');
  assert.ok(errores[0][1] instanceof Error);
}

function obtenerHistorial(aplicacion, token) {
  return conToken(request(aplicacion).get('/api/historial'), token);
}

async function registrarYEntrar(aplicacion, { rol = 'alumno', correo } = {}) {
  const correoUsuario =
    correo || `test-${Date.now()}-${Math.random().toString(36).slice(2)}@ejemplo.com`;
  const contrasena = 'contrasena-test-123';
  const nombre = 'Usuario Test';

  const respuestaRegistro = await request(aplicacion)
    .post('/api/auth/registro')
    .send({ nombre, correo: correoUsuario, contrasena, rol });

  if (respuestaRegistro.status !== 201) {
    throw new Error(
      `registrarYEntrar: registro fallido (${respuestaRegistro.status}): ${JSON.stringify(respuestaRegistro.body)}`
    );
  }

  const respuestaLogin = await request(aplicacion)
    .post('/api/auth/login')
    .send({ correo: correoUsuario, contrasena });

  if (respuestaLogin.status !== 200) {
    throw new Error(
      `registrarYEntrar: login fallido (${respuestaLogin.status}): ${JSON.stringify(respuestaLogin.body)}`
    );
  }

  return {
    token: respuestaLogin.body.token,
    usuario: respuestaLogin.body.usuario
  };
}

module.exports = {
  PREGUNTA_VALIDA,
  crearAplicacionDePrueba,
  respuestasDeTematica,
  enviarCorreccion,
  enviarPregunta,
  enviarPropuesta,
  obtenerMetadatosPregunta,
  obtenerHistorial,
  capturarErroresConsola,
  comprobarFalloAlGuardarPregunta,
  registrarYEntrar
};
