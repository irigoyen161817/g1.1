import { useCallback, useEffect, useState } from 'react'
import { useApi } from './api'
import { ContextoProgreso } from './contextoProgreso'
import { useSesion } from './contextoSesion'

function esProgresoValido(datos) {
  return (
    typeof datos?.puntosTotales === 'number' &&
    typeof datos.rachaActual === 'number' &&
    Array.isArray(datos.logros)
  )
}

function ProveedorProgreso({ children }) {
  const { token, usuario } = useSesion()
  const peticion = useApi()
  const esAlumno = usuario?.rol === 'alumno'
  const [intentoCarga, setIntentoCarga] = useState(0)
  const [carga, setCarga] = useState({ token: null, progreso: null, mensajeError: '' })

  useEffect(() => {
    if (!esAlumno) {
      return undefined
    }

    const controlador = new AbortController()

    const obtenerProgreso = async () => {
      try {
        const datos = await peticion('/api/progreso', { senal: controlador.signal })

        if (!esProgresoValido(datos)) {
          throw new Error('Formato de respuesta inválido del servidor')
        }

        setCarga({ token, progreso: datos, mensajeError: '' })
      } catch (error) {
        // Una petición cancelada (cambio de sesión o desmontaje) no es un fallo: sus datos ya no se van a usar
        if (controlador.signal.aborted) {
          return
        }

        console.error('Error al obtener el progreso:', error)
        // Si falla una recarga del mismo usuario se conserva el progreso anterior para no vaciar el marcador
        setCarga((cargaActual) => ({
          token,
          progreso: cargaActual.token === token ? cargaActual.progreso : null,
          mensajeError: 'No se pudo cargar tu progreso.',
        }))
      }
    }

    obtenerProgreso()

    return () => controlador.abort()
  }, [esAlumno, token, intentoCarga, peticion])

  const recargarProgreso = useCallback(() => {
    setCarga((cargaActual) => ({ ...cargaActual, mensajeError: '' }))
    setIntentoCarga((intento) => intento + 1)
  }, [])

  // La carga se guarda junto al token con el que se pidió: si cambia la sesión, los datos del
  // usuario anterior se descartan al instante sin esperar a que termine la nueva petición
  const esCargaVigente = esAlumno && carga.token === token
  const progreso = esCargaVigente ? carga.progreso : null
  const mensajeError = esCargaVigente ? carga.mensajeError : ''

  const valor = {
    progreso,
    estaCargando: esAlumno && !progreso && !mensajeError,
    mensajeError,
    recargarProgreso,
  }

  return <ContextoProgreso.Provider value={valor}>{children}</ContextoProgreso.Provider>
}

export default ProveedorProgreso
