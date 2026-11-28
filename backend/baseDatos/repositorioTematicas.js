function crearRepositorioTematicas(baseDatos) {
  const consultaTodas = baseDatos.prepare(
    'SELECT id, nombre, descripcion, logo FROM tematicas ORDER BY rowid ASC'
  );
  const consultaPorId = baseDatos.prepare(
    'SELECT id, nombre, descripcion, logo FROM tematicas WHERE id = ?'
  );

  return {
    obtenerTodas() {
      return consultaTodas.all();
    },
    obtenerPorId(id) {
      return consultaPorId.get(id);
    },
    obtenerPorNombre(nombre) {
      // Se filtra en JavaScript en lugar de usar COLLATE NOCASE en SQL porque SQLite
      // solo aplica comparacion insensible a mayusculas sobre caracteres ASCII y no gestiona tildes
      const nombreBuscado = String(nombre).toLocaleLowerCase();
      return (
        consultaTodas
          .all()
          .find((tematica) => tematica.nombre.toLocaleLowerCase() === nombreBuscado) || null
      );
    }
  };
}

module.exports = {
  crearRepositorioTematicas
};
