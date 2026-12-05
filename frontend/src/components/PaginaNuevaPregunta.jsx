import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api'
import Encabezado from './Encabezado'
import FormularioPregunta from './FormularioPregunta'
import './PaginaNuevaPregunta.css'

function PaginaNuevaPregunta() {
  const peticion = useApi()
  const [tematicas, setTematicas] = useState([])
  const [estaCargando, setEstaCargando] = useState(true)
  const [mensajeError, setMensajeError] = useState('')
  const [mensajeExito, setMensajeExito] = useState('')

  useEffect(() => {
    const controlador = new AbortController()

    const cargarTematicas = async () => {
      try {
        const datos = await peticion('/api/tematicas', { senal: controlador.signal })
        setTematicas(datos)
      } catch (error) {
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

  const agregarPregunta = async (datos) => {
    setMensajeExito('')
    await peticion('/api/preguntas', { metodo: 'POST', cuerpo: datos })
    const tematica = tematicas.find(({ id }) => id === datos.tematicaId)
    setMensajeExito(`Pregunta añadida a ${tematica.nombre}`)
  }

  return (
    <div className="aplicacion">
      <Encabezado />
      <main className="vista-diseno pagina-nueva-pregunta">
        <section className="tarjeta-nueva-pregunta" aria-labelledby="titulo-nueva-pregunta">
          <Link className="enlace-panel-docente" to="/docente">
            Volver al panel docente
          </Link>
          <h1 id="titulo-nueva-pregunta">Añadir pregunta</h1>
          <p className="descripcion-nueva-pregunta">
            Completa el enunciado y sus cuatro opciones de respuesta.
          </p>

          {estaCargando && (
            <p className="estado-pregunta-nueva" role="status">
              Cargando temáticas...
            </p>
          )}
          {mensajeError && (
            <p className="error-pagina-pregunta" role="alert">
              {mensajeError}
            </p>
          )}
          {!estaCargando && !mensajeError && tematicas.length === 0 && (
            <p className="estado-pregunta-nueva" role="status">
              No hay temáticas disponibles para añadir preguntas.
            </p>
          )}
          {!estaCargando && !mensajeError && tematicas.length > 0 && (
            <>
              {mensajeExito && (
                <p className="exito-pregunta-nueva" role="status">
                  {mensajeExito}
                </p>
              )}
              <FormularioPregunta
                tematicas={tematicas}
                textoBoton="Añadir pregunta"
                alEnviar={agregarPregunta}
              />
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default PaginaNuevaPregunta
