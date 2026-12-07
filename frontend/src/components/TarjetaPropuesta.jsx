import './TarjetaPropuesta.css'

function TarjetaPropuesta({ propuesta, estaRevisando, alRevisar }) {
  const { tematicaNombre, autorNombre, enunciado, opciones, respuestaCorrecta } = propuesta

  return (
    <article className="tarjeta-propuesta">
      <p className="metadatos-propuesta">
        <span className="tematica-propuesta">{tematicaNombre}</span>
        <span>Propuesta por {autorNombre ?? 'un alumno que ya no existe'}</span>
      </p>
      <h2 className="enunciado-propuesta">{enunciado}</h2>
      <ol className="opciones-propuesta">
        {opciones.map((opcion, indice) => {
          const esCorrecta = indice === respuestaCorrecta

          return (
            <li
              key={indice}
              className={
                esCorrecta ? 'opcion-propuesta opcion-propuesta-correcta' : 'opcion-propuesta'
              }
            >
              <span>{opcion}</span>
              {esCorrecta && <span className="etiqueta-correcta-propuesta">Correcta</span>}
            </li>
          )
        })}
      </ol>
      <div className="acciones-propuesta">
        <button
          className="boton-principal"
          type="button"
          disabled={estaRevisando}
          onClick={() => alRevisar(propuesta.id, 'aprobada')}
        >
          Aprobar
        </button>
        <button
          className="boton-secundario"
          type="button"
          disabled={estaRevisando}
          onClick={() => alRevisar(propuesta.id, 'rechazada')}
        >
          Rechazar
        </button>
      </div>
    </article>
  )
}

export default TarjetaPropuesta
