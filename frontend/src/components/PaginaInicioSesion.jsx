import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { peticionApi } from '../api'
import { esSesionValida, useSesion } from '../contextoSesion'
import { rutaInicioDeRol } from '../utils'
import TarjetaAutenticacion from './TarjetaAutenticacion'

function PaginaInicioSesion() {
  const navigate = useNavigate()
  const { iniciarSesion } = useSesion()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [estaEnviando, setEstaEnviando] = useState(false)
  const [mensajeError, setMensajeError] = useState('')

  const entrar = async (evento) => {
    evento.preventDefault()
    setEstaEnviando(true)
    setMensajeError('')

    try {
      const datos = await peticionApi('/api/auth/login', {
        metodo: 'POST',
        cuerpo: { correo, contrasena },
      })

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

  return (
    <TarjetaAutenticacion
      titulo="Inicia sesión"
      descripcion="Entra con tu correo para guardar tu progreso."
      textoEnlace="¿No tienes cuenta?"
      textoAccionEnlace="Regístrate"
      rutaEnlace="/registro"
    >
      <form className="formulario-autenticacion" onSubmit={entrar}>
        <div className="campo-autenticacion">
          <label htmlFor="correo-login">Correo</label>
          <input
            id="correo-login"
            type="email"
            autoComplete="email"
            value={correo}
            onChange={(evento) => setCorreo(evento.target.value)}
            required
          />
        </div>
        <div className="campo-autenticacion">
          <label htmlFor="contrasena-login">Contraseña</label>
          <input
            id="contrasena-login"
            type="password"
            autoComplete="current-password"
            value={contrasena}
            onChange={(evento) => setContrasena(evento.target.value)}
            required
          />
        </div>
        {mensajeError && (
          <p className="mensaje-error-autenticacion" role="alert">
            {mensajeError}
          </p>
        )}
        <button className="boton-principal" type="submit" disabled={estaEnviando}>
          {estaEnviando ? 'Entrando...' : 'Iniciar sesión'}
        </button>
      </form>
    </TarjetaAutenticacion>
  )
}

export default PaginaInicioSesion
