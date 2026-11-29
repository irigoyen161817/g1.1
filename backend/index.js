const path = require('path');
const { crearAplicacion } = require('./app');

const PUERTO = process.env.PUERTO || 3000;
const RUTA_BASE_DATOS = process.env.RUTA_BASE_DATOS || path.join(__dirname, 'datos', 'eduquest.db');

crearAplicacion({ rutaBaseDatos: RUTA_BASE_DATOS }).listen(PUERTO, () => {
  console.log(`Servidor backend escuchando en http://localhost:${PUERTO}`);
});
