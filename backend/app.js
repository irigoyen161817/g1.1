const express = require('express');
const cors = require('cors');
const { inicializarBaseDatos, RUTA_BASE_DATOS_MEMORIA } = require('./baseDatos/conexion');
const { crearRepositorioTematicas } = require('./baseDatos/repositorioTematicas');
const { crearRepositorioPreguntas, ESTADOS_PREGUNTA } = require('./baseDatos/repositorioPreguntas');
const { crearRepositorioHistorial } = require('./baseDatos/repositorioHistorial');
const { crearRepositorioProgreso } = require('./baseDatos/repositorioProgreso');
const { actualizarProgreso } = require('./logica/progreso');
const { obtenerRachaVigente } = require('./logica/racha');
const { obtenerLogrosConEstado, obtenerLogrosNuevos } = require('./logica/logros');
const { crearRutasAutenticacion } = require('./autenticacion/autenticacionControlador');
const { requerirSesion, requerirRol } = require('./autenticacion/autenticacionMiddleware');
const { validarDatosPregunta, NUMERO_OPCIONES } = require('./logica/validarPregunta');

const PREGUNTAS_POR_CUESTIONARIO = 5;
const OPCIONES_POR_PREGUNTA = NUMERO_OPCIONES;
const ERROR_TEMATICA_NO_EXISTE = { error: 'La tematica solicitada no existe' };

// Agrupa las entradas del historial por tematica y calcula metricas acumuladas (totalTests y notaMedia)
function calcularEstadisticasHistorial(entradasHistorial) {
  const acumuladosPorTematica = {};

  for (const entrada of entradasHistorial) {
    const { tematicaId, tematicaNombre, nota } = entrada;

    if (!acumuladosPorTematica[tematicaId]) {
      acumuladosPorTematica[tematicaId] = {
        tematicaId,
        tematicaNombre,
        totalTests: 0,
        sumaNotas: 0
      };
    }

    acumuladosPorTematica[tematicaId].totalTests += 1;
    acumuladosPorTematica[tematicaId].sumaNotas += nota;
  }

  return Object.values(acumuladosPorTematica).map(
    ({ tematicaId, tematicaNombre, totalTests, sumaNotas }) => ({
      tematicaId,
      tematicaNombre,
      totalTests,
      notaMedia: Number((sumaNotas / totalTests).toFixed(1))
    })
  );
}

function calcularEstadisticasLogros(entradasHistorial, progreso, tematicasDisponibles) {
  return {
    cuestionariosCompletados: entradasHistorial.length,
    notaMaxima: entradasHistorial.reduce((notaMaxima, { nota }) => Math.max(notaMaxima, nota), 0),
    mejorRacha: progreso?.mejorRacha ?? 0,
    tematicasJugadas: [...new Set(entradasHistorial.map(({ tematicaId }) => tematicaId))],
    tematicasDisponibles,
    puntosTotales: progreso?.puntosTotales ?? 0
  };
}

