const datosPreguntas = require('../datos/preguntas.json');
const { ESTADOS_PREGUNTA, prepararInsercionPregunta } = require('./repositorioPreguntas');

function cargarDatosInicialesSiVacia(baseDatos) {
  const totalTematicas = baseDatos.prepare('SELECT COUNT(*) AS total FROM tematicas').get().total;

  if (totalTematicas > 0) {
    return;
  }

  const insertarTematica = baseDatos.prepare(`
    INSERT INTO tematicas (id, nombre, descripcion, logo)
    VALUES (@id, @nombre, @descripcion, @logo)
  `);

  const insertarPregunta = prepararInsercionPregunta(baseDatos);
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
        insertarPregunta({
          id: pregunta.id,
          tematicaId: categoria.id,
          enunciado: pregunta.enunciado,
          opciones: pregunta.opciones,
          respuestaCorrecta: pregunta.respuestaCorrecta,
          estado: ESTADOS_PREGUNTA.aprobada,
          fechaCreacion
        });
      }
    }
  })();
}

module.exports = {
  cargarDatosInicialesSiVacia
};
