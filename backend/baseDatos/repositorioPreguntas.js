function crearRepositorioPreguntas(baseDatos) {
  const consultaPorTematica = baseDatos.prepare(
    'SELECT id, enunciado, opciones, respuesta_correcta AS respuestaCorrecta FROM preguntas WHERE id_tematica = ?'
  );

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
    }
  };
}

module.exports = {
  crearRepositorioPreguntas
};
