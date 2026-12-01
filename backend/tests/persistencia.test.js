const fs = require('fs');
const path = require('path');
const os = require('os');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const Database = require('better-sqlite3');
const { crearAplicacion } = require('../app');
const { inicializarBaseDatos, RUTA_BASE_DATOS_MEMORIA } = require('../baseDatos/conexion');
const { cargarDatosInicialesSiVacia } = require('../baseDatos/cargaInicial');
const { ejecutarMigraciones, migraciones } = require('../baseDatos/migraciones');
const { respuestasDeTematica, enviarCorreccion } = require('./utilidades');
const datosPreguntas = require('../datos/preguntas.json');

const TEMATICA_ID = 'cat-filosofia';

test('las migraciones dejan user_version al dia y crean las tablas requeridas', () => {
  const baseDatos = inicializarBaseDatos(RUTA_BASE_DATOS_MEMORIA);
  const userVersion = baseDatos.pragma('user_version', { simple: true });

  assert.equal(userVersion, migraciones.at(-1).version);

  const tablas = baseDatos
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map(({ name }) => name);

  assert.ok(tablas.includes('tematicas'));
  assert.ok(tablas.includes('preguntas'));
  assert.ok(tablas.includes('historial'));
  assert.ok(tablas.includes('progreso_usuarios'));

  baseDatos.close();
});

test('la migracion de progreso conserva usuarios y crea progreso_usuarios', () => {
  const baseDatos = new Database(RUTA_BASE_DATOS_MEMORIA);
  baseDatos.exec(`
    CREATE TABLE usuarios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      correo TEXT NOT NULL UNIQUE,
      hash_contrasena TEXT NOT NULL,
      rol TEXT NOT NULL CHECK (rol IN ('alumno', 'docente')),
      fecha_creacion TEXT NOT NULL
    );
    INSERT INTO usuarios (nombre, correo, hash_contrasena, rol, fecha_creacion)
    VALUES ('Ana', 'ana@example.com', 'hash', 'alumno', '2026-11-30T10:00:00.000Z');
    PRAGMA user_version = 2;
  `);

  ejecutarMigraciones(baseDatos);

  const usuario = baseDatos.prepare('SELECT correo, rol FROM usuarios').get();
  const tablas = baseDatos.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();

  assert.deepEqual(usuario, { correo: 'ana@example.com', rol: 'alumno' });
  assert.ok(tablas.some(({ name }) => name === 'progreso_usuarios'));
  assert.equal(baseDatos.pragma('user_version', { simple: true }), migraciones.at(-1).version);

  baseDatos.close();
});

test('la carga inicial no duplica datos al reinicializar la base de datos', () => {
  const baseDatos = inicializarBaseDatos(RUTA_BASE_DATOS_MEMORIA);

  const totalTematicasAntes = baseDatos
    .prepare('SELECT COUNT(*) AS total FROM tematicas')
    .get().total;
  const totalPreguntasAntes = baseDatos
    .prepare('SELECT COUNT(*) AS total FROM preguntas')
    .get().total;

  assert.equal(totalTematicasAntes, datosPreguntas.categorias.length);

  // Invocar la carga inicial de nuevo no debe insertar registros duplicados
  cargarDatosInicialesSiVacia(baseDatos);

  const totalTematicasDespues = baseDatos
    .prepare('SELECT COUNT(*) AS total FROM tematicas')
    .get().total;
  const totalPreguntasDespues = baseDatos
    .prepare('SELECT COUNT(*) AS total FROM preguntas')
    .get().total;

  assert.equal(totalTematicasDespues, totalTematicasAntes);
  assert.equal(totalPreguntasDespues, totalPreguntasAntes);

  baseDatos.close();
});

test('el historial se conserva y continua la secuencia al cerrar y reabrir la base', async () => {
  const rutaTemporal = path.join(
    os.tmpdir(),
    `eduquest-test-persistencia-${Date.now()}-${Math.random().toString(36).slice(2)}.db`
  );

  let aplicacion1;
  let aplicacion2;

  try {
    // 1. Primera sesion: registrar una partida y comprobar que se guarda en hist-1
    aplicacion1 = crearAplicacion({ rutaBaseDatos: rutaTemporal });
    const respuestas1 = respuestasDeTematica(TEMATICA_ID, { correctas: 5 });

    await enviarCorreccion(aplicacion1, {
      tematicaId: TEMATICA_ID,
      respuestas: respuestas1
    }).expect(200);

    const respuesta1 = await request(aplicacion1).get('/api/historial');
    assert.equal(respuesta1.status, 200);
    assert.equal(respuesta1.body.historial.length, 1);
    assert.equal(respuesta1.body.historial[0].id, 'hist-1');

    // Cerrar la primera conexion para simular reinicio del servidor
    aplicacion1.cerrar();

    // 2. Segunda sesion: reabrir la base en disco y verificar que la partida sigue ahi
    aplicacion2 = crearAplicacion({ rutaBaseDatos: rutaTemporal });

    // Verificar que arrancar con la base ya creada no duplica datos iniciales
    const totalTematicasReabierta = aplicacion2.baseDatos
      .prepare('SELECT COUNT(*) AS total FROM tematicas')
      .get().total;
    const totalPreguntasReabierta = aplicacion2.baseDatos
      .prepare('SELECT COUNT(*) AS total FROM preguntas')
      .get().total;
    assert.equal(totalTematicasReabierta, datosPreguntas.categorias.length);
    const totalPreguntasEsperadas = datosPreguntas.categorias.reduce(
      (acumulado, categoria) => acumulado + categoria.preguntas.length,
      0
    );
    assert.equal(totalPreguntasReabierta, totalPreguntasEsperadas);

    const respuesta2 = await request(aplicacion2).get('/api/historial');

    assert.equal(respuesta2.status, 200);
    assert.equal(respuesta2.body.historial.length, 1);
    assert.equal(respuesta2.body.historial[0].id, 'hist-1');
    assert.equal(respuesta2.body.historial[0].nota, 10);

    // 3. Registrar una segunda partida y verificar que genera hist-2 sin colisionar
    const respuestas2 = respuestasDeTematica(TEMATICA_ID, { correctas: 3 });

    await enviarCorreccion(aplicacion2, {
      tematicaId: TEMATICA_ID,
      respuestas: respuestas2
    }).expect(200);

    const respuesta3 = await request(aplicacion2).get('/api/historial');
    assert.equal(respuesta3.status, 200);
    assert.equal(respuesta3.body.historial.length, 2);
    assert.equal(respuesta3.body.historial[1].id, 'hist-2');

    aplicacion2.cerrar();
  } finally {
    try {
      aplicacion1?.cerrar();
    } catch {
      // Ignorar si ya estaba cerrada
    }
    try {
      aplicacion2?.cerrar();
    } catch {
      // Ignorar si ya estaba cerrada
    }

    // Limpieza del archivo temporal y ficheros wal/shm
    for (const extension of ['', '-wal', '-shm']) {
      const fichero = `${rutaTemporal}${extension}`;
      if (fs.existsSync(fichero)) {
        try {
          fs.unlinkSync(fichero);
        } catch {
          // Ignorar errores de eliminacion temporal si el proceso todavia tiene lock
        }
      }
    }
  }
});
