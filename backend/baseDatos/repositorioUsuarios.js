function crearRepositorioUsuarios(baseDatos) {
  const insertar = baseDatos.prepare(`
    INSERT INTO usuarios (nombre, correo, hash_contrasena, rol, fecha_creacion)
    VALUES (@nombre, @correo, @hash_contrasena, @rol, @fecha_creacion)
  `);

  const consultaPorCorreo = baseDatos.prepare(
    'SELECT id, nombre, correo, hash_contrasena, rol FROM usuarios WHERE correo = ?'
  );

  const consultaPorId = baseDatos.prepare(
    'SELECT id, nombre, correo, rol FROM usuarios WHERE id = ?'
  );

  return {
    // Guarda un nuevo usuario y devuelve el id generado
    guardar({ nombre, correo, hashContrasena, rol }) {
      const resultado = insertar.run({
        nombre,
        correo,
        hash_contrasena: hashContrasena,
        rol,
        fecha_creacion: new Date().toISOString()
      });

      return { id: resultado.lastInsertRowid, nombre, correo, rol };
    },

    obtenerPorCorreo(correo) {
      return consultaPorCorreo.get(correo) ?? null;
    },

    obtenerPorId(id) {
      return consultaPorId.get(id) ?? null;
    }
  };
}

module.exports = { crearRepositorioUsuarios };
