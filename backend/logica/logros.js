const RACHA_CONSTANCIA = 3;
const RACHA_IMPARABLE = 7;
const NOTA_PERFECTA = 10;
const PUNTOS_COLECCIONISTA = 500;
const TEMATICAS_EXPLORADOR = 4;

const CATALOGO_LOGROS = Object.freeze([
  Object.freeze({
    id: 'primer-cuestionario',
    nombre: 'Primeros pasos',
    descripcion: 'Completa tu primer cuestionario',
    cumple: ({ cuestionariosCompletados }) => cuestionariosCompletados >= 1
  }),
  Object.freeze({
    id: 'nota-perfecta',
    nombre: 'Matrícula de honor',
    descripcion: 'Saca un 10 en un cuestionario',
    cumple: ({ notaMaxima }) => notaMaxima === NOTA_PERFECTA
  }),
  Object.freeze({
    id: 'racha-3',
    nombre: 'Constancia',
    descripcion: 'Mantén una racha de 3 días',
    cumple: ({ mejorRacha }) => mejorRacha >= RACHA_CONSTANCIA
  }),
  Object.freeze({
    id: 'racha-7',
    nombre: 'Imparable',
    descripcion: 'Mantén una racha de 7 días',
    cumple: ({ mejorRacha }) => mejorRacha >= RACHA_IMPARABLE
  }),
  Object.freeze({
    id: 'todas-tematicas',
    nombre: 'Explorador',
    descripcion: 'Completa un cuestionario de cada temática',
    // El umbral fijo mantiene la condición creciente aunque se añadan temáticas.
    cumple: ({ tematicasJugadas }) => new Set(tematicasJugadas).size >= TEMATICAS_EXPLORADOR
  }),
  Object.freeze({
    id: 'puntos-500',
    nombre: 'Coleccionista',
    descripcion: 'Consigue 500 puntos',
    cumple: ({ puntosTotales }) => puntosTotales >= PUNTOS_COLECCIONISTA
  })
]);

function obtenerLogrosCumplidos(estadisticas) {
  return CATALOGO_LOGROS.filter(({ cumple }) => cumple(estadisticas)).map(
    ({ id, nombre, descripcion }) => ({ id, nombre, descripcion })
  );
}

function obtenerLogrosNuevos(estadisticasAnteriores, estadisticasActuales) {
  const idsLogrosAnteriores = new Set(
    obtenerLogrosCumplidos(estadisticasAnteriores).map(({ id }) => id)
  );

  return obtenerLogrosCumplidos(estadisticasActuales).filter(
    ({ id }) => !idsLogrosAnteriores.has(id)
  );
}

module.exports = {
  CATALOGO_LOGROS,
  obtenerLogrosCumplidos,
  obtenerLogrosNuevos
};
