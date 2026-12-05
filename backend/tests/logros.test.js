const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { crearAplicacion } = require('../app');
const {
  obtenerLogrosCumplidos,
  obtenerLogrosNuevos,
  obtenerLogrosConEstado
} = require('../logica/logros');
const { respuestasDeTematica, enviarCorreccion, registrarYEntrar } = require('./utilidades');

const ESTADISTICAS_VACIAS = {
  cuestionariosCompletados: 0,
  notaMaxima: 0,
  mejorRacha: 0,
  tematicasJugadas: [],
  tematicasDisponibles: ['cat-filosofia', 'cat-lengua', 'cat-biologia'],
  puntosTotales: 0
};

function crearAplicacionDePrueba(t, opciones) {
  const aplicacion = crearAplicacion(opciones);
  t.after(() => aplicacion.cerrar());
  return aplicacion;
}

function obtenerIdsLogros(estadisticas) {
  return obtenerLogrosCumplidos(estadisticas).map(({ id }) => id);
}

test('el catalogo contiene los seis logros definidos', () => {
  assert.deepEqual(
    obtenerLogrosConEstado(ESTADISTICAS_VACIAS).map(({ id }) => id),
    ['primer-cuestionario', 'nota-perfecta', 'racha-3', 'racha-7', 'todas-tematicas', 'puntos-500']
  );
});

test('un alumno sin partidas no tiene logros', () => {
  assert.deepEqual(obtenerLogrosCumplidos(ESTADISTICAS_VACIAS), []);
});

test('el primer cuestionario desbloquea el logro una sola vez', () => {
  const estadisticasTrasPrimeraPartida = {
    ...ESTADISTICAS_VACIAS,
    cuestionariosCompletados: 1
  };

  assert.deepEqual(obtenerIdsLogros(estadisticasTrasPrimeraPartida), ['primer-cuestionario']);
  assert.deepEqual(
    obtenerIdsLogros({ ...estadisticasTrasPrimeraPartida, cuestionariosCompletados: 2 }),
    ['primer-cuestionario']
  );
  assert.deepEqual(obtenerLogrosNuevos(ESTADISTICAS_VACIAS, estadisticasTrasPrimeraPartida), [
    {
      id: 'primer-cuestionario',
      nombre: 'Primeros pasos',
      descripcion: 'Completa tu primer cuestionario'
    }
  ]);
  assert.deepEqual(
    obtenerLogrosNuevos(estadisticasTrasPrimeraPartida, estadisticasTrasPrimeraPartida),
    []
  );
});

test('respeta los umbrales de racha y puntos', () => {
  const estadisticas = {
    ...ESTADISTICAS_VACIAS,
    cuestionariosCompletados: 1,
    mejorRacha: 3,
    puntosTotales: 499
  };

  assert.deepEqual(obtenerIdsLogros(estadisticas), ['primer-cuestionario', 'racha-3']);
  assert.deepEqual(obtenerIdsLogros({ ...estadisticas, mejorRacha: 6 }), [
    'primer-cuestionario',
    'racha-3'
  ]);
  assert.deepEqual(obtenerIdsLogros({ ...estadisticas, puntosTotales: 500 }), [
    'primer-cuestionario',
    'racha-3',
    'puntos-500'
  ]);
});

test('una nota perfecta y una racha de siete dias desbloquean sus logros', () => {
  const estadisticas = {
    ...ESTADISTICAS_VACIAS,
    cuestionariosCompletados: 1,
    notaMaxima: 10,
    mejorRacha: 7
  };

  assert.deepEqual(obtenerIdsLogros(estadisticas), [
    'primer-cuestionario',
    'nota-perfecta',
    'racha-3',
    'racha-7'
  ]);
});

test('Explorador requiere jugar todas las tematicas disponibles', () => {
  assert.deepEqual(
    obtenerIdsLogros({
      ...ESTADISTICAS_VACIAS,
      tematicasJugadas: ['cat-filosofia', 'cat-lengua']
    }),
    []
  );
  assert.deepEqual(
    obtenerIdsLogros({
      ...ESTADISTICAS_VACIAS,
      tematicasJugadas: ['cat-filosofia', 'cat-lengua', 'cat-biologia']
    }),
    ['todas-tematicas']
  );
  assert.deepEqual(
    obtenerIdsLogros({
      ...ESTADISTICAS_VACIAS,
      tematicasDisponibles: []
    }),
    []
  );
});

