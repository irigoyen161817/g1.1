const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
const MENSAJE_ERROR_SERVIDOR = 'El servidor no pudo completar la petición. Inténtalo de nuevo.'

async function leerCuerpoJson(respuesta) {
  try {
    return await respuesta.json()
  } catch {
    return null
  }
}

export async function peticionApi(ruta, { metodo = 'GET', cuerpo, token } = {}) {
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
