import { createContext, useContext } from 'react'

export const ContextoSesion = createContext(null)

const ROLES_VALIDOS = ['alumno', 'docente']

// Solo lee el payload del JWT para saber si ha caducado; la firma la verifica el backend.
// El payload va en base64url, así que se pasa a base64 estándar antes de decodificarlo con atob
function leerCaducidadToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return typeof exp === 'number' ? exp : null
  } catch {
    return null
  }
}

function esTokenVigente(token) {
  const caducidad = leerCaducidadToken(token)
  // exp está en segundos desde 1970 y Date.now() en milisegundos
  return caducidad !== null && caducidad * 1000 > Date.now()
}

export function esSesionValida(sesion) {
  return (
    typeof sesion?.token === 'string' &&
    typeof sesion.usuario?.nombre === 'string' &&
    ROLES_VALIDOS.includes(sesion.usuario?.rol) &&
    esTokenVigente(sesion.token)
  )
}

export function useSesion() {
  const sesion = useContext(ContextoSesion)

  if (!sesion) {
    throw new Error('useSesion debe usarse dentro de ProveedorSesion')
  }

  return sesion
}
