function crearRepositorioProgreso(baseDatos) {
  const consultaPorUsuario = baseDatos.prepare(`
    SELECT id_usuario, puntos_totales, racha_actual, mejor_racha, fecha_ultima_partida
    FROM progreso_usuarios
    WHERE id_usuario = @id_usuario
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
      const fila = consultaPorUsuario.get({ id_usuario: idUsuario });
      if (!fila) {
        return {
          idUsuario,
          puntosTotales: 0,
          rachaActual: 0,
          mejorRacha: 0,
          fechaUltimaPartida: null
        };
      }

      return {
        idUsuario: fila.id_usuario,
        puntosTotales: fila.puntos_totales,
        rachaActual: fila.racha_actual,
        mejorRacha: fila.mejor_racha,
        fechaUltimaPartida: fila.fecha_ultima_partida
      };
    },
    guardar({ idUsuario, puntosTotales, rachaActual, mejorRacha, fechaUltimaPartida }) {
      const parametros = {
        id_usuario: idUsuario,
        puntos_totales: puntosTotales,
        racha_actual: rachaActual,
        mejor_racha: mejorRacha,
        fecha_ultima_partida: fechaUltimaPartida
      };

      guardarProgreso.run(parametros);
    }
  };
}

module.exports = { crearRepositorioProgreso };
