const fs = require('fs');
const path = require('path');
const os = require('os');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Database = require('better-sqlite3');
const { crearAplicacion } = require('../app');
const { inicializarBaseDatos, RUTA_BASE_DATOS_MEMORIA } = require('../baseDatos/conexion');
const { cargarDatosInicialesSiVacia } = require('../baseDatos/cargaInicial');
const { ejecutarMigraciones, migraciones } = require('../baseDatos/migraciones');
const { crearRepositorioProgreso } = require('../baseDatos/repositorioProgreso');
const { crearRepositorioUsuarios } = require('../baseDatos/repositorioUsuarios');
const {
  respuestasDeTematica,
  enviarCorreccion,
  obtenerHistorial,
  obtenerMetadatosPregunta,
  registrarYEntrar
} = require('./utilidades');
const datosPreguntas = require('../datos/preguntas.json');

const TEMATICA_ID = 'cat-filosofia';

test('el repositorio de progreso devuelve null sin fila y persiste el progreso en camelCase', () => {
  const baseDatos = inicializarBaseDatos(RUTA_BASE_DATOS_MEMORIA);
  const { id } = crearRepositorioUsuarios(baseDatos).guardar({
    nombre: 'Ana',
    correo: 'ana@ejemplo.com',
    hashContrasena: 'hash',
    rol: 'alumno'
  });
  const repositorioProgreso = crearRepositorioProgreso(baseDatos);

  assert.equal(repositorioProgreso.obtener(id), null);

  const fechaUltimaPartida = new Date('2026-12-01T10:00:00.000Z');
  const progreso = {
    idUsuario: id,
    puntosTotales: 30,
    rachaActual: 1,
    mejorRacha: 1,
    fechaUltimaPartida
  };
  repositorioProgreso.guardar(progreso);

  assert.deepEqual(repositorioProgreso.obtener(id), {
    ...progreso,
    fechaUltimaPartida: fechaUltimaPartida.toISOString()
  });

  baseDatos.close();
});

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
  const migracionProgreso = migraciones.find(({ nombre }) => nombre === 'crear_progreso_usuarios');
  assert.ok(migracionProgreso);

  const migracionesPrevias = migraciones.filter(
    ({ version }) => version < migracionProgreso.version
  );
  for (const migracion of migracionesPrevias) {
    migracion.ejecutar(baseDatos);
  }
  baseDatos.pragma(`user_version = ${migracionesPrevias.at(-1).version}`);
  baseDatos.exec(`
    INSERT INTO usuarios (nombre, correo, hash_contrasena, rol, fecha_creacion)
    VALUES ('Ana', 'ana@example.com', 'hash', 'alumno', '2026-11-30T10:00:00.000Z');
  `);

  ejecutarMigraciones(baseDatos);

  const usuario = baseDatos.prepare('SELECT correo, rol FROM usuarios').get();
  const tablas = baseDatos.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all();
  const progresoSql = baseDatos
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'progreso_usuarios'")
    .get().sql;
  const clavesForaneas = baseDatos.pragma('foreign_key_list(progreso_usuarios)');

  assert.deepEqual(usuario, { correo: 'ana@example.com', rol: 'alumno' });
  assert.ok(tablas.some(({ name }) => name === 'progreso_usuarios'));
  assert.match(progresoSql, /CONSTRAINT fk_progreso_usuarios_usuario/);
  assert.deepEqual(
    clavesForaneas.map(({ table, from, to }) => ({ table, from, to })),
    [{ table: 'usuarios', from: 'id_usuario', to: 'id' }]
  );
  assert.equal(baseDatos.pragma('user_version', { simple: true }), migraciones.at(-1).version);

  baseDatos.close();
});

