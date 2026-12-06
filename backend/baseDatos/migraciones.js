// Lista ordenada de migraciones versionadas del esquema de SQLite
// Cada migracion debe tener un numero de version incremental unico y no modificarse una vez añadida
const migraciones = [
  {
    version: 1,
    nombre: 'crear_tablas_iniciales',
    ejecutar(baseDatos) {
      baseDatos.exec(`
        CREATE TABLE IF NOT EXISTS tematicas (
          id TEXT PRIMARY KEY,
          nombre TEXT NOT NULL,
          descripcion TEXT NOT NULL,
          logo TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS preguntas (
          id TEXT PRIMARY KEY,
          id_tematica TEXT NOT NULL,
          enunciado TEXT NOT NULL,
          opciones TEXT NOT NULL,
          respuesta_correcta INTEGER NOT NULL,
          CONSTRAINT fk_preguntas_tematica FOREIGN KEY (id_tematica) REFERENCES tematicas(id)
        );

        CREATE INDEX IF NOT EXISTS idx_preguntas_id_tematica ON preguntas(id_tematica);

        CREATE TABLE IF NOT EXISTS historial (
          id TEXT PRIMARY KEY,
          fecha TEXT NOT NULL,
          id_tematica TEXT NOT NULL,
          nombre_tematica TEXT NOT NULL,
          aciertos INTEGER NOT NULL,
          total INTEGER NOT NULL,
          nota REAL NOT NULL,
          CONSTRAINT fk_historial_tematica FOREIGN KEY (id_tematica) REFERENCES tematicas(id)
        );
      `);
    }
  },
  {
    version: 2,
    nombre: 'crear_tabla_usuarios',
    ejecutar(baseDatos) {
      baseDatos.exec(`
        CREATE TABLE IF NOT EXISTS usuarios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          correo TEXT NOT NULL UNIQUE,
          hash_contrasena TEXT NOT NULL,
          rol TEXT NOT NULL CHECK (rol IN ('alumno', 'docente')),
          fecha_creacion TEXT NOT NULL
        );
      `);
    }
  },
  {
    version: 3,
    nombre: 'anadir_usuario_a_historial',
    ejecutar(baseDatos) {
      baseDatos.exec(`
        ALTER TABLE historial ADD COLUMN id_usuario INTEGER CONSTRAINT fk_historial_usuario REFERENCES usuarios(id);
        CREATE INDEX IF NOT EXISTS idx_historial_id_usuario ON historial(id_usuario);
      `);
    }
  },
  {
    version: 4,
    nombre: 'crear_progreso_usuarios',
    ejecutar(baseDatos) {
      baseDatos.exec(`
        CREATE TABLE IF NOT EXISTS progreso_usuarios (
          id_usuario INTEGER PRIMARY KEY,
          puntos_totales INTEGER NOT NULL DEFAULT 0,
          racha_actual INTEGER NOT NULL DEFAULT 0,
          mejor_racha INTEGER NOT NULL DEFAULT 0,
          fecha_ultima_partida TEXT,
          CONSTRAINT fk_progreso_usuarios_usuario FOREIGN KEY (id_usuario) REFERENCES usuarios(id)
        );
      `);
    }
  },
  {
    version: 5,
    nombre: 'anadir_estado_y_autor_a_preguntas',
    ejecutar(baseDatos) {
      // Las preguntas existentes quedan aprobadas por defecto para que sigan saliendo en los cuestionarios;
      // si se borra al autor, la pregunta se conserva sin autor (SET NULL) en lugar de eliminarse.
      // Los estados del CHECK se escriben a mano y no desde ESTADOS_PREGUNTA porque una migracion ya
      // aplicada no debe cambiar si la constante cambia; un estado nuevo exigira otra migracion
      baseDatos.exec(`
        ALTER TABLE preguntas
          ADD COLUMN estado TEXT NOT NULL DEFAULT 'aprobada'
          CHECK (estado IN ('aprobada', 'pendiente', 'rechazada'));

        ALTER TABLE preguntas
          ADD COLUMN id_usuario INTEGER
          CONSTRAINT fk_preguntas_autor REFERENCES usuarios(id)
          ON DELETE SET NULL;

        ALTER TABLE preguntas ADD COLUMN fecha_creacion TEXT;

        UPDATE preguntas
        SET fecha_creacion = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE fecha_creacion IS NULL;

        CREATE INDEX IF NOT EXISTS idx_preguntas_tematica_estado
          ON preguntas(id_tematica, estado);
        CREATE INDEX IF NOT EXISTS idx_preguntas_estado_fecha_creacion
          ON preguntas(estado, fecha_creacion);
      `);
    }
  },
  {
    version: 6,
    nombre: 'completar_fecha_e_indices_de_preguntas',
    ejecutar(baseDatos) {
      // Las bases que ya aplicaron la version 5 no vuelven a crear columnas y reciben el backfill pendiente.
      baseDatos.exec(`
        UPDATE preguntas
        SET fecha_creacion = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE fecha_creacion IS NULL;

        CREATE INDEX IF NOT EXISTS idx_preguntas_tematica_estado
          ON preguntas(id_tematica, estado);
        CREATE INDEX IF NOT EXISTS idx_preguntas_estado_fecha_creacion
          ON preguntas(estado, fecha_creacion);
      `);
    }
  }
];

// Ejecuta las migraciones pendientes en orden dentro de una transaccion y actualiza user_version
function ejecutarMigraciones(baseDatos) {
  const versionActual = baseDatos.pragma('user_version', { simple: true });

  for (const migracion of migraciones) {
    if (migracion.version > versionActual) {
      baseDatos.transaction(() => {
        migracion.ejecutar(baseDatos);
        baseDatos.pragma(`user_version = ${migracion.version}`);
      })();
    }
  }
}

module.exports = {
  migraciones,
  ejecutarMigraciones
};
