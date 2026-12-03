function crearRepositorioProgreso(baseDatos) {
  const consultaPorUsuario = baseDatos.prepare(`
    SELECT
      id_usuario AS idUsuario,
      puntos_totales AS puntosTotales,
      racha_actual AS rachaActual,
      mejor_racha AS mejorRacha,
      fecha_ultima_partida AS fechaUltimaPartida
    FROM progreso_usuarios
    WHERE id_usuario = @idUsuario
  `);

  const guardarProgreso = baseDatos.prepare(`
    INSERT INTO progreso_usuarios (
      id_usuario,
      puntos_totales,
      racha_actual,
      mejor_racha,
      fecha_ultima_partida
    )
    VALUES (
      @id_usuario,
      @puntos_totales,
      @racha_actual,
      @mejor_racha,
      @fecha_ultima_partida
    )
    ON CONFLICT(id_usuario) DO UPDATE SET
      puntos_totales = excluded.puntos_totales,
      racha_actual = excluded.racha_actual,
      mejor_racha = excluded.mejor_racha,
      fecha_ultima_partida = excluded.fecha_ultima_partida
  `);

  return {
    obtener(idUsuario) {
      return consultaPorUsuario.get({ idUsuario }) ?? null;
    },
    guardar({ idUsuario, puntosTotales, rachaActual, mejorRacha, fechaUltimaPartida }) {
      guardarProgreso.run({
        id_usuario: idUsuario,
        puntos_totales: puntosTotales,
        racha_actual: rachaActual,
        mejor_racha: mejorRacha,
        fecha_ultima_partida: fechaUltimaPartida.toISOString()
      });
    }
  };
}

module.exports = { crearRepositorioProgreso };
