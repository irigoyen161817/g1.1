import './BloqueGamificacion.css'

function BloqueGamificacion({ gamificacion }) {
  const logrosNuevos = Array.isArray(gamificacion.logrosNuevos)
    ? gamificacion.logrosNuevos.filter((logro) => typeof logro?.nombre === 'string')
    : []

  return (
    <section
      className="bloque-gamificacion"
      aria-labelledby="titulo-gamificacion"
      aria-live="polite"
    >
      <h2 id="titulo-gamificacion" className="titulo-gamificacion">
        Recompensas de esta partida
      </h2>

      <p className="puntos-ganados">
        <strong>+{gamificacion.puntosGanados} puntos</strong>
      </p>

      {gamificacion.multiplicador > 1 && (
        <p className="bonificacion-racha">
          ×{gamificacion.multiplicador} por racha de {gamificacion.racha} días
        </p>
      )}

      {logrosNuevos.length > 0 && (
        <ul className="lista-logros-nuevos" aria-label="Logros desbloqueados">
          {logrosNuevos.map((logro, indice) => (
            <li key={logro.id ?? `${logro.nombre}-${indice}`}>
              <span className="etiqueta-logro">Logro desbloqueado:</span> {logro.nombre}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default BloqueGamificacion
