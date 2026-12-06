import { useEffect, useId, useRef, useState } from 'react'
import './FormularioPregunta.css'

const NUMERO_OPCIONES = 4
// Mismos límites que backend/logica/validarPregunta.js; la validación real la hace el backend
const LONGITUD_MINIMA_ENUNCIADO = 10
const LONGITUD_MAXIMA_ENUNCIADO = 300
const LONGITUD_MAXIMA_OPCION = 150
const crearOpcionesVacias = () => Array(NUMERO_OPCIONES).fill('')

function FormularioPregunta({
  tematicas,
  textoBoton,
  textoEnviando = 'Guardando pregunta...',
  mensajeExito,
  alCambiar,
  alEnviar,
}) {
  // Ids y name únicos por formulario: si se pinta más de uno en la misma página, ni los htmlFor apuntan al primero ni sus radios se mezclan
  const idBase = useId()
  const [tematicaId, setTematicaId] = useState('')
  const [enunciado, setEnunciado] = useState('')
  const [opciones, setOpciones] = useState(crearOpcionesVacias)
  const [respuestaCorrecta, setRespuestaCorrecta] = useState(null)
  const [mensajeError, setMensajeError] = useState('')
  const [estaEnviando, setEstaEnviando] = useState(false)
  const referenciaEnunciado = useRef(null)
  const referenciaBoton = useRef(null)
  const referenciaAvisoExito = useRef(null)
  const elementoAEnfocar = useRef(null)

  // Al desactivarse el botón durante el envío el navegador pierde el foco. Se devuelve al terminar,
  // cuando los campos ya no están desactivados: al enunciado si se guardó y al botón si falló
  useEffect(() => {
    if (estaEnviando || !elementoAEnfocar.current) {
      return
    }

    // Sin desplazar la vista: en móvil, bajar hasta el enunciado dejaba fuera de la pantalla la confirmación,
    // que está junto al botón
    elementoAEnfocar.current.focus({ preventScroll: true })
    if (elementoAEnfocar.current === referenciaEnunciado.current) {
      referenciaAvisoExito.current.scrollIntoView({ block: 'nearest' })
    }
    elementoAEnfocar.current = null
  }, [estaEnviando])

  const actualizarCampo = (actualizar) => {
    setMensajeError('')
    alCambiar?.()
    actualizar()
  }

  const enviarFormulario = async (evento) => {
    evento.preventDefault()
    setMensajeError('')
    setEstaEnviando(true)

    try {
      await alEnviar({ tematicaId, enunciado, opciones, respuestaCorrecta })
      // Los campos se desactivan durante el envío (también el fieldset de las opciones):
      // si se pudiera escribir mientras tanto, estas líneas borrarían lo escrito al terminar
      setEnunciado('')
      setOpciones(crearOpcionesVacias())
      setRespuestaCorrecta(null)
      elementoAEnfocar.current = referenciaEnunciado.current
    } catch (error) {
      // Componente reutilizable: no se da por hecho que alEnviar rechace siempre con un Error con mensaje
      setMensajeError(error?.message || 'No se pudo guardar la pregunta. Inténtalo de nuevo.')
      elementoAEnfocar.current = referenciaBoton.current
    } finally {
      setEstaEnviando(false)
    }
  }

  // El aviso de éxito está siempre montado: un lector de pantalla solo anuncia los cambios dentro de una región que ya existía
  const claseExito = mensajeExito
    ? 'aviso exito-formulario-pregunta'
    : 'exito-vacio-formulario-pregunta'

  return (
    <form className="formulario-pregunta" onSubmit={enviarFormulario}>
      <div className="campo-formulario-pregunta">
        <label htmlFor={`${idBase}-tematica`}>Temática</label>
        <select
          id={`${idBase}-tematica`}
          value={tematicaId}
          onChange={(evento) => actualizarCampo(() => setTematicaId(evento.target.value))}
          disabled={estaEnviando}
          required
        >
          <option value="" disabled>
            Selecciona una temática
          </option>
          {tematicas.map((tematica) => (
            <option key={tematica.id} value={tematica.id}>
              {tematica.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="campo-formulario-pregunta">
        <label htmlFor={`${idBase}-enunciado`}>Enunciado</label>
        <textarea
          ref={referenciaEnunciado}
          id={`${idBase}-enunciado`}
          value={enunciado}
          onChange={(evento) => actualizarCampo(() => setEnunciado(evento.target.value))}
          minLength={LONGITUD_MINIMA_ENUNCIADO}
          maxLength={LONGITUD_MAXIMA_ENUNCIADO}
          disabled={estaEnviando}
          required
          rows={4}
        />
      </div>

      <fieldset className="opciones-formulario-pregunta" disabled={estaEnviando}>
        <legend>Opciones de respuesta</legend>
        <p className="ayuda-opciones-pregunta">Marca el botón de la respuesta correcta.</p>
        {opciones.map((opcion, indice) => (
          <div className="fila-opcion-pregunta" key={indice}>
            <div className="campo-formulario-pregunta">
              <label htmlFor={`${idBase}-opcion-${indice}`}>Opción {indice + 1}</label>
              <input
                id={`${idBase}-opcion-${indice}`}
                type="text"
                value={opcion}
                onChange={(evento) =>
                  actualizarCampo(() =>
                    setOpciones((opcionesActuales) =>
                      opcionesActuales.map((opcionActual, indiceActual) =>
                        indiceActual === indice ? evento.target.value : opcionActual,
                      ),
                    ),
                  )
                }
                maxLength={LONGITUD_MAXIMA_OPCION}
                required
              />
            </div>
            <label className="selector-correcta-pregunta">
              <input
                type="radio"
                name={`${idBase}-respuesta-correcta`}
                value={indice}
                aria-label={`Marcar la opción ${indice + 1} como correcta`}
                checked={respuestaCorrecta === indice}
                onChange={() => actualizarCampo(() => setRespuestaCorrecta(indice))}
                required
              />
              Correcta
            </label>
          </div>
        ))}
      </fieldset>

      {mensajeError && (
        <p className="aviso error-formulario-pregunta" role="alert">
          {mensajeError}
        </p>
      )}
      <p ref={referenciaAvisoExito} className={claseExito} role="status">
        {mensajeExito}
      </p>

      <button
        ref={referenciaBoton}
        className="boton-principal"
        type="submit"
        disabled={estaEnviando}
      >
        {estaEnviando ? textoEnviando : textoBoton}
      </button>
    </form>
  )
}

export default FormularioPregunta