test('POST /api/corregir incluye solo los logros recién desbloqueados en gamificacion', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion);
  const cuerpo = {
    tematicaId: 'cat-filosofia',
    respuestas: respuestasDeTematica('cat-filosofia', { correctas: 5 })
  };
  const primeraPartida = await enviarCorreccion(aplicacion, cuerpo, token);
  const segundaPartida = await enviarCorreccion(aplicacion, cuerpo, token);

  assert.deepEqual(primeraPartida.body.gamificacion.logrosNuevos, [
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
  ]);
  assert.deepEqual(segundaPartida.body.gamificacion.logrosNuevos, []);
});

test('GET /api/progreso muestra los seis logros y su estado', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion);
  const respuestaInicial = await request(aplicacion)
    .get('/api/progreso')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuestaInicial.status, 200);
  assert.deepEqual(
    respuestaInicial.body.logros.map(({ id }) => id),
    ['primer-cuestionario', 'nota-perfecta', 'racha-3', 'racha-7', 'todas-tematicas', 'puntos-500']
  );
  assert.ok(respuestaInicial.body.logros.every(({ desbloqueado }) => desbloqueado === false));

  await enviarCorreccion(
    aplicacion,
    {
      tematicaId: 'cat-filosofia',
      respuestas: respuestasDeTematica('cat-filosofia', { correctas: 5 })
    },
    token
  );
  const respuestaTrasPartida = await request(aplicacion)
    .get('/api/progreso')
    .set('Authorization', `Bearer ${token}`);

  assert.deepEqual(
    respuestaTrasPartida.body.logros.filter(({ desbloqueado }) => desbloqueado).map(({ id }) => id),
    ['primer-cuestionario', 'nota-perfecta']
  );
});

test('GET /api/progreso responde 401 sin sesion iniciada', async (t) => {
  const respuesta = await request(crearAplicacionDePrueba(t)).get('/api/progreso');

  assert.equal(respuesta.status, 401);
});

test('GET /api/progreso responde 403 si el usuario es docente', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion, { rol: 'docente' });
  const respuesta = await request(aplicacion)
    .get('/api/progreso')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuesta.status, 403);
});

test('GET /api/progreso responde 500 si falla una consulta a la base de datos', async (t) => {
  const aplicacion = crearAplicacionDePrueba(t);
  const { token } = await registrarYEntrar(aplicacion);
  aplicacion.baseDatos.exec('DROP TABLE progreso_usuarios');

  const errores = [];
  const consoleErrorOriginal = console.error;
  console.error = (...argumentos) => errores.push(argumentos);

  let respuesta;
  try {
    respuesta = await request(aplicacion)
      .get('/api/progreso')
      .set('Authorization', `Bearer ${token}`);
  } finally {
    console.error = consoleErrorOriginal;
  }

  assert.equal(respuesta.status, 500);
  assert.deepEqual(respuesta.body, { error: 'No se pudo obtener el progreso' });
  assert.equal(errores[0][0], 'Error al obtener el progreso:');
  assert.ok(errores[0][1] instanceof Error);
});

test('GET /api/progreso devuelve racha actual 0 tras dos días sin jugar', async (t) => {
  let ahora = new Date('2026-12-01T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token } = await registrarYEntrar(aplicacion);

  await enviarCorreccion(
    aplicacion,
    {
      tematicaId: 'cat-filosofia',
      respuestas: respuestasDeTematica('cat-filosofia', { correctas: 1 })
    },
    token
  );
  ahora = new Date('2026-12-03T10:00:00.000Z');

  const respuesta = await request(aplicacion)
    .get('/api/progreso')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.body.rachaActual, 0);
  assert.equal(respuesta.body.mejorRacha, 1);
});

test('GET /api/progreso conserva la racha actual si la ultima partida fue ayer', async (t) => {
  let ahora = new Date('2026-12-01T10:00:00.000Z');
  const aplicacion = crearAplicacionDePrueba(t, { obtenerAhora: () => ahora });
  const { token } = await registrarYEntrar(aplicacion);

  await enviarCorreccion(
    aplicacion,
    {
      tematicaId: 'cat-filosofia',
      respuestas: respuestasDeTematica('cat-filosofia', { correctas: 1 })
    },
    token
  );
  ahora = new Date('2026-12-02T10:00:00.000Z');

  const respuesta = await request(aplicacion)
    .get('/api/progreso')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuesta.status, 200);
  assert.equal(respuesta.body.rachaActual, 1);
});
