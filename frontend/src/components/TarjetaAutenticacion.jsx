import { Link } from 'react-router-dom'
import Encabezado from './Encabezado'
import './TarjetaAutenticacion.css'

function TarjetaAutenticacion({
  titulo,
  descripcion,
  textoEnlace,
  textoAccionEnlace,
  rutaEnlace,
  children,
}) {
  return (
    <div className="aplicacion">
      <Encabezado />
      <main className="vista-diseno pagina-autenticacion">
        <section className="tarjeta-autenticacion" aria-labelledby="titulo-autenticacion">
          <h1 id="titulo-autenticacion">{titulo}</h1>
          <p className="descripcion-autenticacion">{descripcion}</p>
          {children}
          <p className="enlace-autenticacion">
            {textoEnlace} <Link to={rutaEnlace}>{textoAccionEnlace}</Link>
          </p>
        </section>
      </main>
    </div>
  )
}

export default TarjetaAutenticacion
