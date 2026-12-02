const { randomUUID } = require('node:crypto');

function crearRepositorioPreguntas(baseDatos) {
  const consultaPorTematica = baseDatos.prepare(
    'SELECT id, enunciado, opciones, respuesta_correcta AS respuestaCorrecta FROM preguntas WHERE id_tematica = ?'
  );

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
    // Las preguntas de la carga inicial usan ids legibles (preg-fil-01); las nuevas usan un UUID
    // para no tener que calcular la siguiente secuencia de cada tematica
    crear({ tematicaId, enunciado, opciones, respuestaCorrecta }) {
      const pregunta = {
        id: `preg-${randomUUID()}`,
        tematicaId,
        enunciado,
        opciones,
        respuestaCorrecta
      };

      insertar.run({
        id: pregunta.id,
        id_tematica: tematicaId,
        enunciado,
        opciones: JSON.stringify(opciones),
        respuesta_correcta: respuestaCorrecta
      });

      return pregunta;
    }
  };
}

module.exports = {
  crearRepositorioPreguntas
};