function crearAplicacion({
  rutaBaseDatos = RUTA_BASE_DATOS_MEMORIA,
  obtenerAhora = () => new Date()
} = {}) {
  const aplicacion = express();
  const baseDatos = inicializarBaseDatos(rutaBaseDatos);
  const repositorioTematicas = crearRepositorioTematicas(baseDatos);
  const repositorioPreguntas = crearRepositorioPreguntas(baseDatos);
  const repositorioHistorial = crearRepositorioHistorial(baseDatos);
  const repositorioProgreso = crearRepositorioProgreso(baseDatos);
  const { registrarUsuario, iniciarSesion } = crearRutasAutenticacion(baseDatos);

  aplicacion.baseDatos = baseDatos;
  aplicacion.cerrar = () => baseDatos.close();

  aplicacion.use(cors());
  aplicacion.use(express.json());

  aplicacion.get('/', (peticion, respuesta) => {
    respuesta.send('Servidor backend funcionando correctamente');
  });

  aplicacion.get('/api/mensajes', (peticion, respuesta) => {
    respuesta.json({
      estado: 'conectado',
      mensaje: 'Servidor backend conectado exitosamente con el frontend',
      marcaTiempo: new Date().toISOString()
    });
  });

  aplicacion.post('/api/auth/registro', registrarUsuario);
  aplicacion.post('/api/auth/login', iniciarSesion);

  function responderCreacionPregunta(peticion, respuesta, estado) {
    const { error, datos } = validarDatosPregunta(peticion.body);

    if (error) {
      respuesta.status(400).json({ error });
      return;
    }

    if (!repositorioTematicas.obtenerPorId(datos.tematicaId)) {
      respuesta.status(404).json(ERROR_TEMATICA_NO_EXISTE);
      return;
    }

    try {
      const pregunta = repositorioPreguntas.crear({
        ...datos,
        estado,
        idUsuarioAutor: peticion.usuario.id,
        fechaCreacion: obtenerAhora().toISOString()
      });

      respuesta.status(201).json(pregunta);
    } catch (error) {
      console.error('Error al crear la pregunta:', error);
      respuesta.status(500).json({ error: 'No se pudo crear la pregunta' });
    }
  }

  function registrarPartida({ idUsuario, tematica, aciertos, total, nota, tematicasDisponibles }) {
    const ahora = obtenerAhora();

    // Mantener progreso e historial juntos evita guardar racha o puntos sin la partida correspondiente.
    return baseDatos.transaction(() => {
      const progreso = repositorioProgreso.obtener(idUsuario);
      const estadisticasAnteriores = calcularEstadisticasLogros(
        repositorioHistorial.obtenerPorUsuario(idUsuario),
        progreso,
        tematicasDisponibles
      );
      const resultadoProgreso = actualizarProgreso(progreso, aciertos, ahora);

      repositorioProgreso.guardar({
        idUsuario,
        ...resultadoProgreso.progreso
      });

      repositorioHistorial.guardar({
        id: repositorioHistorial.obtenerSiguienteId(),
        fecha: ahora,
        tematica,
        aciertos,
        total,
        nota,
        idUsuario
      });

      const estadisticasActuales = calcularEstadisticasLogros(
        repositorioHistorial.obtenerPorUsuario(idUsuario),
        resultadoProgreso.progreso,
        tematicasDisponibles
      );

      return {
        ...resultadoProgreso,
        gamificacion: {
          ...resultadoProgreso.gamificacion,
          logrosNuevos: obtenerLogrosNuevos(estadisticasAnteriores, estadisticasActuales)
        }
      };
    })();
  }

  aplicacion.get('/api/tematicas', (peticion, respuesta) => {
    const tematicas = repositorioTematicas.obtenerTodas();
    respuesta.json(tematicas);
  });

  aplicacion.get('/api/preguntas', (peticion, respuesta) => {
    const { tematica, id } = peticion.query;
    let categoria = null;

    if (id) {
      categoria = repositorioTematicas.obtenerPorId(String(id));
    } else if (tematica) {
      categoria = repositorioTematicas.obtenerPorNombre(String(tematica));
    }

    if (!categoria) {
      respuesta.status(404).json(ERROR_TEMATICA_NO_EXISTE);
      return;
    }

    const preguntas = repositorioPreguntas.obtenerPorTematica(categoria.id);
    const preguntasPublicas = [...preguntas]
      .sort(() => Math.random() - 0.5)
      .slice(0, PREGUNTAS_POR_CUESTIONARIO)
      .map((pregunta) => {
        const preguntaPublica = { ...pregunta };
        delete preguntaPublica.respuestaCorrecta;
        return preguntaPublica;
      });

    respuesta.json(preguntasPublicas);
  });

  aplicacion.post(
    '/api/preguntas',
    requerirSesion,
    requerirRol('docente'),
    (peticion, respuesta) => {
      responderCreacionPregunta(peticion, respuesta, ESTADOS_PREGUNTA.aprobada);
    }
  );

  aplicacion.post(
    '/api/propuestas',
    requerirSesion,
    requerirRol('alumno'),
    (peticion, respuesta) => {
      responderCreacionPregunta(peticion, respuesta, ESTADOS_PREGUNTA.pendiente);
    }
  );

  aplicacion.get(
    '/api/propuestas',
    requerirSesion,
    requerirRol('docente'),
    (peticion, respuesta) => {
      try {
        respuesta.json(repositorioPreguntas.obtenerPropuestasPendientes());
      } catch (error) {
        console.error('Error al obtener las propuestas:', error);
        respuesta.status(500).json({ error: 'No se pudieron obtener las propuestas' });
      }
    }
  );

  aplicacion.patch(
    '/api/propuestas/:id',
    requerirSesion,
    requerirRol('docente'),
    (peticion, respuesta) => {
      const { estado } = peticion.body ?? {};

      if (![ESTADOS_PREGUNTA.aprobada, ESTADOS_PREGUNTA.rechazada].includes(estado)) {
        respuesta.status(400).json({
          error: "El estado debe ser 'aprobada' o 'rechazada'"
        });
        return;
      }

      try {
        const propuesta = repositorioPreguntas.revisarPropuesta(peticion.params.id, estado);

        if (!propuesta) {
          respuesta.status(404).json({
            error: 'La propuesta no existe o ya fue revisada'
          });
          return;
        }

        respuesta.json(propuesta);
      } catch (error) {
        console.error('Error al revisar la propuesta:', error);
        respuesta.status(500).json({ error: 'No se pudo revisar la propuesta' });
      }
    }
  );

  aplicacion.post('/api/corregir', requerirSesion, requerirRol('alumno'), (peticion, respuesta) => {
    const { tematicaId, respuestas } = peticion.body ?? {};

    if (
      !tematicaId ||
      !Array.isArray(respuestas) ||
      !respuestas.every((elemento) => elemento && typeof elemento === 'object')
    ) {
      respuesta.status(400).json({
        error: 'El cuerpo de la peticion es invalido'
      });
      return;
    }

    const tematica = repositorioTematicas.obtenerPorId(String(tematicaId));

    if (!tematica) {
      respuesta.status(404).json(ERROR_TEMATICA_NO_EXISTE);
      return;
    }

    const preguntasDeTematica = repositorioPreguntas.obtenerPorTematica(tematica.id);

    // GET /api/preguntas sirve un subconjunto de la tematica, asi que se esperan tantas respuestas
    // como preguntas tiene un cuestionario (o todas si la tematica tiene menos), no el total
    const respuestasEsperadas = Math.min(PREGUNTAS_POR_CUESTIONARIO, preguntasDeTematica.length);

    if (respuestas.length !== respuestasEsperadas) {
      respuesta.status(400).json({
        error: `Se esperaban ${respuestasEsperadas} respuestas y se han recibido ${respuestas.length}`
      });
      return;
    }

    const idsPreguntasUnicos = new Set(respuestas.map(({ idPregunta }) => idPregunta));

    if (idsPreguntasUnicos.size !== respuestas.length) {
      respuesta.status(400).json({
        error: 'Las respuestas contienen preguntas duplicadas'
      });
      return;
    }

    const tieneIndicesValidos = respuestas.every(
      ({ indiceRespuesta }) =>
        Number.isInteger(indiceRespuesta) &&
        indiceRespuesta >= 0 &&
        indiceRespuesta < OPCIONES_POR_PREGUNTA
    );

    if (!tieneIndicesValidos) {
      respuesta.status(400).json({
        error: `Los indices de respuesta deben ser numeros enteros entre 0 y ${OPCIONES_POR_PREGUNTA - 1}`
      });
      return;
    }

    const detalle = [];

    for (const { idPregunta, indiceRespuesta } of respuestas) {
      const pregunta = preguntasDeTematica.find(({ id }) => id === idPregunta);

      if (!pregunta) {
        respuesta.status(404).json({
          error: 'La pregunta solicitada no existe'
        });
        return;
      }

      detalle.push({
        idPregunta,
        respuestaSeleccionada: indiceRespuesta,
        respuestaCorrecta: pregunta.respuestaCorrecta,
        esCorrecta: indiceRespuesta === pregunta.respuestaCorrecta
      });
    }

    const aciertos = detalle.filter(({ esCorrecta }) => esCorrecta).length;
    const fallos = detalle.length - aciertos;
    const nota = Number(((aciertos / detalle.length) * 10).toFixed(1));
    let resultadoProgreso;

    try {
      const tematicasDisponibles = repositorioTematicas.obtenerTodas().map(({ id }) => id);
      resultadoProgreso = registrarPartida({
        idUsuario: peticion.usuario.id,
        tematica,
        aciertos,
        total: detalle.length,
        nota,
        tematicasDisponibles
      });
    } catch (error) {
      console.error('Error al guardar la correccion:', error);
      respuesta.status(500).json({
        error: 'No se pudo guardar la correccion'
      });
      return;
    }

    respuesta.json({
      aciertos,
      fallos,
      nota,
      detalle,
      gamificacion: resultadoProgreso.gamificacion
    });
  });

  aplicacion.get('/api/historial', requerirSesion, requerirRol('alumno'), (peticion, respuesta) => {
    const listaHistorial = repositorioHistorial.obtenerPorUsuario(peticion.usuario.id);
    const estadisticas = calcularEstadisticasHistorial(listaHistorial);

    respuesta.json({
      historial: listaHistorial,
      estadisticas
    });
  });

  aplicacion.get('/api/progreso', requerirSesion, requerirRol('alumno'), (peticion, respuesta) => {
    try {
      const progreso = repositorioProgreso.obtener(peticion.usuario.id);
      const entradasHistorial = repositorioHistorial.obtenerPorUsuario(peticion.usuario.id);
      const tematicasDisponibles = repositorioTematicas.obtenerTodas().map(({ id }) => id);
      const estadisticas = calcularEstadisticasLogros(
        entradasHistorial,
        progreso,
        tematicasDisponibles
      );

      respuesta.json({
        puntosTotales: progreso?.puntosTotales ?? 0,
        rachaActual: obtenerRachaVigente(
          progreso?.rachaActual ?? 0,
          progreso?.fechaUltimaPartida ?? null,
          obtenerAhora()
        ),
        mejorRacha: progreso?.mejorRacha ?? 0,
        logros: obtenerLogrosConEstado(estadisticas)
      });
    } catch (error) {
      console.error('Error al obtener el progreso:', error);
      respuesta.status(500).json({ error: 'No se pudo obtener el progreso' });
    }
  });

  return aplicacion;
}

module.exports = {
  crearAplicacion,
  PREGUNTAS_POR_CUESTIONARIO,
  OPCIONES_POR_PREGUNTA
};
