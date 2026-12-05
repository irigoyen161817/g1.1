import './TarjetaLogro.css'

function TarjetaLogro({ logro }) {
  const { nombre, descripcion, desbloqueado } = logro

  return (
    <li className={desbloqueado ? 'tarjeta-logro' : 'tarjeta-logro tarjeta-logro-bloqueada'}>
      <span className="icono-logro" aria-hidden="true">
        {desbloqueado ? (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M8 21h8 M12 17v4 M7 4h10v5a5 5 0 0 1-10 0V4Z M7 6H4v1a3 3 0 0 0 3 3 M17 6h3v1a3 3 0 0 1-3 3" />
          </svg>
        ) : (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 11h12v10H6Z M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        )}
      </span>
      <div className="texto-logro">
        <h2 className="nombre-logro">{nombre}</h2>
        <p className="descripcion-logro">{descripcion}</p>
        <span className="estado-logro">{desbloqueado ? 'Conseguido' : 'Bloqueado'}</span>
      </div>
    </li>
  )
}

export default TarjetaLogro
