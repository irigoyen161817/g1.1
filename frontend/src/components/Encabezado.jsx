import { useNavigate } from 'react-router-dom'
import { useSesion } from '../contextoSesion'
import './Encabezado.css'

function Encabezado() {
  const navigate = useNavigate()
  const { usuario, estaAutenticado, cerrarSesion } = useSesion()

  const salir = () => {
    cerrarSesion()
    navigate('/login', { replace: true })
  }

  return (
    <header className="encabezado">
      <div className="marca">
        <span className="marca-icono" aria-hidden="true" />
        <span className="marca-nombre">EduQuest</span>
      </div>
      {estaAutenticado && (
        <div className="sesion-encabezado">
          <span className="nombre-usuario">{usuario.nombre}</span>
          <button className="boton-secundario boton-cerrar-sesion" type="button" onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      )}
    </header>
  )
}

export default Encabezado
