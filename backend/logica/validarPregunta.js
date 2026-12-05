const LONGITUD_MINIMA_ENUNCIADO = 10;
const LONGITUD_MAXIMA_ENUNCIADO = 300;
const NUMERO_OPCIONES = 4;
const LONGITUD_MAXIMA_OPCION = 150;

// Valida el cuerpo de una pregunta nueva. Se comparte entre las preguntas de los docentes y las
// propuestas de los alumnos para que ambas sigan exactamente las mismas reglas
function validarDatosPregunta(cuerpo) {
  const { tematicaId, enunciado, opciones, respuestaCorrecta } = cuerpo ?? {};

  if (typeof tematicaId !== 'string' || tematicaId.trim() === '') {
    return { error: 'Debes indicar la tematica de la pregunta' };
  }

  if (typeof enunciado !== 'string') {
    return { error: 'El enunciado es obligatorio' };
  }

  const enunciadoLimpio = enunciado.trim();

  if (
    enunciadoLimpio.length < LONGITUD_MINIMA_ENUNCIADO ||
    enunciadoLimpio.length > LONGITUD_MAXIMA_ENUNCIADO
  ) {
    return {
      error: `El enunciado debe tener entre ${LONGITUD_MINIMA_ENUNCIADO} y ${LONGITUD_MAXIMA_ENUNCIADO} caracteres`
    };
  }

  if (!Array.isArray(opciones) || opciones.length !== NUMERO_OPCIONES) {
    return { error: `La pregunta debe tener exactamente ${NUMERO_OPCIONES} opciones` };
  }

  if (!opciones.every((opcion) => typeof opcion === 'string')) {
    return { error: 'Las opciones deben ser textos' };
  }

  const opcionesLimpias = opciones.map((opcion) => opcion.trim());

  if (
    opcionesLimpias.some((opcion) => opcion.length === 0 || opcion.length > LONGITUD_MAXIMA_OPCION)
  ) {
    return {
      error: `Cada opcion debe tener entre 1 y ${LONGITUD_MAXIMA_OPCION} caracteres`
    };
  }

  const opcionesSinMayusculas = new Set(
    opcionesLimpias.map((opcion) => opcion.toLocaleLowerCase())
  );

  if (opcionesSinMayusculas.size !== NUMERO_OPCIONES) {
    return { error: 'Las opciones no pueden repetirse' };
  }

  if (
    !Number.isInteger(respuestaCorrecta) ||
    respuestaCorrecta < 0 ||
    respuestaCorrecta >= NUMERO_OPCIONES
  ) {
    return {
      error: `La respuesta correcta debe ser un numero entero entre 0 y ${NUMERO_OPCIONES - 1}`
    };
  }

  return {
    datos: {
      tematicaId: tematicaId.trim(),
      enunciado: enunciadoLimpio,
      opciones: opcionesLimpias,
      respuestaCorrecta
    }
  };
}

module.exports = { validarDatosPregunta, NUMERO_OPCIONES };
