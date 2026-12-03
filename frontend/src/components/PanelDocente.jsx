import { Link } from 'react-router-dom'
import Encabezado from './Encabezado'
import { useSesion } from '../contextoSesion'
import './PanelDocente.css'

function PanelDocente() {
  const { usuario } = useSesion()

  return (
    <div className="aplicacion">
      <Encabezado />
      <main className="vista-diseno">
        <section className="hero-docente" aria-labelledby="titulo-panel-docente">
          <div>
            <h1 id="titulo-panel-docente">Panel del docente</h1>
            {usuario?.nombre && <p className="subtitulo-docente">Hola, {usuario.nombre}</p>}
          </div>
        </section>
        <section className="contenido-docente" aria-labelledby="titulo-acciones-docente">
          <h2 id="titulo-acciones-docente">Gestión de contenidos</h2>
          <div className="rejilla-docente">
            <Link className="tarjeta-accion-docente" to="/docente/preguntas/nueva">
              <span className="titulo-accion-docente">Añadir pregunta</span>
              <span className="descripcion-accion-docente">
                Crea nuevas preguntas para el banco oficial de cuestionarios.
              </span>
            </Link>
            <Link className="tarjeta-accion-docente" to="/docente/propuestas">
              <span className="titulo-accion-docente">Revisar propuestas</span>
              <span className="descripcion-accion-docente">
                Valida o rechaza las preguntas propuestas por el alumnado.
              </span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}

export default PanelDocente
