import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApi } from '../api'
import useTematicas from '../useTematicas'
import Encabezado from './Encabezado'
import FormularioPregunta from './FormularioPregunta'
import './PaginaNuevaPregunta.css'

function PaginaNuevaPregunta() {
  const peticion = useApi()
  const { tematicas, estaCargando, mensajeError } = useTematicas()
  const [mensajeExito, setMensajeExito] = useState('')

  const agregarPregunta = async (datos) => {
    setMensajeExito('')
    const nombreTematica =
      tematicas.find(({ id }) => id === datos.tematicaId)?.nombre ?? 'la temática'
    // El error se propaga a propósito: FormularioPregunta lo muestra y conserva lo escrito
    await peticion('/api/preguntas', { metodo: 'POST', cuerpo: datos })
    setMensajeExito(`Pregunta añadida a ${nombreTematica}`)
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
            <p className="estado-nueva-pregunta" role="status">
              Cargando temáticas...
            </p>
          )}
          {mensajeError && (
            <p className="error-nueva-pregunta" role="alert">
              {mensajeError}
            </p>
          )}
          {!estaCargando && !mensajeError && tematicas.length === 0 && (
            <p className="estado-nueva-pregunta" role="status">
              No hay temáticas disponibles para añadir preguntas.
            </p>
          )}
          {!estaCargando && !mensajeError && tematicas.length > 0 && (
            <>
              {mensajeExito && (
                <p className="exito-nueva-pregunta" role="status">
                  {mensajeExito}
                </p>
              )}
              <FormularioPregunta
                tematicas={tematicas}
                textoBoton="Añadir pregunta"
                alCambiar={() => setMensajeExito('')}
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
