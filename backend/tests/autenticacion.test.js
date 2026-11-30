const { test } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const { crearAplicacion } = require('../app');
const { CLAVE_JWT } = require('../autenticacion/claveJwt');
const { requerirSesion, requerirRol } = require('../autenticacion/autenticacionMiddleware');
const { registrarYEntrar } = require('./utilidades');

// Datos de un usuario valido reutilizados en varios tests
const USUARIO_VALIDO = {
  nombre: 'Ana Garcia',
  correo: 'ana@ejemplo.com',
  contrasena: 'segura1234',
  rol: 'alumno'
};

function registro(aplicacion, datos) {
  return request(aplicacion).post('/api/auth/registro').send(datos);
}

function iniciarSesion(aplicacion, datos) {
  return request(aplicacion).post('/api/auth/login').send(datos);
}

function crearAplicacionProtegida() {
  const aplicacionPrueba = express();
  aplicacionPrueba.use(express.json());
  aplicacionPrueba.get('/protegido', requerirSesion, (peticion, respuesta) =>
    respuesta.json({ ok: true, usuario: peticion.usuario })
  );
  return aplicacionPrueba;
}

// --- REGISTRO ---

test('POST /api/auth/registro crea una cuenta y devuelve token y usuario sin contrasena', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await registro(aplicacion, USUARIO_VALIDO);

  assert.equal(respuesta.status, 201);
  assert.ok(typeof respuesta.body.token === 'string' && respuesta.body.token.length > 0);
  assert.equal(respuesta.body.usuario.nombre, 'Ana Garcia');
  assert.equal(respuesta.body.usuario.correo, 'ana@ejemplo.com');
  assert.equal(respuesta.body.usuario.rol, 'alumno');
  // La contrasena nunca debe aparecer en la respuesta
  assert.equal(respuesta.body.usuario.contrasena, undefined);
  assert.equal(respuesta.body.usuario.hash_contrasena, undefined);

  aplicacion.cerrar();
});

test('POST /api/auth/registro normaliza el correo (recorta espacios y pasa a minusculas)', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await registro(aplicacion, {
    ...USUARIO_VALIDO,
    correo: ' Ana@Correo.COM '
  });

  assert.equal(respuesta.status, 201);
  assert.equal(respuesta.body.usuario.correo, 'ana@correo.com');

  aplicacion.cerrar();
});

test('POST /api/auth/registro responde 409 si el correo ya existe (sin distinguir mayusculas)', async () => {
  const aplicacion = crearAplicacion();

  await registro(aplicacion, USUARIO_VALIDO).expect(201);
  const duplicado = await registro(aplicacion, { ...USUARIO_VALIDO, correo: 'ANA@EJEMPLO.COM' });

  assert.equal(duplicado.status, 409);
  assert.equal(duplicado.body.error, 'Ya existe una cuenta con ese correo');

  aplicacion.cerrar();
});

test('POST /api/auth/registro responde 409 en dos registros simultaneos con el mismo correo', async () => {
  const aplicacion = crearAplicacion();

  const [primero, segundo] = await Promise.all([
    registro(aplicacion, USUARIO_VALIDO),
    registro(aplicacion, { ...USUARIO_VALIDO, nombre: 'Otra Ana' })
  ]);

  const codigos = [primero.status, segundo.status].sort();
  assert.deepEqual(codigos, [201, 409]);

  aplicacion.cerrar();
});

test('POST /api/auth/registro responde 400 si el nombre tiene menos de 2 caracteres', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await registro(aplicacion, { ...USUARIO_VALIDO, nombre: 'A' });

  assert.equal(respuesta.status, 400);

  aplicacion.cerrar();
});

test('POST /api/auth/registro responde 400 si el nombre tiene mas de 50 caracteres', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await registro(aplicacion, {
    ...USUARIO_VALIDO,
    nombre: 'A'.repeat(51)
  });

  assert.equal(respuesta.status, 400);

  aplicacion.cerrar();
});

test('POST /api/auth/registro responde 400 si el correo no es valido', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await registro(aplicacion, { ...USUARIO_VALIDO, correo: 'no-es-un-correo' });

  assert.equal(respuesta.status, 400);

  aplicacion.cerrar();
});

test('POST /api/auth/registro responde 400 si la contrasena tiene menos de 8 caracteres', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await registro(aplicacion, { ...USUARIO_VALIDO, contrasena: '1234567' });

  assert.equal(respuesta.status, 400);

  aplicacion.cerrar();
});

test('POST /api/auth/registro responde 400 si el rol no es alumno ni docente', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await registro(aplicacion, { ...USUARIO_VALIDO, rol: 'admin' });

  assert.equal(respuesta.status, 400);

  aplicacion.cerrar();
});

test('POST /api/auth/registro cifra la contrasena (no la guarda en claro)', async () => {
  const aplicacion = crearAplicacion();
  await registro(aplicacion, USUARIO_VALIDO).expect(201);

  // Accede directamente a la base de datos para comprobar que el hash no es la contrasena en claro
  const fila = aplicacion.baseDatos.prepare('SELECT hash_contrasena FROM usuarios LIMIT 1').get();
  assert.ok(fila.hash_contrasena !== USUARIO_VALIDO.contrasena);
  // Los hashes de bcrypt empiezan por $2b$ o $2a$
  assert.ok(fila.hash_contrasena.startsWith('$2'));

  aplicacion.cerrar();
});

// --- LOGIN ---

