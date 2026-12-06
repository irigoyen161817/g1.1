import { Link } from 'react-router-dom'
import { useProgreso } from '../contextoProgreso'
import './MarcadorProgreso.css'

function MarcadorProgreso() {
  const { progreso } = useProgreso()

  if (!progreso) {
    return null
  }

  const { rachaActual, puntosTotales } = progreso
  const textoRacha = `Racha de ${rachaActual} ${rachaActual === 1 ? 'día' : 'días'}`
  const puntosFormateados = puntosTotales.toLocaleString('es-ES')
  const textoPuntos = `${puntosFormateados} puntos`

  return (
    <Link
      to="/logros"
      className="marcador-progreso"
      aria-label={`${textoRacha} y ${textoPuntos}. Ver tus logros`}
    >
      <span className="marcador-racha" role="img" aria-label={textoRacha}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2c1 3.5 5 6 5 11a5 5 0 0 1-10 0c0-2.2 1.2-3.8 2.5-5 .2 1.8 1 2.8 2 3.2C11 8.6 11.3 5 12 2Z" />
        </svg>
        {rachaActual}
      </span>
      <span className="marcador-puntos" role="img" aria-label={textoPuntos}>
        {puntosFormateados}
        <span className="marcador-unidad"> pts</span>
      </span>
    </Link>
  )
}

export default MarcadorProgreso
