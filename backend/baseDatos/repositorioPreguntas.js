const { randomUUID } = require('node:crypto');

const ESTADOS_PREGUNTA = Object.freeze({
  aprobada: 'aprobada',
  pendiente: 'pendiente',
  rechazada: 'rechazada'
});

function crearRepositorioPreguntas(baseDatos) {
  const consultaPorTematica = baseDatos.prepare(
    `SELECT id, enunciado, opciones, respuesta_correcta AS respuestaCorrecta
     FROM preguntas
     WHERE id_tematica = ? AND estado = ?`
  );

  const insertar = baseDatos.prepare(`
    INSERT INTO preguntas (
      id,
      id_tematica,
      enunciado,
      opciones,
      respuesta_correcta,
      estado,
      id_usuario,
      fecha_creacion
    )
    VALUES (
      @id,
      @id_tematica,
      @enunciado,
      @opciones,
      @respuesta_correcta,
      @estado,
      @id_usuario,
      @fecha_creacion
    )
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
      const filas = consultaPorTematica.all(idTematica, ESTADOS_PREGUNTA.aprobada);
      return filas.map(formatearPregunta);
    },
    // Las preguntas de la carga inicial usan ids legibles (preg-fil-01); las nuevas usan un UUID
    // para no tener que calcular la siguiente secuencia de cada tematica
    crear({
      tematicaId,
      enunciado,
      opciones,
      respuestaCorrecta,
      estado,
      idUsuarioAutor,
      fechaCreacion
    }) {
      const id = `preg-${randomUUID()}`;

      insertar.run({
        id,
        id_tematica: tematicaId,
        enunciado,
        opciones: JSON.stringify(opciones),
        respuesta_correcta: respuestaCorrecta,
        estado,
        id_usuario: idUsuarioAutor,
        fecha_creacion: fechaCreacion.toISOString()
      });

      return { id, tematicaId, enunciado, opciones, respuestaCorrecta, estado };
    }
  };
}

module.exports = {
  crearRepositorioPreguntas,
  ESTADOS_PREGUNTA
};
