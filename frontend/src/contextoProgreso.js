import { createContext, useContext } from 'react'

export const ContextoProgreso = createContext(null)

export function useProgreso() {
  const progreso = useContext(ContextoProgreso)

  if (!progreso) {
    throw new Error('useProgreso debe usarse dentro de ProveedorProgreso')
  }

  return progreso
}
