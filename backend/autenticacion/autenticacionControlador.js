const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { crearRepositorioUsuarios } = require('../baseDatos/repositorioUsuarios');

// Si CLAVE_JWT no esta definida en produccion, se usa una clave de desarrollo y se avisa por consola
const CLAVE_JWT = process.env.CLAVE_JWT;
if (!CLAVE_JWT) {
  console.warn(
    '[auth] ADVERTENCIA: CLAVE_JWT no definida. Se usa una clave de desarrollo; no apta para produccion.'
  );
}
const claveJwt = CLAVE_JWT || 'clave-desarrollo-eduquest-no-usar-en-produccion';

const DURACION_TOKEN = '7d';
const SALT_ROUNDS = 10;

// Expresion regular para validar formato de correo electronico (RFC 5322 simplificado)
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Genera un token JWT con el id, nombre y rol del usuario
function generarToken(usuario) {
  return jwt.sign({ id: usuario.id, nombre: usuario.nombre, rol: usuario.rol }, claveJwt, {
    expiresIn: DURACION_TOKEN
  });
}

function crearRutasAuth(baseDatos) {
  const repositorioUsuarios = crearRepositorioUsuarios(baseDatos);

  // POST /api/auth/registro — crea una nueva cuenta de usuario
  async function registro(peticion, respuesta) {
    const { nombre, correo, contrasena, rol } = peticion.body ?? {};

    // Validar que nombre tenga entre 2 y 50 caracteres
    if (typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.trim().length > 50) {
      return respuesta.status(400).json({ error: 'El nombre debe tener entre 2 y 50 caracteres' });
    }

    // Validar formato de correo
    if (typeof correo !== 'string' || !REGEX_CORREO.test(correo.trim())) {
      return respuesta.status(400).json({ error: 'El correo no es valido' });
    }

    // Validar longitud minima de contrasena
    if (typeof contrasena !== 'string' || contrasena.length < 8) {
      return respuesta
        .status(400)
        .json({ error: 'La contrasena debe tener al menos 8 caracteres' });
    }

    // Validar que el rol sea alumno o docente
    if (rol !== 'alumno' && rol !== 'docente') {
      return respuesta.status(400).json({ error: 'El rol debe ser alumno o docente' });
    }

    // Normalizar el correo: recortar espacios y pasar a minusculas para evitar duplicados por mayusculas
    const correoNormalizado = correo.trim().toLowerCase();
    const nombreRecortado = nombre.trim();

    const usuarioExistente = repositorioUsuarios.obtenerPorCorreo(correoNormalizado);
    if (usuarioExistente) {
      return respuesta.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }

    const hashContrasena = await bcrypt.hash(contrasena, SALT_ROUNDS);
    const usuario = repositorioUsuarios.guardar({
      nombre: nombreRecortado,
      correo: correoNormalizado,
      hashContrasena,
      rol
    });

    const token = generarToken(usuario);
    return respuesta.status(201).json({
      token,
      usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol }
    });
  }

  // POST /api/auth/login — autentica al usuario y devuelve un token
  async function login(peticion, respuesta) {
    const { correo, contrasena } = peticion.body ?? {};

    if (typeof correo !== 'string' || typeof contrasena !== 'string') {
      return respuesta.status(401).json({ error: 'Correo o contrasena incorrectos' });
    }

    // Normalizar correo antes de buscarlo (igual que en el registro)
    const correoNormalizado = correo.trim().toLowerCase();
    const usuario = repositorioUsuarios.obtenerPorCorreo(correoNormalizado);

    // Si el usuario no existe o la contrasena no coincide, mismo mensaje para no filtrar informacion
    if (!usuario) {
      return respuesta.status(401).json({ error: 'Correo o contrasena incorrectos' });
    }

    const contrasenaCorrecta = await bcrypt.compare(contrasena, usuario.hash_contrasena);
    if (!contrasenaCorrecta) {
      return respuesta.status(401).json({ error: 'Correo o contrasena incorrectos' });
    }

    const token = generarToken(usuario);
    return respuesta.status(200).json({
      token,
      usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol }
    });
  }

  return { registro, login };
}

module.exports = { crearRutasAuth };
