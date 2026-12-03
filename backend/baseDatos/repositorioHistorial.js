const PREFIJO_ID = 'hist-';

function crearRepositorioHistorial(baseDatos) {
  const insertar = baseDatos.prepare(`
    INSERT INTO historial (id, fecha, id_tematica, nombre_tematica, aciertos, total, nota, id_usuario)
    VALUES (@id, @fecha, @id_tematica, @nombre_tematica, @aciertos, @total, @nota, @id_usuario)
  `);

  const consultaPorUsuario = baseDatos.prepare(`
    SELECT id, fecha, id_tematica AS tematicaId, nombre_tematica AS tematicaNombre, aciertos, total, nota
    FROM historial
    WHERE id_usuario = @idUsuario
    ORDER BY rowid ASC
  `);

  // Extrae la parte numerica del id (tras el prefijo) para continuar la secuencia tras reiniciar
  const consultaMaximoId = baseDatos.prepare(
    `SELECT MAX(CAST(substr(id, ${PREFIJO_ID.length + 1}) AS INTEGER)) AS maximoId FROM historial`
  );

  return {
    guardar({ id, fecha, tematica, aciertos, total, nota, idUsuario }) {
      const entrada = {
        id,
        fecha: fecha.toISOString(),
        tematicaId: tematica.id,
        tematicaNombre: tematica.nombre,
        aciertos,
        total,
        nota
      };

      insertar.run({
        id: entrada.id,
        fecha: entrada.fecha,
        id_tematica: entrada.tematicaId,
        nombre_tematica: entrada.tematicaNombre,
        aciertos: entrada.aciertos,
        total: entrada.total,
        nota: entrada.nota,
        id_usuario: idUsuario ?? null
      });

      return entrada;
    },
    obtenerPorUsuario(idUsuario) {
      return consultaPorUsuario.all({ idUsuario });
    },
    obtenerSiguienteId() {
      const fila = consultaMaximoId.get();
      const siguiente = (fila?.maximoId || 0) + 1;
      return `${PREFIJO_ID}${siguiente}`;
    }
  };
}

module.exports = {
  crearRepositorioHistorial
};
