import { Navigate, Outlet } from 'react-router-dom'
import { useSesion } from '../contextoSesion'
import { rutaInicioDeRol } from '../utils'

function RutaProtegida({ rol }) {
  const { estaAutenticado, usuario } = useSesion()

  if (!estaAutenticado) {
    return <Navigate to="/login" replace />
  }

  if (rol && usuario?.rol !== rol) {
    return <Navigate to={rutaInicioDeRol(usuario?.rol)} replace />
  }

  return <Outlet />
}

export default RutaProtegida
