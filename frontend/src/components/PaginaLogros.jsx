import { useNavigate } from 'react-router-dom'
import { useProgreso } from '../contextoProgreso'
import Encabezado from './Encabezado'
import TarjetaLogro from './TarjetaLogro'
import './PaginaLogros.css'

function PaginaLogros() {
  const navigate = useNavigate()
  const { progreso, estaCargando, mensajeError, recargarProgreso } = useProgreso()

  const logros = progreso?.logros ?? []
  const totalConseguidos = logros.filter(({ desbloqueado }) => desbloqueado).length

  return (
    <div className="aplicacion">
      <Encabezado />
      <main className="pagina-logros vista-diseno">
        <div className="pagina-logros-contenido">
          <button className="boton-volver-tematicas" type="button" onClick={() => navigate('/')}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5 M11 6l-6 6 6 6" />
            </svg>
            Volver a las temáticas
          </button>

          <div className="cabecera-logros">
            <h1>Tus logros</h1>
            {progreso && (
              <span className="contador-logros">
                {totalConseguidos} de {logros.length} conseguidos
              </span>
            )}
          </div>

          {estaCargando && (
            <p className="estado-logros" role="status">
              Cargando logros...
            </p>
          )}

          {mensajeError && (
            <div className="alerta-logros" role="alert">
              <p>{mensajeError}</p>
              <button className="boton-principal" type="button" onClick={recargarProgreso}>
                Reintentar
              </button>
            </div>
          )}

          {progreso && (
            <ul className="lista-logros">
              {logros.map((logro) => (
                <TarjetaLogro key={logro.id} logro={logro} />
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}

export default PaginaLogros
