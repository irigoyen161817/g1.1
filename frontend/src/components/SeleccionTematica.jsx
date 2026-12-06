import { Link, useNavigate } from 'react-router-dom'
import AccesoHistorial from './AccesoHistorial'
import Encabezado from './Encabezado'
import TarjetaTematica from './TarjetaTematica'
import { obtenerRutaCuestionario } from '../utils'
import useTematicas from '../useTematicas'
import './SeleccionTematica.css'

function SeleccionTematica() {
  const navigate = useNavigate()
  const { tematicas, estaCargando, mensajeError } = useTematicas()

  const seleccionarTematica = (tematica) => {
    navigate(obtenerRutaCuestionario(tematica.id))
  }

  return (
    <div className="aplicacion">
      <Encabezado />
      <main className="vista-diseno">
        <section className="hero-tematicas" aria-labelledby="titulo-tematicas">
          <h1 id="titulo-tematicas">Elige tu temática de estudio</h1>
        </section>
        <AccesoHistorial alVerHistorial={() => navigate('/historial')} />
        <section className="contenido-tematicas" aria-labelledby="titulo-materias">
          <div className="cabecera-materias">
            <h2 id="titulo-materias">Materias disponibles</h2>
            {!estaCargando && !mensajeError && (
              <span className="contador-tematicas">{tematicas.length} asignaturas</span>
            )}
            <Link className="enlace-proponer-pregunta" to="/proponer">
              Proponer una pregunta
            </Link>
          </div>
          {estaCargando && (
            <p className="estado-tematicas" role="status">
              Cargando temáticas...
            </p>
          )}
          {mensajeError && (
            <p className="estado-tematicas estado-error" role="alert">
              {mensajeError}
            </p>
          )}
          {!estaCargando && !mensajeError && (
            <div className="rejilla-tematicas">
              {tematicas.map((tematica) => (
                <TarjetaTematica
                  key={tematica.id}
                  tematica={tematica}
                  alSeleccionar={seleccionarTematica}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default SeleccionTematica
