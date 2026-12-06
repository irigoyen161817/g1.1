const request = require('supertest');
const { PREGUNTAS_POR_CUESTIONARIO, OPCIONES_POR_PREGUNTA } = require('../app');
const datosPreguntas = require('../datos/preguntas.json');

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

function obtenerMetadatosPregunta(aplicacion, idPregunta) {
  return aplicacion.baseDatos
    .prepare(
      'SELECT estado, id_usuario AS idUsuarioAutor, fecha_creacion AS fechaCreacion FROM preguntas WHERE id = ?'
    )
    .get(idPregunta);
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
  respuestasDeTematica,
  enviarCorreccion,
  enviarPregunta,
  enviarPropuesta,
  obtenerMetadatosPregunta,
  obtenerHistorial,
  registrarYEntrar
};
