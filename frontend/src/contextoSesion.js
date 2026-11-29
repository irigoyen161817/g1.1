import { createContext, useContext } from 'react'

export const ContextoSesion = createContext(null)

export function useSesion() {
  const sesion = useContext(ContextoSesion)

  if (!sesion) {
    throw new Error('useSesion debe usarse dentro de ProveedorSesion')
  }

  return sesion
}
