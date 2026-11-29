import { useState } from 'react'
import { ContextoSesion } from './contextoSesion'

const CLAVE_SESION = 'eduquest-sesion'

function esSesionValida(sesion) {
  return (
    typeof sesion?.token === 'string' &&
    typeof sesion.usuario === 'object' &&
    sesion.usuario !== null &&
    typeof sesion.usuario.rol === 'string'
  )
}

// localStorage puede fallar (navegación privada, cuota llena o JSON corrupto): en ese caso se arranca sin sesión
function leerSesionGuardada() {
  try {
    const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION))
    return esSesionValida(sesion) ? sesion : null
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

  const cerrarSesion = () => {
    guardarSesion(null)
    setSesion(null)
  }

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
