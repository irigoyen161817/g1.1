import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { peticionApi } from '../api'
import { esSesionValida, useSesion } from '../contextoSesion'
import { rutaInicioDeRol } from '../utils'
import TarjetaAutenticacion from './TarjetaAutenticacion'

const ROLES = [
  { valor: 'alumno', etiqueta: 'Alumno' },
  { valor: 'docente', etiqueta: 'Profesor' },
]

function PaginaRegistro() {
  const navigate = useNavigate()
  const { iniciarSesion } = useSesion()
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [rol, setRol] = useState('alumno')
  const [estaEnviando, setEstaEnviando] = useState(false)
  const [mensajeError, setMensajeError] = useState('')

  const registrarse = async (evento) => {
    evento.preventDefault()
    setEstaEnviando(true)
    setMensajeError('')

    try {
      const datos = await peticionApi('/api/auth/registro', {
        metodo: 'POST',
        cuerpo: { nombre, correo, contrasena, rol },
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
      titulo="Crea tu cuenta"
      descripcion="Regístrate para que tu progreso quede guardado."
      textoEnlace="¿Ya tienes cuenta?"
      textoAccionEnlace="Inicia sesión"
      rutaEnlace="/login"
    >
      <form className="formulario-autenticacion" onSubmit={registrarse}>
        <div className="campo-autenticacion">
          <label htmlFor="nombre-registro">Nombre</label>
          <input
            id="nombre-registro"
            type="text"
            autoComplete="name"
            minLength={2}
            maxLength={50}
            value={nombre}
            onChange={(evento) => setNombre(evento.target.value)}
            required
          />
        </div>
        <div className="campo-autenticacion">
          <label htmlFor="correo-registro">Correo</label>
          <input
            id="correo-registro"
            type="email"
            autoComplete="email"
            value={correo}
            onChange={(evento) => setCorreo(evento.target.value)}
            required
          />
        </div>
        <div className="campo-autenticacion">
          <label htmlFor="contrasena-registro">Contraseña</label>
          <input
            id="contrasena-registro"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={contrasena}
            onChange={(evento) => setContrasena(evento.target.value)}
            required
          />
        </div>
        <fieldset className="campo-autenticacion">
          <legend>Soy</legend>
          <div className="selector-rol">
            {ROLES.map(({ valor, etiqueta }) => (
              <label key={valor} className="opcion-rol">
                <input
                  type="radio"
                  name="rol"
                  value={valor}
                  checked={rol === valor}
                  onChange={() => setRol(valor)}
                />
                {etiqueta}
              </label>
            ))}
          </div>
        </fieldset>
        {mensajeError && (
          <p className="mensaje-error-autenticacion" role="alert">
            {mensajeError}
          </p>
        )}
        <button className="boton-principal" type="submit" disabled={estaEnviando}>
          {estaEnviando ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
      </form>
    </TarjetaAutenticacion>
  )
}

export default PaginaRegistro
