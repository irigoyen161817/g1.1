import { useState } from 'react'
import { useEnvioAutenticacion } from '../useEnvioAutenticacion'
import TarjetaAutenticacion from './TarjetaAutenticacion'

function PaginaInicioSesion() {
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const { enviar, estaEnviando, mensajeError } = useEnvioAutenticacion('/api/auth/login')

  const entrar = (evento) => {
    evento.preventDefault()
    enviar({ correo, contrasena })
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
