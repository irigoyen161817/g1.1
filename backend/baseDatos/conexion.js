const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { ejecutarMigraciones } = require('./migraciones');
const { cargarDatosInicialesSiVacia } = require('./cargaInicial');

const RUTA_BASE_DATOS_POR_DEFECTO = path.join(__dirname, '..', 'datos', 'eduquest.db');
const RUTA_BASE_DATOS_MEMORIA = ':memory:';

// Inicializa la conexion SQLite, activa claves foraneas y WAL, y aplica migraciones y carga inicial
function inicializarBaseDatos(ruta = RUTA_BASE_DATOS_POR_DEFECTO) {
  const esFichero = ruta !== RUTA_BASE_DATOS_MEMORIA;
  if (esFichero) {
    const carpeta = path.dirname(ruta);
    if (!fs.existsSync(carpeta)) {
      fs.mkdirSync(carpeta, { recursive: true });
    }
  }

  const baseDatos = new Database(ruta);
  baseDatos.pragma('foreign_keys = ON');

  if (esFichero) {
    baseDatos.pragma('journal_mode = WAL');
  }

  ejecutarMigraciones(baseDatos);
  cargarDatosInicialesSiVacia(baseDatos);

  return baseDatos;
}

module.exports = {
  inicializarBaseDatos,
  RUTA_BASE_DATOS_POR_DEFECTO,
  RUTA_BASE_DATOS_MEMORIA
};
