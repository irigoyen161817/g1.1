import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api'
import Encabezado from './Encabezado'
import TarjetaPropuesta from './TarjetaPropuesta'
import './PaginaRevisarPropuestas.css'

const MENSAJE_REVISADA = {
  aprobada: 'Propuesta aprobada. Ya puede salir en los cuestionarios.',
  rechazada: 'Propuesta rechazada.',
}

function PaginaRevisarPropuestas() {
  const peticion = useApi()
  const [propuestas, setPropuestas] = useState([])
  const [estaCargando, setEstaCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [errorRevision, setErrorRevision] = useState('')
  const [mensajeRevision, setMensajeRevision] = useState('')
  const [estaRevisando, setEstaRevisando] = useState(false)
  // Mientras se recarga la lista tras un error, una revisión nueva podría quedar pisada por la respuesta antigua
  const [estaRecargando, setEstaRecargando] = useState(false)
  // Cambiarlo vuelve a lanzar el efecto que pide la lista
  const [numeroRecarga, setNumeroRecarga] = useState(0)
  const referenciaTitulo = useRef(null)

  useEffect(() => {
    const controlador = new AbortController()

    const cargarPropuestas = async () => {
      try {
        const datos = await peticion('/api/propuestas', { senal: controlador.signal })
        setPropuestas(datos)
        setErrorCarga('')
      } catch (error) {
        // Una petición cancelada al salir de la pantalla no es un fallo: el componente ya no está en pantalla
        if (controlador.signal.aborted) {
          return
        }

        console.error('Error al obtener las propuestas:', error)
        setErrorCarga('No se pudieron cargar las propuestas. Inténtalo de nuevo.')
      } finally {
        if (!controlador.signal.aborted) {
          setEstaCargando(false)
          setEstaRecargando(false)
        }
      }
    }

    cargarPropuestas()

    return () => controlador.abort()
  }, [peticion, numeroRecarga])

  const revisarPropuesta = async (id, estado) => {
    setErrorRevision('')
    setMensajeRevision('')
    setEstaRevisando(true)

    try {
      await peticion(`/api/propuestas/${id}`, { metodo: 'PATCH', cuerpo: { estado } })
      setPropuestas((actuales) => actuales.filter((propuesta) => propuesta.id !== id))
      setMensajeRevision(MENSAJE_REVISADA[estado])
    } catch (error) {
      // Otro docente puede haberla revisado ya: se recarga la lista para que la pantalla refleje el estado real
      setErrorRevision(error.message)
      setEstaRecargando(true)
      setNumeroRecarga((numero) => numero + 1)
    } finally {
      setEstaRevisando(false)
      // La tarjeta desaparece con el botón que tenía el foco (al revisarla o al recargar la lista tras un error): se lleva al título para no perderlo
      // Si el docente ha salido de la pantalla antes de la respuesta, el título ya no existe
      referenciaTitulo.current?.focus()
    }
  }

  const reintentarCarga = () => {
    setEstaCargando(true)
    setNumeroRecarga((numero) => numero + 1)
  }

  const evitarSalidaDuranteRevision = (evento) => {
    if (estaRevisando) {
      evento.preventDefault()
    }
  }

  // Un único aviso de estado siempre montado: un lector de pantalla solo anuncia los cambios dentro de una región que ya existía
  let textoEstado = mensajeRevision
  if (estaCargando) {
    textoEstado = 'Cargando propuestas...'
  } else if (propuestas.length === 0 && !errorCarga) {
    textoEstado = mensajeRevision
      ? `${mensajeRevision} No hay propuestas pendientes.`
      : 'No hay propuestas pendientes.'
  }

  return (
    <div className="aplicacion">
      <Encabezado />
      <main className="vista-diseno pagina-revisar-propuestas">
        <div className="contenido-revisar-propuestas">
          <Link
            className="enlace-volver-propuestas"
            to="/docente"
            aria-disabled={estaRevisando}
            onClick={evitarSalidaDuranteRevision}
          >
            Volver al panel docente
          </Link>
          <h1 id="titulo-revisar-propuestas" ref={referenciaTitulo} tabIndex={-1}>
            Revisar propuestas
          </h1>
          <p className="descripcion-revisar-propuestas">
            Aprueba las preguntas del alumnado para añadirlas a los cuestionarios o recházalas.
          </p>

          <p
            className={textoEstado ? 'aviso estado-revisar-propuestas' : 'estado-vacio-propuestas'}
            role="status"
          >
            {textoEstado}
          </p>
          {errorRevision && (
            <p className="aviso aviso-error" role="alert">
              {errorRevision}
            </p>
          )}
          {errorCarga && (
            <div className="aviso aviso-error" role="alert">
              <p className="texto-error-carga">{errorCarga}</p>
              <button
                className="boton-secundario boton-reintentar-propuestas"
                type="button"
                onClick={reintentarCarga}
                disabled={estaCargando}
              >
                Reintentar
              </button>
            </div>
          )}

          {propuestas.length > 0 && (
            <section className="lista-propuestas" aria-labelledby="titulo-revisar-propuestas">
              {propuestas.map((propuesta) => (
                <TarjetaPropuesta
                  key={propuesta.id}
                  propuesta={propuesta}
                  estaRevisando={estaRevisando || estaRecargando}
                  alRevisar={revisarPropuesta}
                />
              ))}
            </section>
          )}
        </div>
      </main>
    </div>
  )
}

export default PaginaRevisarPropuestas
