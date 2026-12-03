export const NOTA_MINIMA_APROBADO = 5
export const NOTA_MINIMA_ALTA = 8

export function esNotaAprobada(nota) {
  return nota >= NOTA_MINIMA_APROBADO
}

export function formatearFecha(fechaIso) {
  return new Date(fechaIso).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatearNota(nota) {
  return nota.toLocaleString('es-ES', { maximumFractionDigits: 1 })
}

export function obtenerClaseNota(nota) {
  if (nota >= NOTA_MINIMA_ALTA) {
    return 'nota-alta'
  }

  return esNotaAprobada(nota) ? 'nota-media' : 'nota-baja'
}

export function obtenerRutaCuestionario(tematicaId) {
  return `/cuestionario/${encodeURIComponent(tematicaId)}`
}

export function rutaInicioDeRol(rol) {
  return rol === 'docente' ? '/docente' : '/'
}
