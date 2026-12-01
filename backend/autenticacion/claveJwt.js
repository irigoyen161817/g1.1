// Si CLAVE_JWT no esta definida en produccion, se usa una clave de desarrollo y se avisa por consola
if (!process.env.CLAVE_JWT) {
  console.warn(
    '[auth] ADVERTENCIA: CLAVE_JWT no definida. Se usa una clave de desarrollo; no apta para produccion.'
  );
}

const CLAVE_JWT = process.env.CLAVE_JWT || 'clave-desarrollo-eduquest-no-usar-en-produccion';

module.exports = { CLAVE_JWT };
