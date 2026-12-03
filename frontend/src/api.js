import { useCallback, useEffect, useRef } from 'react'
import { useSesion } from './contextoSesion'

const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
const MENSAJE_ERROR_SERVIDOR = 'El servidor no pudo completar la petición. Inténtalo de nuevo.'
const ESTADO_NO_AUTORIZADO = 401

async function leerCuerpoJson(respuesta) {
  try {
    return await respuesta.json()
  } catch {
    return null
  }
}

export async function peticionApi(ruta, { metodo = 'GET', cuerpo, token, senal } = {}) {
  const cabeceras = {}

  if (cuerpo !== undefined) {
    cabeceras['Content-Type'] = 'application/json'
  }

  if (token) {
    cabeceras.Authorization = `Bearer ${token}`
  }

  let respuesta

  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: senal,
    })
  } catch {
    throw new Error(MENSAJE_SIN_CONEXION)
  }

  const datos = await leerCuerpoJson(respuesta)

  if (!respuesta.ok) {
    // Sin JSON no hay mensaje del backend: un fallo no controlado de Express o el proxy de Vite con el backend caído
    const error = new Error(datos?.error ?? MENSAJE_ERROR_SERVIDOR)
    error.estado = respuesta.status
    throw error
  }

  return datos
}

export function useApi() {
  const { token, cerrarSesion } = useSesion()
  const referenciaToken = useRef(token)

  // El token se lee de una ref para que la función devuelta no cambie al iniciar o cerrar sesión:
  // si cambiara, los efectos que la usan volverían a pedir los datos (por ejemplo, otras preguntas a mitad de un cuestionario)
  useEffect(() => {
    referenciaToken.current = token
  }, [token])

  return useCallback(
    async (ruta, opciones = {}) => {
      const tokenActual = referenciaToken.current

      try {
        return await peticionApi(ruta, { ...opciones, token: tokenActual })
      } catch (error) {
        // Un 401 con token significa que el backend ya no lo acepta (caducado o firmado con otra clave): se descarta la sesión
        if (tokenActual && error.estado === ESTADO_NO_AUTORIZADO) {
          cerrarSesion()
        }
        throw error
      }
    },
    [cerrarSesion],
  )
}
