const { randomUUID } = require('node:crypto');

function crearRepositorioPreguntas(baseDatos) {
  const consultaPorTematica = baseDatos.prepare(
    `SELECT id, enunciado, opciones, respuesta_correcta AS respuestaCorrecta
    FROM preguntas WHERE id_tematica = ? AND estado = 'aprobada'`
  );
  const consultaPropuestasPendientes = baseDatos.prepare(`
    SELECT
      preguntas.id,
      preguntas.id_tematica AS tematicaId,
      tematicas.nombre AS tematicaNombre,
      preguntas.enunciado,
      preguntas.opciones,
      preguntas.respuesta_correcta AS respuestaCorrecta,
      usuarios.nombre AS autorNombre,
      preguntas.fecha_creacion AS fechaCreacion
    FROM preguntas
    JOIN tematicas ON tematicas.id = preguntas.id_tematica
    LEFT JOIN usuarios ON usuarios.id = preguntas.id_usuario_autor
    WHERE preguntas.estado = 'pendiente'
    ORDER BY preguntas.fecha_creacion ASC, preguntas.id ASC
  `);
  const revisarPropuesta = baseDatos.prepare(`
    UPDATE preguntas SET estado = ?
    WHERE id = ? AND estado = 'pendiente'
  `);

  const insertar = baseDatos.prepare(`
    INSERT INTO preguntas (id, id_tematica, enunciado, opciones, respuesta_correcta)
    VALUES (@id, @id_tematica, @enunciado, @opciones, @respuesta_correcta)
  `);

  function formatearPregunta(fila) {
    if (!fila) {
      return null;
    }

    return {
      id: fila.id,
      enunciado: fila.enunciado,
      opciones: JSON.parse(fila.opciones),
      respuestaCorrecta: fila.respuestaCorrecta
    };
  }

  return {
    obtenerPorTematica(idTematica) {
      const filas = consultaPorTematica.all(idTematica);
      return filas.map(formatearPregunta);
    },
    obtenerPropuestasPendientes() {
      return consultaPropuestasPendientes.all().map((fila) => ({
        ...fila,
        opciones: JSON.parse(fila.opciones)
      }));
    },
    revisarPropuesta(id, estado) {
      const resultado = revisarPropuesta.run(estado, id);
      return resultado.changes === 1 ? { id, estado } : null;
    },
    // Las preguntas de la carga inicial usan ids legibles (preg-fil-01); las nuevas usan un UUID
    // para no tener que calcular la siguiente secuencia de cada tematica
    crear({ tematicaId, enunciado, opciones, respuestaCorrecta }) {
      const id = `preg-${randomUUID()}`;

      insertar.run({
        id,
        id_tematica: tematicaId,
        enunciado,
        opciones: JSON.stringify(opciones),
        respuesta_correcta: respuestaCorrecta
      });

      return { id, tematicaId, enunciado, opciones, respuestaCorrecta };
    }
  };
}

module.exports = {
  crearRepositorioPreguntas
};