test('la migracion de propuestas mantiene las preguntas antiguas aprobadas', () => {
  const baseDatos = new Database(RUTA_BASE_DATOS_MEMORIA);
  baseDatos.pragma('foreign_keys = ON');
  const migracionPropuestas = migraciones.find(
    ({ nombre }) => nombre === 'anadir_estado_y_autor_a_preguntas'
  );
  assert.ok(migracionPropuestas);

  const migracionesPrevias = migraciones.filter(
    ({ version }) => version < migracionPropuestas.version
  );
  for (const migracion of migracionesPrevias) {
    migracion.ejecutar(baseDatos);
  }
  baseDatos.pragma(`user_version = ${migracionesPrevias.at(-1).version}`);
  baseDatos.exec(`
    INSERT INTO tematicas (id, nombre, descripcion, logo)
    VALUES ('cat-filosofia', 'Filosofia', '', '');
    INSERT INTO preguntas (id, id_tematica, enunciado, opciones, respuesta_correcta)
    VALUES ('preg-antigua', 'cat-filosofia', 'Pregunta anterior', '[]', 0);
  `);

  ejecutarMigraciones(baseDatos);

  const pregunta = obtenerMetadatosPregunta(baseDatos, 'preg-antigua');
  const columnas = baseDatos.pragma('table_info(preguntas)').map(({ name }) => name);
  const clavesForaneas = baseDatos.pragma('foreign_key_list(preguntas)');
  const definicionPreguntas = baseDatos
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'preguntas'")
    .get().sql;

  assert.equal(pregunta.estado, 'aprobada');
  assert.equal(pregunta.idUsuarioAutor, null);
  assert.match(pregunta.fechaCreacion, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.match(definicionPreguntas, /CONSTRAINT fk_preguntas_autor/);
  assert.ok(columnas.includes('estado'));
  assert.ok(columnas.includes('id_usuario'));
  assert.ok(columnas.includes('fecha_creacion'));
  assert.ok(
    clavesForaneas.some(
      ({ table, from, to, on_delete: onDelete }) =>
        table === 'usuarios' && from === 'id_usuario' && to === 'id' && onDelete === 'SET NULL'
    )
  );
  assert.ok(
    baseDatos
      .pragma('index_list(preguntas)')
      .some(({ name }) => name === 'idx_preguntas_tematica_estado')
  );
  assert.ok(
    baseDatos
      .pragma('index_list(preguntas)')
      .some(({ name }) => name === 'idx_preguntas_estado_fecha_creacion')
  );
  assert.throws(() =>
    baseDatos
      .prepare(
        `
        INSERT INTO preguntas (
          id, id_tematica, enunciado, opciones, respuesta_correcta, estado
        ) VALUES ('preg-invalida', 'cat-filosofia', 'Pregunta', '[]', 0, 'desconocida')
      `
      )
      .run()
  );

  baseDatos.close();
});

test('la migracion 6 rellena fechas faltantes en bases que ya aplicaron la version 5', () => {
  const baseDatos = new Database(RUTA_BASE_DATOS_MEMORIA);
  baseDatos.pragma('foreign_keys = ON');
  const migracionesHastaVersion4 = migraciones.filter(({ version }) => version < 5);

  for (const migracion of migracionesHastaVersion4) {
    migracion.ejecutar(baseDatos);
  }
  baseDatos.exec(`
    INSERT INTO tematicas (id, nombre, descripcion, logo)
    VALUES ('cat-filosofia', 'Filosofia', '', '');

    ALTER TABLE preguntas
      ADD COLUMN estado TEXT NOT NULL DEFAULT 'aprobada'
      CHECK (estado IN ('aprobada', 'pendiente', 'rechazada'));
    ALTER TABLE preguntas
      ADD COLUMN id_usuario INTEGER
      CONSTRAINT fk_preguntas_usuario REFERENCES usuarios(id)
      ON DELETE SET NULL;
    ALTER TABLE preguntas ADD COLUMN fecha_creacion TEXT;
    CREATE INDEX idx_preguntas_tematica_estado
      ON preguntas(id_tematica, estado);

    INSERT INTO preguntas (
      id, id_tematica, enunciado, opciones, respuesta_correcta, fecha_creacion
    ) VALUES ('preg-sin-fecha', 'cat-filosofia', 'Pregunta anterior', '[]', 0, NULL);
  `);
  baseDatos.pragma('user_version = 5');

  ejecutarMigraciones(baseDatos);

  const pregunta = baseDatos
    .prepare('SELECT fecha_creacion FROM preguntas WHERE id = ?')
    .get('preg-sin-fecha');
  const columnas = baseDatos.pragma('table_info(preguntas)').map(({ name }) => name);
  const indices = baseDatos.pragma('index_list(preguntas)').map(({ name }) => name);

  assert.match(pregunta.fecha_creacion, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.equal(columnas.filter((columna) => columna === 'estado').length, 1);
  assert.equal(columnas.filter((columna) => columna === 'id_usuario').length, 1);
  assert.equal(columnas.filter((columna) => columna === 'fecha_creacion').length, 1);
  assert.ok(indices.includes('idx_preguntas_tematica_estado'));
  assert.ok(indices.includes('idx_preguntas_estado_fecha_creacion'));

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
  const preguntasIniciales = baseDatos
    .prepare('SELECT estado, fecha_creacion AS fechaCreacion FROM preguntas')
    .all();

  assert.equal(totalTematicasDespues, totalTematicasAntes);
  assert.equal(totalPreguntasDespues, totalPreguntasAntes);
  assert.ok(preguntasIniciales.every(({ estado }) => estado === 'aprobada'));
  assert.ok(
    preguntasIniciales.every(({ fechaCreacion }) => Number.isFinite(Date.parse(fechaCreacion)))
  );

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
    // 1. Primera sesion: registrar un alumno, guardar una partida y comprobar hist-1
    aplicacion1 = crearAplicacion({ rutaBaseDatos: rutaTemporal });
    const { token } = await registrarYEntrar(aplicacion1, { rol: 'alumno' });
    const respuestas1 = respuestasDeTematica(TEMATICA_ID, { correctas: 5 });

    await enviarCorreccion(
      aplicacion1,
      {
        tematicaId: TEMATICA_ID,
        respuestas: respuestas1
      },
      token
    ).expect(200);

    const respuesta1 = await obtenerHistorial(aplicacion1, token);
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

    const respuesta2 = await obtenerHistorial(aplicacion2, token);

    assert.equal(respuesta2.status, 200);
    assert.equal(respuesta2.body.historial.length, 1);
    assert.equal(respuesta2.body.historial[0].id, 'hist-1');
    assert.equal(respuesta2.body.historial[0].nota, 10);

    // 3. Registrar una segunda partida y verificar que genera hist-2 sin colisionar
    const respuestas2 = respuestasDeTematica(TEMATICA_ID, { correctas: 3 });

    await enviarCorreccion(
      aplicacion2,
      {
        tematicaId: TEMATICA_ID,
        respuestas: respuestas2
      },
      token
    ).expect(200);

    const respuesta3 = await obtenerHistorial(aplicacion2, token);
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
