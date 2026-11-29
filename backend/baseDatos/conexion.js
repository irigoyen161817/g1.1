const path = require('path');
const Database = require('better-sqlite3');
const { ejecutarMigraciones } = require('./migraciones');

const RUTA_BASE_DATOS_POR_DEFECTO = path.join(__dirname, '..', 'datos', 'eduquest.db');

// Inicializa la conexion SQLite, activa claves foraneas y aplica migraciones
function inicializarBaseDatos(ruta = RUTA_BASE_DATOS_POR_DEFECTO) {
  const baseDatos = new Database(ruta);
  baseDatos.pragma('foreign_keys = ON');

  // WAL mejora el rendimiento de escritura en fichero; en memoria no aplica
  if (ruta !== ':memory:') {
    baseDatos.pragma('journal_mode = WAL');
  }

  ejecutarMigraciones(baseDatos);

  return baseDatos;
}

module.exports = {
  inicializarBaseDatos,
  RUTA_BASE_DATOS_POR_DEFECTO
};
