const { randomUUID } = require('node:crypto');

const ESTADOS_PREGUNTA = Object.freeze({
  aprobada: 'aprobada',
  pendiente: 'pendiente',
  rechazada: 'rechazada'
});

// La carga inicial y el repositorio comparten la misma insercion para que una columna nueva
// de preguntas solo haya que anadirla aqui
function prepararInsercionPregunta(baseDatos) {
  const sentencia = baseDatos.prepare(`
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

  return ({
    id,
    tematicaId,
    enunciado,
    opciones,
    respuestaCorrecta,
    estado,
    idUsuarioAutor = null,
    fechaCreacion
  }) =>
    sentencia.run({
      id,
      id_tematica: tematicaId,
      enunciado,
      opciones: JSON.stringify(opciones),
      respuesta_correcta: respuestaCorrecta,
      estado,
      id_usuario: idUsuarioAutor,
      fecha_creacion: fechaCreacion
    });
}

function crearRepositorioPreguntas(baseDatos) {
  const consultaPorTematica = baseDatos.prepare(
    `SELECT id, enunciado, opciones, respuesta_correcta AS respuestaCorrecta
     FROM preguntas
     WHERE id_tematica = ? AND estado = ?`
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
    LEFT JOIN usuarios ON usuarios.id = preguntas.id_usuario
    WHERE preguntas.estado = ?
    ORDER BY preguntas.fecha_creacion ASC, preguntas.id ASC
  `);
  const actualizarEstadoPropuesta = baseDatos.prepare(`
    UPDATE preguntas SET estado = ?
    WHERE id = ? AND estado = ?
  `);

  const insertar = prepararInsercionPregunta(baseDatos);

  function deserializarOpciones(fila) {
    return { ...fila, opciones: JSON.parse(fila.opciones) };
  }

  return {
    obtenerPorTematica(idTematica) {
      const filas = consultaPorTematica.all(idTematica, ESTADOS_PREGUNTA.aprobada);
      return filas.map(deserializarOpciones);
    },
    obtenerPropuestasPendientes() {
      return consultaPropuestasPendientes.all(ESTADOS_PREGUNTA.pendiente).map(deserializarOpciones);
    },
    revisarPropuesta(id, estado) {
      // El UPDATE solo afecta a la fila si sigue pendiente, asi que una propuesta inexistente o ya
      // revisada no cambia ninguna fila; comprobarlo en la misma sentencia evita que dos docentes
      // que revisan a la vez se pisen, como ocurriria con un SELECT previo
      const resultado = actualizarEstadoPropuesta.run(estado, id, ESTADOS_PREGUNTA.pendiente);
      return resultado.changes === 1 ? { id, estado } : null;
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
      fechaCreacion = new Date().toISOString()
    }) {
      const id = `preg-${randomUUID()}`;

      insertar({
        id,
        tematicaId,
        enunciado,
        opciones,
        respuestaCorrecta,
        estado,
        idUsuarioAutor,
        fechaCreacion
      });

      return { id, tematicaId, enunciado, opciones, respuestaCorrecta, estado };
    }
  };
}

module.exports = {
  crearRepositorioPreguntas,
  prepararInsercionPregunta,
  ESTADOS_PREGUNTA
};
