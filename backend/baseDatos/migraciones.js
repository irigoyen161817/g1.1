// Lista ordenada de migraciones versionadas del esquema de SQLite para usuarios
// Cada migracion tiene un numero de version incremental unico y no debe modificarse una vez añadida
const migraciones = [
  {
    version: 1,
    nombre: 'crear_tabla_usuarios',
    ejecutar(baseDatos) {
      baseDatos.exec(`
        CREATE TABLE IF NOT EXISTS usuarios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          nombre TEXT NOT NULL,
          correo TEXT NOT NULL UNIQUE,
          hash_contrasena TEXT NOT NULL,
          rol TEXT NOT NULL CHECK(rol IN ('alumno', 'docente')),
          fecha_creacion TEXT NOT NULL
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_usuarios_correo ON usuarios(correo);
      `);
    }
  }
];

// Ejecuta las migraciones pendientes en orden y actualiza el pragma user_version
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
