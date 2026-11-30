function crearRepositorioProgreso(baseDatos) {
  const consulta = baseDatos.prepare(`
    SELECT id_usuario, puntos_totales, racha_actual, mejor_racha, fecha_ultima_partida
    FROM progreso_usuarios
    WHERE id_usuario = @id_usuario
  `);

  const insertar = baseDatos.prepare(`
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
  `);

  const actualizar = baseDatos.prepare(`
    UPDATE progreso_usuarios
    SET puntos_totales = @puntos_totales,
        racha_actual = @racha_actual,
        mejor_racha = @mejor_racha,
        fecha_ultima_partida = @fecha_ultima_partida
    WHERE id_usuario = @id_usuario
  `);

  return {
    obtener(idUsuario) {
      const fila = consulta.get({ id_usuario: idUsuario });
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

      if (consulta.get({ id_usuario: idUsuario })) {
        actualizar.run(parametros);
      } else {
        insertar.run(parametros);
      }
    }
  };
}

module.exports = { crearRepositorioProgreso };
