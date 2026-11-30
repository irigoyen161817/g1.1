const PREFIJO_ID = 'hist-';

function crearRepositorioHistorial(baseDatos) {
  const insertar = baseDatos.prepare(`
    INSERT INTO historial (id, fecha, id_tematica, nombre_tematica, aciertos, total, nota)
    VALUES (@id, @fecha, @id_tematica, @nombre_tematica, @aciertos, @total, @nota)
  `);

  const consultaTodas = baseDatos.prepare(`
    SELECT id, fecha, id_tematica AS tematicaId, nombre_tematica AS tematicaNombre, aciertos, total, nota
    FROM historial
    ORDER BY rowid ASC
  `);

  // Extrae la parte numerica del id (tras el prefijo) para continuar la secuencia tras reiniciar
  const consultaMaximoId = baseDatos.prepare(
    `SELECT MAX(CAST(substr(id, ${PREFIJO_ID.length + 1}) AS INTEGER)) AS maximoId FROM historial`
  );

  return {
    guardar({ id, fecha, tematicaId, tematicaNombre, aciertos, total, nota }) {
      const entrada = {
        id,
        fecha: fecha ?? new Date().toISOString(),
        tematicaId,
        tematicaNombre,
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
        nota: entrada.nota
      });

      return entrada;
    },
    obtenerTodas() {
      return consultaTodas.all();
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
