import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApi } from './api'
import { esSesionValida, useSesion } from './contextoSesion'
import { rutaInicioDeRol } from './utils'

export function useEnvioAutenticacion(ruta) {
  const navigate = useNavigate()
  const { iniciarSesion } = useSesion()
  const peticion = useApi()
  const [estaEnviando, setEstaEnviando] = useState(false)
  const [mensajeError, setMensajeError] = useState('')

  const enviar = async (cuerpo) => {
    setEstaEnviando(true)
    setMensajeError('')

    try {
      const datos = await peticion(ruta, { metodo: 'POST', cuerpo })

      if (!esSesionValida(datos)) {
        throw new Error('Respuesta inesperada del servidor. Inténtalo de nuevo.')
      }

      iniciarSesion(datos)
      navigate(rutaInicioDeRol(datos.usuario.rol), { replace: true })
    } catch (error) {
      setMensajeError(error.message)
      setEstaEnviando(false)
    }
  }

  return { enviar, estaEnviando, mensajeError }
}
