const MENSAJE_SIN_CONEXION = 'No se pudo conectar con el servidor. Inténtalo de nuevo.'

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
    // Si el backend está caído, el proxy de Vite responde sin JSON y no hay mensaje que mostrar
    const error = new Error(datos?.error ?? MENSAJE_SIN_CONEXION)
    error.estado = respuesta.status
    throw error
  }

  return datos
}
