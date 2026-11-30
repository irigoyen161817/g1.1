const jwt = require('jsonwebtoken');
const { CLAVE_JWT } = require('./claveJwt');

const PREFIJO_BEARER = 'Bearer ';

// Middleware que exige que la peticion incluya un token JWT valido en la cabecera Authorization
// Si el token falta, es invalido o ha caducado, responde 401 y no llama a next
function requerirSesion(peticion, respuesta, siguiente) {
  const cabecera = peticion.headers['authorization'];

  if (!cabecera || !cabecera.startsWith(PREFIJO_BEARER)) {
    return respuesta.status(401).json({ error: 'Debes iniciar sesion' });
  }

  const token = cabecera.slice(PREFIJO_BEARER.length);

  try {
    const datos = jwt.verify(token, CLAVE_JWT, { algorithms: ['HS256'] });
    // Adjunta los datos del usuario al objeto de peticion para que los siguientes handlers lo usen
    peticion.usuario = { id: datos.id, nombre: datos.nombre, rol: datos.rol };
    return siguiente();
  } catch {
    // jwt.verify lanza si el token es invalido o ha caducado
    return respuesta.status(401).json({ error: 'Debes iniciar sesion' });
  }
}

// Fabrica de middlewares que restringe el acceso segun el rol del usuario autenticado
// requerirSesion debe ejecutarse antes que este middleware
function requerirRol(...roles) {
  return function (peticion, respuesta, siguiente) {
    if (!peticion.usuario || !roles.includes(peticion.usuario.rol)) {
      return respuesta.status(403).json({ error: 'No tienes permiso para esta accion' });
    }
    return siguiente();
  };
}

module.exports = { requerirSesion, requerirRol };
