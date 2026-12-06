import { useNavigate } from 'react-router-dom'
import { useSesion } from '../contextoSesion'
import MarcadorProgreso from './MarcadorProgreso'
import './Encabezado.css'

function Encabezado() {
  const navigate = useNavigate()
  const { usuario, estaAutenticado, cerrarSesion } = useSesion()
  const esAlumno = usuario?.rol === 'alumno'

  const salir = () => {
    cerrarSesion()
    navigate('/login', { replace: true })
  }

  return (
    <header className={esAlumno ? 'encabezado encabezado-alumno' : 'encabezado'}>
      <div className="marca">
        <span className="marca-icono" aria-hidden="true" />
        <span className="marca-nombre">EduQuest</span>
      </div>
      {estaAutenticado && (
        <div className="sesion-encabezado">
          {esAlumno && <MarcadorProgreso />}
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
