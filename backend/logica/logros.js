const CATALOGO_LOGROS = Object.freeze([
  Object.freeze({
    id: 'primer-cuestionario',
    nombre: 'Primeros pasos',
    descripcion: 'Completa tu primer cuestionario'
  }),
  Object.freeze({
    id: 'nota-perfecta',
    nombre: 'Matrícula de honor',
    descripcion: 'Saca un 10 en un cuestionario'
  }),
  Object.freeze({
    id: 'racha-3',
    nombre: 'Constancia',
    descripcion: 'Mantén una racha de 3 días'
  }),
  Object.freeze({
    id: 'racha-7',
    nombre: 'Imparable',
    descripcion: 'Mantén una racha de 7 días'
  }),
  Object.freeze({
    id: 'todas-tematicas',
    nombre: 'Explorador',
    descripcion: 'Completa un cuestionario de cada temática'
  }),
  Object.freeze({
    id: 'puntos-500',
    nombre: 'Coleccionista',
    descripcion: 'Consigue 500 puntos'
  })
]);

const CONDICIONES_LOGROS = Object.freeze({
  'primer-cuestionario': ({ cuestionariosCompletados }) => cuestionariosCompletados >= 1,
  'nota-perfecta': ({ notaMaxima }) => notaMaxima === 10,
  'racha-3': ({ mejorRacha }) => mejorRacha >= 3,
  'racha-7': ({ mejorRacha }) => mejorRacha >= 7,
  'todas-tematicas': ({ tematicasDisponibles, tematicasJugadas }) => {
    if (tematicasDisponibles.length === 0) {
      return false;
    }

    const idsTematicasJugadas = new Set(tematicasJugadas);
    return tematicasDisponibles.every((id) => idsTematicasJugadas.has(id));
  },
  'puntos-500': ({ puntosTotales }) => puntosTotales >= 500
});

function obtenerLogrosCumplidos(estadisticas) {
  return CATALOGO_LOGROS.filter(({ id }) => CONDICIONES_LOGROS[id](estadisticas));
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
