import { useEffect, useState } from 'react'
import { useApi } from '../api'

function useTematicas() {
  const peticion = useApi()
  const [tematicas, setTematicas] = useState([])
  const [estaCargando, setEstaCargando] = useState(true)
  const [mensajeError, setMensajeError] = useState('')

  useEffect(() => {
    const controlador = new AbortController()

    const cargarTematicas = async () => {
      try {
        const datos = await peticion('/api/tematicas', { senal: controlador.signal })
        setTematicas(datos)
      } catch (error) {
        // Una petición cancelada al salir de la pantalla no es un fallo: el componente ya no está en pantalla
        if (controlador.signal.aborted) {
          return
        }

        console.error('Error al obtener las temáticas:', error)
        setMensajeError('No se pudieron cargar las temáticas. Inténtalo de nuevo.')
      } finally {
        if (!controlador.signal.aborted) {
          setEstaCargando(false)
        }
      }
    }

    cargarTematicas()

    return () => controlador.abort()
  }, [peticion])

  return { tematicas, estaCargando, mensajeError }
}

export default useTematicas
