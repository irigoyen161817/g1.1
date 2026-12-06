const datosPreguntas = require('../datos/preguntas.json');
const { ESTADOS_PREGUNTA } = require('./repositorioPreguntas');

function cargarDatosInicialesSiVacia(baseDatos) {
  const totalTematicas = baseDatos.prepare('SELECT COUNT(*) AS total FROM tematicas').get().total;

  if (totalTematicas > 0) {
    return;
  }

  const insertarTematica = baseDatos.prepare(`
    INSERT INTO tematicas (id, nombre, descripcion, logo)
    VALUES (@id, @nombre, @descripcion, @logo)
  `);

  const insertarPregunta = baseDatos.prepare(`
    INSERT INTO preguntas (
      id,
      id_tematica,
      enunciado,
      opciones,
      respuesta_correcta,
      estado,
      fecha_creacion
    )
    VALUES (
      @id,
      @id_tematica,
      @enunciado,
      @opciones,
      @respuesta_correcta,
      @estado,
      @fecha_creacion
    )
  `);
  const fechaCreacion = new Date().toISOString();

  baseDatos.transaction(() => {
    for (const categoria of datosPreguntas.categorias) {
      insertarTematica.run({
        id: categoria.id,
        nombre: categoria.nombre,
        descripcion: categoria.descripcion,
        logo: categoria.logo
      });

      for (const pregunta of categoria.preguntas) {
        insertarPregunta.run({
          id: pregunta.id,
          id_tematica: categoria.id,
          enunciado: pregunta.enunciado,
          opciones: JSON.stringify(pregunta.opciones),
          respuesta_correcta: pregunta.respuestaCorrecta,
          estado: ESTADOS_PREGUNTA.aprobada,
          fecha_creacion: fechaCreacion
        });
      }
    }
  })();
}

module.exports = {
  cargarDatosInicialesSiVacia
};
