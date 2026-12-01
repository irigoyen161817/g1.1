import { createContext, useContext } from 'react'

export const ContextoSesion = createContext(null)

const ROLES_VALIDOS = ['alumno', 'docente']

export function esSesionValida(sesion) {
  return typeof sesion?.token === 'string' && ROLES_VALIDOS.includes(sesion.usuario?.rol)
}

export function useSesion() {
  const sesion = useContext(ContextoSesion)

  if (!sesion) {
    throw new Error('useSesion debe usarse dentro de ProveedorSesion')
  }

  return sesion
}
