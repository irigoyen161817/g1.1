import { useCallback, useState } from 'react'
import { ContextoSesion, esSesionValida } from './contextoSesion'

const CLAVE_SESION = 'eduquest-sesion'

// localStorage puede fallar (navegación privada, cuota llena o JSON corrupto): en ese caso se arranca sin sesión.
// Una sesión guardada que ya no es válida (por ejemplo, con el token caducado) se borra para no volver a leerla
function leerSesionGuardada() {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION))

    if (sesion !== null && !esSesionValida(sesion)) {
      localStorage.removeItem(CLAVE_SESION)
      return null
    }

    return sesion
  } catch {
    return null
  }
}

function guardarSesion(sesion) {
  try {
    if (sesion) {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
    } else {
      localStorage.removeItem(CLAVE_SESION)
    }
  } catch (error) {
    console.error('No se pudo guardar la sesión:', error)
  }
}

function ProveedorSesion({ children }) {
  const [sesion, setSesion] = useState(leerSesionGuardada)

  const iniciarSesion = ({ token, usuario }) => {
    const nuevaSesion = { token, usuario }
    guardarSesion(nuevaSesion)
    setSesion(nuevaSesion)
  }

  // Estable entre renders para que useApi no cambie de identidad y no relance los efectos que hacen peticiones
  const cerrarSesion = useCallback(() => {
    guardarSesion(null)
    setSesion(null)
  }, [])

  const valor = {
    token: sesion?.token ?? null,
    usuario: sesion?.usuario ?? null,
    estaAutenticado: sesion !== null,
    iniciarSesion,
    cerrarSesion,
  }

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}

export default ProveedorSesion
