const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { crearRepositorioUsuarios } = require('../baseDatos/repositorioUsuarios');
const { CLAVE_JWT } = require('./claveJwt');

const DURACION_TOKEN = '7d';
const RONDAS_CIFRADO = 10;
const MENSAJE_CREDENCIALES_INVALIDAS = 'Correo o contrasena incorrectos';
const MENSAJE_CORREO_DUPLICADO = 'Ya existe una cuenta con ese correo';

// Hash ficticio con el mismo coste para igualar el tiempo de respuesta cuando el correo no existe
const HASH_FICTICIO = bcrypt.hashSync('contrasena-ficticia-eduquest', RONDAS_CIFRADO);

// Expresion regular para validar formato de correo electronico (RFC 5322 simplificado)
const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Normaliza el correo recortando espacios y pasando a minusculas para evitar duplicados por mayusculas
function normalizarCorreo(correo) {
  return correo.trim().toLowerCase();
}

function usuarioPublico(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.rol
  };
}

function generarToken(usuario) {
  return jwt.sign({ id: usuario.id, nombre: usuario.nombre, rol: usuario.rol }, CLAVE_JWT, {
    expiresIn: DURACION_TOKEN
  });
}

function crearRutasAutenticacion(baseDatos) {
  const repositorioUsuarios = crearRepositorioUsuarios(baseDatos);

  async function registrarUsuario(peticion, respuesta) {
    const { nombre, correo, contrasena, rol } = peticion.body ?? {};

    if (typeof nombre !== 'string' || nombre.trim().length < 2 || nombre.trim().length > 50) {
      return respuesta.status(400).json({ error: 'El nombre debe tener entre 2 y 50 caracteres' });
    }

    if (typeof correo !== 'string' || !REGEX_CORREO.test(correo.trim())) {
      return respuesta.status(400).json({ error: 'El correo no es valido' });
    }

    if (typeof contrasena !== 'string' || contrasena.length < 8) {
      return respuesta
        .status(400)
        .json({ error: 'La contrasena debe tener al menos 8 caracteres' });
    }

    if (rol !== 'alumno' && rol !== 'docente') {
      return respuesta.status(400).json({ error: 'El rol debe ser alumno o docente' });
    }

    const correoNormalizado = normalizarCorreo(correo);
    const nombreRecortado = nombre.trim();

    const usuarioExistente = repositorioUsuarios.obtenerPorCorreo(correoNormalizado);
    if (usuarioExistente) {
      return respuesta.status(409).json({ error: MENSAJE_CORREO_DUPLICADO });
    }

    const hashContrasena = await bcrypt.hash(contrasena, RONDAS_CIFRADO);

    let usuario;
    try {
      usuario = repositorioUsuarios.guardar({
        nombre: nombreRecortado,
        correo: correoNormalizado,
        hashContrasena,
        rol
      });
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return respuesta.status(409).json({ error: MENSAJE_CORREO_DUPLICADO });
      }
      throw error;
    }

    const token = generarToken(usuario);
    return respuesta.status(201).json({
      token,
      usuario: usuarioPublico(usuario)
    });
  }

  async function iniciarSesion(peticion, respuesta) {
    const { correo, contrasena } = peticion.body ?? {};

    if (typeof correo !== 'string' || typeof contrasena !== 'string') {
      return respuesta.status(401).json({ error: MENSAJE_CREDENCIALES_INVALIDAS });
    }

    const correoNormalizado = normalizarCorreo(correo);
    const usuario = repositorioUsuarios.obtenerPorCorreo(correoNormalizado);

    const hashComparar = usuario?.hash_contrasena ?? HASH_FICTICIO;
    const contrasenaCorrecta = await bcrypt.compare(contrasena, hashComparar);

    if (!usuario || !contrasenaCorrecta) {
      return respuesta.status(401).json({ error: MENSAJE_CREDENCIALES_INVALIDAS });
    }

    const token = generarToken(usuario);
    return respuesta.status(200).json({
      token,
      usuario: usuarioPublico(usuario)
    });
  }

  return { registrarUsuario, iniciarSesion };
}

module.exports = { crearRutasAutenticacion };
