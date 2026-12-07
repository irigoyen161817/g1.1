import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api'
import useTematicas from '../useTematicas'
import Encabezado from './Encabezado'
import FormularioPregunta from './FormularioPregunta'
import './PaginaNuevaPregunta.css'

function PaginaNuevaPregunta({
  rutaEnvio = '/api/preguntas',
  rutaVolver = '/docente',
  textoVolver = 'Volver al panel docente',
  titulo = 'Añadir pregunta',
  descripcion = 'Completa el enunciado y sus cuatro opciones de respuesta.',
  textoBoton = 'Añadir pregunta',
  textoEnviando,
  textoSinTematicas = 'No hay temáticas disponibles para añadir preguntas.',
  obtenerMensajeExito = (nombreTematica) => `Pregunta añadida a ${nombreTematica}`,
}) {
  const peticion = useApi()
  const { tematicas, estaCargando, mensajeError } = useTematicas()
  const [mensajeExito, setMensajeExito] = useState('')
  const [estaGuardando, setEstaGuardando] = useState(false)

  const agregarPregunta = async (datos) => {
    setMensajeExito('')
    setEstaGuardando(true)
    const nombreTematica =
      tematicas.find(({ id }) => id === datos.tematicaId)?.nombre ?? 'la temática'

    try {
      // El error se propaga a propósito: FormularioPregunta lo muestra y conserva lo escrito.
      // Con la sesión caducada (401), useApi la cierra y RutaProtegida lleva a /login, así que lo escrito se pierde
      await peticion(rutaEnvio, { metodo: 'POST', cuerpo: datos })
      setMensajeExito(obtenerMensajeExito(nombreTematica))
    } finally {
      setEstaGuardando(false)
    }
  }

  // Mientras se guarda no se puede salir: la pregunta se crearía igualmente, pero el usuario
  // no vería la confirmación y podría repetirla
  const evitarSalidaDuranteGuardado = (evento) => {
    if (estaGuardando) {
      evento.preventDefault()
    }
  }

  // Un único aviso de estado siempre montado: un lector de pantalla solo anuncia los cambios dentro de una región que ya existía
  let textoEstado = ''
  if (estaCargando) {
    textoEstado = 'Cargando temáticas...'
  } else if (!mensajeError && tematicas.length === 0) {
    textoEstado = textoSinTematicas
  }

  return (
    <div className="aplicacion">
      <Encabezado />
      <main className="vista-diseno pagina-nueva-pregunta">
        <section className="tarjeta-nueva-pregunta" aria-labelledby="titulo-nueva-pregunta">
          <Link
            className="enlace-volver-nueva-pregunta"
            to={rutaVolver}
            aria-disabled={estaGuardando}
            onClick={evitarSalidaDuranteGuardado}
          >
            {textoVolver}
          </Link>
          <h1 id="titulo-nueva-pregunta">{titulo}</h1>
          <p className="descripcion-nueva-pregunta">{descripcion}</p>

          <p
            className={textoEstado ? 'aviso estado-nueva-pregunta' : 'estado-vacio-nueva-pregunta'}
            role="status"
          >
            {textoEstado}
          </p>
          {mensajeError && (
            <p className="aviso aviso-error" role="alert">
              {mensajeError}
            </p>
          )}
          {!estaCargando && !mensajeError && tematicas.length > 0 && (
            <FormularioPregunta
              tematicas={tematicas}
              textoBoton={textoBoton}
              textoEnviando={textoEnviando}
              mensajeExito={mensajeExito}
              alCambiar={() => setMensajeExito('')}
              alEnviar={agregarPregunta}
            />
          )}
        </section>
      </main>
    </div>
  )
}

export default PaginaNuevaPregunta