test('POST /api/auth/login devuelve token y usuario con credenciales correctas', async () => {
  const aplicacion = crearAplicacion();
  await registro(aplicacion, USUARIO_VALIDO).expect(201);

  const respuesta = await iniciarSesion(aplicacion, {
    correo: USUARIO_VALIDO.correo,
    contrasena: USUARIO_VALIDO.contrasena
  });

  assert.equal(respuesta.status, 200);
  assert.ok(typeof respuesta.body.token === 'string');
  assert.equal(respuesta.body.usuario.correo, 'ana@ejemplo.com');
  assert.equal(respuesta.body.usuario.contrasena, undefined);

  aplicacion.cerrar();
});

test('POST /api/auth/login normaliza el correo con mayusculas y espacios', async () => {
  const aplicacion = crearAplicacion();
  await registro(aplicacion, USUARIO_VALIDO).expect(201);

  const respuesta = await iniciarSesion(aplicacion, {
    correo: ' ANA@EJEMPLO.COM ',
    contrasena: USUARIO_VALIDO.contrasena
  });

  assert.equal(respuesta.status, 200);

  aplicacion.cerrar();
});

test('POST /api/auth/login responde 401 si la contrasena es incorrecta', async () => {
  const aplicacion = crearAplicacion();
  await registro(aplicacion, USUARIO_VALIDO).expect(201);

  const respuesta = await iniciarSesion(aplicacion, {
    correo: USUARIO_VALIDO.correo,
    contrasena: 'contrasena-incorrecta'
  });

  assert.equal(respuesta.status, 401);
  assert.equal(respuesta.body.error, 'Correo o contrasena incorrectos');

  aplicacion.cerrar();
});

test('POST /api/auth/login responde 401 si el correo no existe', async () => {
  const aplicacion = crearAplicacion();
  const respuesta = await iniciarSesion(aplicacion, {
    correo: 'noexiste@ejemplo.com',
    contrasena: 'cualquier-contrasena'
  });

  assert.equal(respuesta.status, 401);
  assert.equal(respuesta.body.error, 'Correo o contrasena incorrectos');

  aplicacion.cerrar();
});

// --- MIDDLEWARE requerirSesion ---

test('requerirSesion adjunta peticion.usuario con id, nombre y rol cuando el token es valido', async () => {
  const aplicacionConAuth = crearAplicacion();
  const { token, usuario } = await registrarYEntrar(aplicacionConAuth, { rol: 'alumno' });
  const aplicacionPrueba = crearAplicacionProtegida();

  const respuesta = await request(aplicacionPrueba)
    .get('/protegido')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuesta.status, 200);
  assert.deepEqual(respuesta.body.usuario, {
    id: usuario.id,
    nombre: usuario.nombre,
    rol: usuario.rol
  });

  aplicacionConAuth.cerrar();
});

test('requerirSesion responde 401 si no hay token en la cabecera', async () => {
  const aplicacionPrueba = crearAplicacionProtegida();

  const respuesta = await request(aplicacionPrueba).get('/protegido');
  assert.equal(respuesta.status, 401);
  assert.equal(respuesta.body.error, 'Debes iniciar sesion');
});

test('requerirSesion responde 401 con un token manipulado', async () => {
  const aplicacionConAuth = crearAplicacion();
  const { token } = await registrarYEntrar(aplicacionConAuth, { rol: 'alumno' });
  const [cabecera, payload, firma] = token.split('.');

  const datosAlterados = {
    ...JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')),
    rol: 'docente'
  };
  const payloadManipulado = Buffer.from(JSON.stringify(datosAlterados)).toString('base64url');
  const tokenManipulado = `${cabecera}.${payloadManipulado}.${firma}`;

  const aplicacionPrueba = crearAplicacionProtegida();
  const respuesta = await request(aplicacionPrueba)
    .get('/protegido')
    .set('Authorization', `Bearer ${tokenManipulado}`);

  assert.equal(respuesta.status, 401);
  assert.equal(respuesta.body.error, 'Debes iniciar sesion');

  aplicacionConAuth.cerrar();
});

test('requerirSesion responde 401 con un token caducado', async () => {
  const tokenCaducado = jwt.sign({ id: 1, nombre: 'Test', rol: 'alumno' }, CLAVE_JWT, {
    expiresIn: -1
  });
  const aplicacionPrueba = crearAplicacionProtegida();

  const respuesta = await request(aplicacionPrueba)
    .get('/protegido')
    .set('Authorization', `Bearer ${tokenCaducado}`);

  assert.equal(respuesta.status, 401);
  assert.equal(respuesta.body.error, 'Debes iniciar sesion');
});

// --- MIDDLEWARE requerirRol ---

test('requerirRol responde 403 si el usuario no tiene el rol requerido', async () => {
  const aplicacionConAuth = crearAplicacion();
  const { token } = await registrarYEntrar(aplicacionConAuth, { rol: 'alumno' });

  const aplicacionPrueba = express();
  aplicacionPrueba.use(express.json());
  aplicacionPrueba.get(
    '/solo-docentes',
    requerirSesion,
    requerirRol('docente'),
    (peticion, respuesta) => respuesta.json({ ok: true })
  );

  const respuesta = await request(aplicacionPrueba)
    .get('/solo-docentes')
    .set('Authorization', `Bearer ${token}`);

  assert.equal(respuesta.status, 403);
  assert.equal(respuesta.body.error, 'No tienes permiso para esta accion');

  aplicacionConAuth.cerrar();
});
