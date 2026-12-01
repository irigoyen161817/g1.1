import { useState } from 'react'
import { useEnvioAutenticacion } from '../useEnvioAutenticacion'
import TarjetaAutenticacion from './TarjetaAutenticacion'

const ROLES = [
  { valor: 'alumno', etiqueta: 'Alumno' },
  { valor: 'docente', etiqueta: 'Profesor' },
]

function PaginaRegistro() {
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [rol, setRol] = useState('alumno')
  const { enviar, estaEnviando, mensajeError } = useEnvioAutenticacion('/api/auth/registro')

  const registrarse = (evento) => {
    evento.preventDefault()
    enviar({ nombre, correo, contrasena, rol })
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
