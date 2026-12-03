import { Navigate, Outlet } from 'react-router-dom'
import { useSesion } from '../contextoSesion'
import { rutaInicioDeRol } from '../utils'

function RutaSinSesion() {
  const { estaAutenticado, usuario } = useSesion()

  if (estaAutenticado) {
    return <Navigate to={rutaInicioDeRol(usuario?.rol)} replace />
  }

  return <Outlet />
}

export default RutaSinSesion
