# Proyecto EduQuest G1.1

Proyecto de desarrollo de la asignatura GPI1. EduQuest es una aplicación de cuestionarios por temáticas: el usuario elige una temática, responde a sus preguntas, recibe la corrección con su nota y puede consultar su historial y sus estadísticas.

## Índice

- [Requisitos](#requisitos)
- [Inicio rápido](#inicio-rápido)
- [Configuración](#configuración)
- [Otros comandos](#otros-comandos)
- [Tests](#tests)
- [Calidad y formato del código](#calidad-y-formato-del-código)
- [Arquitectura base](#arquitectura-base)
  - [Estructura de carpetas](#estructura-de-carpetas)
  - [Backend](#backend): [base de datos](#base-de-datos), [API](#api) y [racha, puntos y logros](#racha-puntos-y-logros)
  - [Frontend](#frontend): [rutas](#rutas), [sesión](#sesión-e-inicio-de-sesión), [preguntas y propuestas](#preguntas-y-propuestas) y [progreso](#marcador-de-progreso-y-logros)
  - [Dependencias](#dependencias)
  - [Decisiones técnicas](#decisiones-técnicas)
- [Flujo de contribución](#flujo-de-contribución)

## Requisitos

- Node.js 22 o superior.
- npm.

## Inicio rápido

Desde la raíz del repositorio, con solo Node.js instalado:

```bash
npm start
```

Este comando instala o actualiza las dependencias de la raíz, `backend` y `frontend`, y después levanta los dos servidores en modo desarrollo en la misma terminal. La salida de cada uno aparece etiquetada como `[backend]` o `[frontend]`:

- Backend: `http://localhost:3000`
- Frontend: `http://localhost:5173`

Pulsa `Ctrl+C` para detener los dos a la vez; si uno se detiene de forma inesperada, el otro también se detiene. Se puede volver a ejecutar en cualquier momento, por ejemplo después de cambiar de rama, para sincronizar las dependencias con los `package-lock.json`.

### Ejecución por separado

Si prefieres instalar y lanzar cada aplicación en su propia terminal:

```bash
npm install            # en la raíz, activa los hooks de Husky

cd backend
npm install
npm run dev            # o npm start, sin reinicio automático

cd frontend
npm install
npm run dev
```

## Configuración

| Elemento          | Dónde                     | Valor por defecto           | Descripción                                                           |
| :---------------- | :------------------------ | :-------------------------- | :-------------------------------------------------------------------- |
| `PUERTO`          | Variable de entorno       | `3000`                      | Puerto en el que escucha el backend.                                  |
| `RUTA_BASE_DATOS` | Variable de entorno       | `backend/datos/eduquest.db` | Fichero de la base de datos SQLite local.                             |
| `CLAVE_JWT`       | Variable de entorno       | _(clave de desarrollo)_     | Firma de los tokens JWT. Definirla en producción; si falta, se avisa. |
| Proxy `/api`      | `frontend/vite.config.js` | `http://localhost:3000`     | Vite reenvía al backend las peticiones a `/api`.                      |

Si cambias `PUERTO`, actualiza también el `target` del proxy en `frontend/vite.config.js`.

## Otros comandos

| Ubicación  | Comando                | Qué hace                                             |
| :--------- | :--------------------- | :--------------------------------------------------- |
| Raíz       | `npm run lint`         | Ejecuta ESLint en frontend y backend.                |
| Raíz       | `npm run format`       | Aplica Prettier a frontend y backend.                |
| Raíz       | `npm run format:check` | Comprueba el formato sin modificar archivos.         |
| Raíz       | `npm test`             | Ejecuta los tests del backend.                       |
| `frontend` | `npm run build`        | Genera la versión de producción en `frontend/dist/`. |
| `frontend` | `npm run preview`      | Sirve localmente la versión generada con `build`.    |

`backend` y `frontend` también tienen sus propios `lint`, `format` y `format:check`, y `backend` tiene su propio `npm test`.

## Tests

Los tests están en `backend/tests/` y usan el runner nativo de Node.js (`node:test`) con `supertest`, que hace las peticiones HTTP a la aplicación sin levantar el servidor en un puerto. Se ejecutan desde la raíz o desde `backend` con `npm test`.

Cada fichero de la API cubre un endpoint y prueba todos los códigos de estado que puede devolver:

| Fichero                 | Endpoint o módulo                    | Casos                                                                  |
| :---------------------- | :----------------------------------- | :--------------------------------------------------------------------- |
| `autenticacion.test.js` | `POST /api/auth/registro` y `/login` | `200`, `201`, `400`, `401`, `403`, `409` y middleware de JWT y roles   |
| `tematicas.test.js`     | `GET /api/tematicas`                 | `200`                                                                  |
| `preguntas.test.js`     | `GET /api/preguntas`                 | `200` y `404`                                                          |
| `crearPregunta.test.js` | `POST /api/preguntas`                | `201`, `400`, `401`, `403`, `404` y `500`                              |
| `propuestas.test.js`    | `POST /api/propuestas`               | `201`, `400`, `401`, `403`, `404` y `500`; no se sirven ni se corrigen |
| `propuestas.test.js`    | `GET` y `PATCH /api/propuestas`      | `200`, `400`, `401`, `403`, `404` y `500`                              |
| `corregir.test.js`      | `POST /api/corregir`                 | `200`, `400`, `401`, `403`, `404` y `500`                              |
| `historial.test.js`     | `GET /api/historial`                 | `200`, `401` y `403`                                                   |
| `logros.test.js`        | Logros y `GET /api/progreso`         | Condiciones, logros nuevos, racha vigente, `200`, `401`, `403` y `500` |
| `persistencia.test.js`  | Base de datos SQLite                 | Migraciones (`user_version`), carga inicial sin duplicados y reinicio  |
| `racha.test.js`         | `logica/racha.js`                    | Funciones puras, sin pasar por la API                                  |
| `puntos.test.js`        | `logica/puntos.js`                   | Funciones puras, sin pasar por la API                                  |
| `progreso.test.js`      | `logica/progreso.js`                 | Funciones puras, sin pasar por la API                                  |

Cada test crea su propia aplicación con una base de datos en memoria, para no depender del estado de otro test. Toman el número de preguntas por cuestionario y de opciones por pregunta de las constantes que exporta `app.js` (`PREGUNTAS_POR_CUESTIONARIO` y `OPCIONES_POR_PREGUNTA`), así no se desincronizan si cambian.

`tests/utilidades.js` reúne lo que comparten:

| Utilidad                                                      | Qué hace                                                                                    |
| :------------------------------------------------------------ | :------------------------------------------------------------------------------------------ |
| `PREGUNTA_VALIDA`                                             | Cuerpo válido para crear una pregunta o una propuesta.                                      |
| `crearAplicacionDePrueba(t, opciones)`                        | Crea la aplicación y cierra su base de datos al terminar el test.                           |
| `respuestasDeTematica(tematicaId, { correctas })`             | Cuerpo para `POST /api/corregir` con `correctas` aciertos y el resto fallos.                |
| `enviarCorreccion`, `enviarPregunta`, `enviarPropuesta`       | Envían un cuerpo a `POST /api/corregir`, `/api/preguntas` o `/api/propuestas` con el token. |
| `obtenerHistorial(aplicacion, token)`                         | Consulta `GET /api/historial` con el token.                                                 |
| `registrarYEntrar(aplicacion, { rol, correo })`               | Registra un usuario, inicia sesión y devuelve `{ token, usuario }`.                         |
| `obtenerMetadatosPregunta(baseDatos, idPregunta)`             | Lee el estado, el autor y la fecha de creación de una pregunta.                             |
| `capturarErroresConsola(accion)`                              | Ejecuta la acción capturando `console.error` para comprobar lo que registra.                |
| `comprobarFalloAlGuardarPregunta(aplicacion, estado, enviar)` | Simula un fallo de la base de datos y comprueba que la API responde `500`.                  |

## Calidad y formato del código

- **ESLint** detecta errores en cada aplicación y **Prettier** impone el formato, con `eslint-config-prettier` para que no choquen.
- **Estilo de Prettier:** el backend usa punto y coma y no usa comas finales; el frontend, al revés. Las dos usan comillas simples, 2 espacios de sangría y 100 columnas. `backend/datos/` queda fuera del formateo.
- **Hooks de Husky** (se activan al ejecutar `npm install` en la raíz):
  - `pre-commit`: valida el nombre de la rama (`scripts/validarRama.js`), ejecuta ESLint en las dos aplicaciones y comprueba el formato.
  - `commit-msg`: valida el formato del mensaje de commit (`scripts/validarMensajeCommit.js`).
- **GitHub Actions** (`.github/workflows/ci.yml`, Node.js 22): se ejecuta en cada pull request y en cada push a `main`, con cuatro jobs en paralelo:
  - `lint (frontend)` y `lint (backend)`: `lint` y `format:check` de cada aplicación.
  - `build (frontend)`: compila el frontend.
  - `test (backend)`: ejecuta los tests de la API.
- La protección de `main` exige los cuatro checks, así que una pull request con un test roto no puede fusionarse.

Las convenciones de ramas y commits que validan los hooks están en `CONTRIBUTING.md`.

## Arquitectura base

EduQuest está dividido en dos aplicaciones que se ejecutan como procesos separados: un backend en Node.js con Express que sirve la API y los datos, y un frontend en React con Vite que consume esa API.

```mermaid
flowchart LR
  Navegador["Navegador"] --> Vite["Frontend<br/>React + Vite :5173"]
  Vite -- "proxy /api" --> Express["Backend<br/>Express :3000"]
  Express --> Auth["Autenticación<br/>JWT / bcryptjs"]
  Express --> Repositorios["Repositorios"]
  Auth --> Repositorios
  Repositorios --> SQLite[("SQLite<br/>eduquest.db")]
  SQLite -. "carga inicial si vacía" .-> Datos[("datos/preguntas.json")]
```

### Estructura de carpetas

```text
g1.1/
├── backend/
│   ├── index.js                arranque del servidor
│   ├── app.js                  aplicación Express y endpoints de la API
│   ├── autenticacion/
│   │   ├── claveJwt.js                  lectura de CLAVE_JWT y aviso de clave de desarrollo
│   │   ├── autenticacionControlador.js  endpoints de registro e inicio de sesión
│   │   └── autenticacionMiddleware.js   verificación de JWT y restricción por rol
│   ├── baseDatos/
│   │   ├── conexion.js              inicialización de SQLite (claves foráneas y WAL)
│   │   ├── migraciones.js           migraciones versionadas y su runner
│   │   ├── cargaInicial.js          carga desde preguntas.json si la base está vacía
│   │   ├── repositorioTematicas.js  consultas de temáticas
│   │   ├── repositorioPreguntas.js  preguntas del cuestionario, alta de preguntas y propuestas, y su revisión
│   │   ├── repositorioHistorial.js  guardado y lectura de partidas
│   │   ├── repositorioProgreso.js   racha y puntos por usuario
│   │   └── repositorioUsuarios.js   alta y búsqueda de usuarios por correo
│   ├── logica/
│   │   ├── fechas.js           fechas locales y diferencias de días
│   │   ├── racha.js            cálculo y vigencia de la racha
│   │   ├── puntos.js           cálculo de puntos y multiplicador
│   │   ├── progreso.js         actualización combinada de racha y puntos
│   │   ├── logros.js           catálogo y condiciones de los seis logros
│   │   └── validarPregunta.js  validación compartida de preguntas
│   ├── tests/                  tests de la API, de la lógica y de persistencia, y utilidades
│   └── datos/
│       ├── preguntas.json      datos semilla para la carga inicial
│       └── eduquest.db         base de datos SQLite local (ignorada en git)
├── frontend/
│   ├── vite.config.js          configuración de Vite y proxy /api
│   ├── public/
│   │   └── tematicas/          logos de las temáticas
│   └── src/
│       ├── main.jsx            punto de entrada (importa las fuentes e index.css)
│       ├── App.jsx             rutas de la aplicación (react-router-dom)
│       ├── api.js              peticionApi y hook useApi
│       ├── ProveedorSesion.jsx    sesión del usuario guardada en localStorage
│       ├── contextoSesion.js      contexto de la sesión y hook useSesion
│       ├── ProveedorProgreso.jsx  racha, puntos y logros del alumno
│       ├── contextoProgreso.js    contexto del progreso y hook useProgreso
│       ├── useEnvioAutenticacion.js  envío común de login y registro
│       ├── useTematicas.js     carga de las temáticas
│       ├── utils.js            formato de notas y fechas, y rutas compartidas
│       ├── components/         un .jsx y un .css por componente
│       ├── index.css           reset, variables globales, botones y avisos
│       └── vistaDiseno.css     variables del diseño "Cognitive Clarity"
├── scripts/                    arranque único y validadores de los hooks
├── .github/                    workflow de CI y plantilla de pull request
├── .husky/                     hooks de Git
├── CONTRIBUTING.md             convenciones del proyecto
└── sprint-backlog-eduquest.xlsx  product backlog, seguimiento de sprints y retrospectiva
```

### Backend

`backend/index.js` arranca el servidor en `PUERTO` sobre la base de datos de `RUTA_BASE_DATOS`. La aplicación se crea en `backend/app.js` con `crearAplicacion({ rutaBaseDatos, obtenerAhora })`: los tests le pasan una base en memoria (`:memory:`) y una fecha fija.

`app.js` también exporta `PREGUNTAS_POR_CUESTIONARIO` (5) y `OPCIONES_POR_PREGUNTA` (4, tomada de `NUMERO_OPCIONES` de `logica/validarPregunta.js`), que usan las validaciones y los tests.

#### Base de datos

Los repositorios de `backend/baseDatos/` (`repositorioTematicas`, `repositorioPreguntas`, `repositorioHistorial`, `repositorioProgreso` y `repositorioUsuarios`) son los únicos que acceden a estas tablas SQLite:

- **`tematicas`:** `id` (clave primaria), `nombre`, `descripcion` y `logo` (ruta del logo).
- **`preguntas`:** `id` (clave primaria), `id_tematica` (→ `tematicas(id)`), `enunciado`, `opciones` (array en JSON) y `respuesta_correcta`, además de:
  - `estado`: `aprobada` (por defecto), `pendiente` o `rechazada`. Solo las aprobadas se sirven en los cuestionarios y se aceptan al corregir.
  - `id_usuario`: el autor (→ `usuarios(id)`, `fk_preguntas_autor`). Admite `NULL` y pasa a `NULL` si se borra el usuario.
  - `fecha_creacion`: en ISO 8601. La registran los datos iniciales y las preguntas nuevas; la migración se la asignó a las filas antiguas.
  - Índices `idx_preguntas_tematica_estado` e `idx_preguntas_estado_fecha_creacion`, para las consultas por temática y de propuestas pendientes.
- **`historial`:** `id` (clave primaria), `fecha`, `id_tematica` (→ `tematicas(id)`), `id_usuario` (→ `usuarios(id)`), `nombre_tematica`, `aciertos`, `total` y `nota`. Cada alumno solo ve sus partidas; las anteriores a la migración que añadió `id_usuario` quedan sin usuario y no se muestran a nadie.
- **`progreso_usuarios`:** `id_usuario` (clave primaria y foránea → `usuarios(id)`, `fk_progreso_usuarios_usuario`), `puntos_totales`, `racha_actual`, `mejor_racha` y `fecha_ultima_partida`.
- **`usuarios`:** `id` (clave primaria autoincremental), `nombre`, `correo` (único y normalizado en minúsculas), `hash_contrasena` (cifrada con `bcryptjs`), `rol` (`alumno` o `docente`) y `fecha_creacion`.

#### API

| Método | Ruta                  | Acceso           | Parámetros                                                           |
| :----- | :-------------------- | :--------------- | :------------------------------------------------------------------- |
| POST   | `/api/auth/registro`  | Público          | Body `{ nombre, correo, contrasena, rol }`                           |
| POST   | `/api/auth/login`     | Público          | Body `{ correo, contrasena }`                                        |
| GET    | `/api/tematicas`      | Público          | —                                                                    |
| GET    | `/api/preguntas`      | Público          | Query `id` o `tematica` (nombre, sin distinguir mayúsculas)          |
| POST   | `/api/preguntas`      | Sesión `docente` | Body `{ tematicaId, enunciado, opciones, respuestaCorrecta }`        |
| POST   | `/api/propuestas`     | Sesión `alumno`  | Body `{ tematicaId, enunciado, opciones, respuestaCorrecta }`        |
| GET    | `/api/propuestas`     | Sesión `docente` | —                                                                    |
| PATCH  | `/api/propuestas/:id` | Sesión `docente` | Body `{ estado }`, con `aprobada` o `rechazada`                      |
| POST   | `/api/corregir`       | Sesión `alumno`  | Body `{ tematicaId, respuestas: [{ idPregunta, indiceRespuesta }] }` |
| GET    | `/api/historial`      | Sesión `alumno`  | —                                                                    |
| GET    | `/api/progreso`       | Sesión `alumno`  | —                                                                    |
| GET    | `/api/mensajes`       | Público          | —                                                                    |

- **Sesión:** los endpoints con sesión esperan la cabecera `Authorization: Bearer <token>`. Responden `401` sin token o con uno inválido o caducado, y `403` si el usuario tiene otro rol.
- **Errores:** la respuesta lleva el código HTTP y un cuerpo con el motivo, por ejemplo `{ "error": "La tematica solicitada no existe" }`.

##### `POST /api/auth/registro` y `POST /api/auth/login`

- **Registro:** crea la cuenta (`rol` puede ser `alumno` o `docente`), cifra la contraseña con `bcryptjs` y responde `201`. Responde `400` si algún campo no tiene el formato correcto y `409` si el correo ya está registrado.
- **Login:** responde `200` si las credenciales son correctas. Si el correo no existe o la contraseña no coincide, responde `401` con `{ "error": "Correo o contrasena incorrectos" }`.
- **Respuesta de los dos:** un token JWT (`HS256`, válido 7 días) y los datos públicos del usuario, sin la contraseña.

<details>
<summary>Ejemplo de respuesta</summary>

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": 1,
    "nombre": "Ana García",
    "correo": "ana@ejemplo.com",
    "rol": "alumno"
  }
}
```

</details>

##### `GET /api/tematicas`

Devuelve todas las temáticas, sin sus preguntas.

<details>
<summary>Ejemplo de respuesta</summary>

```json
[
  {
    "id": "cat-filosofia",
    "nombre": "Filosofía",
    "descripcion": "Preguntas sobre historia de la filosofía, autores y corrientes de pensamiento",
    "logo": "/tematicas/filosofia.svg"
  }
]
```

</details>

##### `GET /api/preguntas?id=cat-filosofia`

Devuelve 5 preguntas aprobadas de la temática al azar (todas si tiene menos), sin `respuestaCorrecta` para que el cliente no vea la solución. Si la temática no existe responde `404`.

<details>
<summary>Ejemplo de respuesta (solo la primera pregunta)</summary>

```json
[
  {
    "id": "preg-fil-01",
    "enunciado": "¿Qué filósofo propuso el método dialéctico basado en preguntas sucesivas conocido como mayéutica?",
    "opciones": ["Sócrates", "Platón", "Aristóteles", "Heráclito"]
  }
]
```

</details>

##### `POST /api/preguntas` y `POST /api/propuestas`

- **`POST /api/preguntas` (docente):** añade la pregunta al banco de la temática `tematicaId`. Responde `201` con la pregunta, su `id` (`preg-<uuid>`) y `estado: "aprobada"`, y desde ese momento puede salir en los cuestionarios.
- **`POST /api/propuestas` (alumno):** envía la pregunta para que la revise un docente. Responde `201` igual, pero con `estado: "pendiente"`. No aparece en `GET /api/preguntas` ni se acepta en `POST /api/corregir` hasta que se aprueba.
- **Validación:** los dos usan `validarDatosPregunta` (`backend/logica/validarPregunta.js`), que recorta los espacios de los textos y responde `400` con el motivo si falla alguna regla:
  - `enunciado`: de 10 a 300 caracteres.
  - `opciones`: exactamente 4 textos de 1 a 150 caracteres, sin repetidos (sin distinguir mayúsculas).
  - `respuestaCorrecta`: entero entre 0 y 3.
- **Otros errores:** `404` si la temática no existe y `500` `{ "error": "No se pudo crear la pregunta" }` si falla al guardarla.

<details>
<summary>Ejemplo de cuerpo</summary>

```json
{
  "tematicaId": "cat-filosofia",
  "enunciado": "¿Quién escribió la Crítica de la razón pura?",
  "opciones": ["Kant", "Hegel", "Descartes", "Hume"],
  "respuestaCorrecta": 0
}
```

</details>

##### `GET /api/propuestas` y `PATCH /api/propuestas/:id`

- **`GET`:** devuelve solo las propuestas pendientes, de la más antigua a la más reciente. Cada una trae `id`, `tematicaId`, `tematicaNombre`, `enunciado`, `opciones`, `respuestaCorrecta`, `autorNombre` y `fechaCreacion`. `autorNombre` es `null` si se ha borrado la cuenta del autor.
- **`PATCH`:** acepta `{ "estado": "aprobada" }` o `{ "estado": "rechazada" }` y responde `200` con `{ "id", "estado" }`. Al aprobarla, la pregunta pasa a las preguntas disponibles de su temática.
- **Errores del `PATCH`:** `400` si el estado no es válido y `404` `{ "error": "La propuesta no existe o ya fue revisada" }` si no existe o ya se había revisado.

##### `POST /api/corregir`

- **Qué hace:** corrige las respuestas, guarda la partida en el historial y actualiza la racha y los puntos del alumno. `indiceRespuesta` es la opción elegida, de 0 a 3.
- **Respuesta:** `aciertos`, `fallos`, la `nota` sobre 10 con un decimal, el `detalle` de cada pregunta y `gamificacion` (ver [Racha, puntos y logros](#racha-puntos-y-logros)).
- **`400`:** si el cuerpo no es válido, hay preguntas repetidas, algún índice no es un entero entre 0 y 3 o el número de respuestas no coincide con el cuestionario (5, o todas las de la temática si tiene menos).
- **`404`:** si no existe la temática o alguna pregunta.

<details>
<summary>Ejemplo de cuerpo y de respuesta (con el detalle de solo dos preguntas)</summary>

```json
{
  "tematicaId": "cat-filosofia",
  "respuestas": [
    { "idPregunta": "preg-fil-01", "indiceRespuesta": 0 },
    { "idPregunta": "preg-fil-02", "indiceRespuesta": 2 }
  ]
}
```

```json
{
  "aciertos": 4,
  "fallos": 1,
  "nota": 8,
  "gamificacion": {
    "racha": 2,
    "puntosGanados": 44,
    "multiplicador": 1.1,
    "puntosTotales": 94,
    "logrosNuevos": [
      {
        "id": "primer-cuestionario",
        "nombre": "Primeros pasos",
        "descripcion": "Completa tu primer cuestionario"
      }
    ]
  },
  "detalle": [
    {
      "idPregunta": "preg-fil-01",
      "respuestaSeleccionada": 0,
      "respuestaCorrecta": 0,
      "esCorrecta": true
    },
    {
      "idPregunta": "preg-fil-02",
      "respuestaSeleccionada": 2,
      "respuestaCorrecta": 0,
      "esCorrecta": false
    }
  ]
}
```

</details>

##### `GET /api/historial`

Devuelve las partidas del alumno en orden cronológico ascendente y sus estadísticas por temática (`totalTests` y `notaMedia`). Sin partidas, los dos arrays llegan vacíos.

<details>
<summary>Ejemplo de respuesta</summary>

```json
{
  "historial": [
    {
      "id": "hist-1",
      "fecha": "2026-10-16T10:30:00.000Z",
      "tematicaId": "cat-filosofia",
      "tematicaNombre": "Filosofía",
      "aciertos": 4,
      "total": 5,
      "nota": 8
    }
  ],
  "estadisticas": [
    {
      "tematicaId": "cat-filosofia",
      "tematicaNombre": "Filosofía",
      "totalTests": 3,
      "notaMedia": 7.3
    }
  ]
}
```

</details>

##### `GET /api/progreso`

Devuelve los puntos totales, la racha vigente, la mejor racha y los seis logros con su estado. `rachaActual` vale `0` si la última partida fue hace más de un día.

<details>
<summary>Ejemplo de respuesta</summary>

```json
{
  "puntosTotales": 94,
  "rachaActual": 2,
  "mejorRacha": 2,
  "logros": [
    {
      "id": "primer-cuestionario",
      "nombre": "Primeros pasos",
      "descripcion": "Completa tu primer cuestionario",
      "desbloqueado": true
    },
    {
      "id": "nota-perfecta",
      "nombre": "Matrícula de honor",
      "descripcion": "Saca un 10 en un cuestionario",
      "desbloqueado": true
    },
    {
      "id": "racha-3",
      "nombre": "Constancia",
      "descripcion": "Mantén una racha de 3 días",
      "desbloqueado": false
    },
    {
      "id": "racha-7",
      "nombre": "Imparable",
      "descripcion": "Mantén una racha de 7 días",
      "desbloqueado": false
    },
    {
      "id": "todas-tematicas",
      "nombre": "Explorador",
      "descripcion": "Completa un cuestionario de cada temática",
      "desbloqueado": false
    },
    {
      "id": "puntos-500",
      "nombre": "Coleccionista",
      "descripcion": "Consigue 500 puntos",
      "desbloqueado": false
    }
  ]
}
```

</details>

##### `GET /api/mensajes`

Sirve para comprobar que el backend responde; el frontend no lo usa.

<details>
<summary>Ejemplo de respuesta</summary>

```json
{
  "estado": "conectado",
  "mensaje": "Servidor backend conectado exitosamente con el frontend",
  "marcaTiempo": "2026-10-16T10:30:00.000Z"
}
```

</details>

#### Racha, puntos y logros

La gamificación está en `backend/logica/` como funciones puras, que `POST /api/corregir` usa para actualizar el progreso:

| Módulo        | Exporta                                                                                               |
| :------------ | :---------------------------------------------------------------------------------------------------- |
| `fechas.js`   | `ZONA_HORARIA` (`Europe/Madrid`), `obtenerFechaLocal(fecha)` y `diasEntre(fechaA, fechaB)`            |
| `racha.js`    | `calcularNuevaRacha` y `obtenerRachaVigente`, con `(rachaActual, fechaUltimaPartida, fechaHoy)`       |
| `puntos.js`   | `PUNTOS_POR_ACIERTO` (10), `calcularMultiplicador(racha)` y `calcularPuntos(aciertos, racha)`         |
| `progreso.js` | `actualizarProgreso(progreso, aciertos, ahora)`: el progreso a guardar y el objeto `gamificacion`     |
| `logros.js`   | Catálogo de los seis logros, `obtenerLogrosConEstado` y el cálculo de los logros recién desbloqueados |

- **Racha:** cuenta días naturales en hora de Madrid. La primera partida la deja en 1; jugar al día siguiente suma 1, jugar el mismo día no la cambia y saltarse un día la reinicia a 1. La racha vigente es 0 si la última partida no fue hoy ni ayer.
- **Puntos:** `10 × aciertos × multiplicador`, redondeado al entero, con `multiplicador = min(1 + 0,1 × (racha − 1), 2)`. Por ejemplo, 3 aciertos con racha de 4 días dan `30 × 1,3 = 39` puntos; el multiplicador llega a ×2 con 11 días.
- **Logros:**
  - `primer-cuestionario`: al menos una partida.
  - `nota-perfecta`: un 10 en un cuestionario.
  - `racha-3` y `racha-7`: mejor racha de al menos 3 y 7 días.
  - `todas-tematicas`: haber jugado todas las temáticas disponibles.
  - `puntos-500`: al menos 500 puntos.
- **Logros calculados, no guardados:** se obtienen del historial y del progreso, así que no hay tabla de logros ni fecha de desbloqueo. Si se añade una temática, quien tenía «Explorador» lo pierde hasta jugarla, y entonces vuelve a aparecer en `logrosNuevos`.
- **`gamificacion` en `POST /api/corregir`:** trae la racha tras la partida, los puntos ganados con su multiplicador, los puntos totales acumulados y en `logrosNuevos` solo los logros que se cumplen por primera vez con esa partida.

### Frontend

La aplicación cuenta con un sistema de rutas gestionado por `react-router-dom`:

Así se pasa de una a otra:

```mermaid
flowchart LR
  T["/ (Temáticas)"] -->|elige temática| C["/cuestionario/:tematicaId"]
  C -->|responde la última pregunta| R["Resumen (en cuestionario)"]
  R -->|volver| T
  T <-->|ver historial / volver| H["/historial"]
  T <-->|marcador de la cabecera / volver| L["/logros"]
  T <-->|proponer una pregunta / volver| P["/proponer"]
  D["/docente (Panel docente)"] -->|añadir pregunta| N["/docente/preguntas/nueva"]
  N -->|volver al panel| D
  D <-->|revisar propuestas / volver| RP["/docente/propuestas"]
  H -->|repetir suspendido| C
```

| Ruta                        | Acceso    | Pantalla           | Componente principal      | Qué muestra                                                                                              | Componentes hijos                                                                                                            |
| :-------------------------- | :-------- | :----------------- | :------------------------ | :------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- |
| `/`                         | `alumno`  | Temáticas          | `SeleccionTematica`       | Una tarjeta por temática, el botón para ver el historial y el enlace para proponer una pregunta          | `Encabezado`, `TarjetaTematica`, `AccesoHistorial`                                                                           |
| `/cuestionario/:tematicaId` | `alumno`  | Cuestionario       | `PaginaCuestionario`      | Carga y muestra el cuestionario o 404                                                                    | `Encabezado`, `PantallaPregunta` (con `ProgresoCuestionario`, `TarjetaPregunta`, `ControlesPregunta`, `ResumenCuestionario`) |
| —                           | `alumno`  | Resumen            | `ResumenCuestionario`     | La nota, los aciertos y fallos, las recompensas y el detalle de cada pregunta                            | `BloqueGamificacion`, `DetallePregunta`                                                                                      |
| `/historial`                | `alumno`  | Historial          | `PanelHistorial`          | Resumen de partidas, dos gráficos, las últimas partidas y opción de repetir suspendidos                  | `Encabezado`, `EvolucionHistorial` (líneas), `EstadisticasCategorias` (barras)                                               |
| `/logros`                   | `alumno`  | Logros             | `PaginaLogros`            | Los 6 logros con su estado ("Conseguido" o "Bloqueado") y cuántos lleva conseguidos                      | `Encabezado`, `TarjetaLogro`                                                                                                 |
| `/proponer`                 | `alumno`  | Proponer pregunta  | `PaginaNuevaPregunta`     | El mismo formulario que el docente; la pregunta queda pendiente de revisión                              | `Encabezado`, `FormularioPregunta`                                                                                           |
| `/docente`                  | `docente` | Panel docente      | `PanelDocente`            | Accesos a añadir preguntas (`/docente/preguntas/nueva`) y revisar propuestas (`/docente/propuestas`)     | `Encabezado`                                                                                                                 |
| `/docente/preguntas/nueva`  | `docente` | Añadir pregunta    | `PaginaNuevaPregunta`     | Selección de temática, enunciado, cuatro opciones y respuesta correcta                                   | `Encabezado`, `FormularioPregunta`                                                                                           |
| `/docente/propuestas`       | `docente` | Revisar propuestas | `PaginaRevisarPropuestas` | Las propuestas pendientes con su temática, autor, enunciado y opciones, y los botones Aprobar y Rechazar | `Encabezado`, `TarjetaPropuesta`                                                                                             |
| `/login`                    | Público   | Inicio de sesión   | `PaginaInicioSesion`      | Formulario de correo y contraseña                                                                        | `TarjetaAutenticacion` (con `Encabezado`)                                                                                    |
| `/registro`                 | Público   | Registro           | `PaginaRegistro`          | Formulario de nombre, correo, contraseña y rol (Alumno/Profesor)                                         | `TarjetaAutenticacion` (con `Encabezado`)                                                                                    |

La redirección `*` → `/` lleva cualquier otra ruta a `/` (y `RutaProtegida` redirige desde ahí a `/login` si no hay sesión o a `/docente` si el rol es `docente`).

- **Navegación:** gestionada mediante `react-router-dom` v7 con `BrowserRouter`, `Routes` y `Route` en `App.jsx`, permitiendo recargar o compartir la URL y usar el botón "atrás" del navegador. `SeleccionTematica` navega mediante `useNavigate`, mientras que `PanelHistorial` combina `useNavigate` (botón de volver a las temáticas) con `<Link>` (botón para repetir exámenes suspendidos). El resumen sigue siendo un estado dentro del cuestionario.
- **Alta de preguntas (`/docente/preguntas/nueva`):** la pantalla `PaginaNuevaPregunta`, protegida para el rol `docente`, obtiene las temáticas con `useTematicas` y envía la nueva pregunta a `POST /api/preguntas` mediante `useApi`. El componente reutilizable `FormularioPregunta` recibe seis props: `tematicas`, `textoBoton`, `textoEnviando` (texto del botón durante el envío, por defecto `Guardando pregunta...`), `mensajeExito` (confirmación que se muestra junto al botón), `alCambiar` (se llama al editar cualquier campo, por ejemplo para ocultar esa confirmación) y `alEnviar` (recibe `{ tematicaId, enunciado, opciones, respuestaCorrecta }` y lanza un error si el envío falla). Permite elegir una temática, redactar el enunciado, completar cuatro opciones y marcar la respuesta correcta; los campos se bloquean durante el envío y, tras guardar, se vacían todos salvo la temática y el foco vuelve al enunciado sin desplazar la vista, para que en móvil se siga viendo la confirmación (si el envío falla, vuelve al botón). Mientras se guarda, el enlace "Volver al panel docente" queda desactivado para que el docente no salga sin ver la confirmación y repita la pregunta. Usa `required` en los campos, `minLength` en el enunciado y `maxLength` con los mismos límites que `validarPregunta.js`, aunque estos atributos no recortan espacios: un enunciado o una opción formados solo por espacios pasan la validación del navegador y es el backend quien los rechaza. Muestra los errores del backend sin perder lo escrito para poder reutilizarse en el formulario de propuestas del alumnado. Como limitación conocida, si el token ha caducado el backend responde `401`, `useApi` cierra la sesión y `RutaProtegida` redirige a `/login`, de modo que lo escrito se pierde; es poco probable porque el token dura 7 días. Tampoco se bloquean "Cerrar sesión" ni el botón atrás del navegador mientras se guarda: la pregunta se crea igualmente, pero el docente no ve la confirmación. Bloquearlos con `useBlocker` de react-router exigiría pasar de `BrowserRouter` a un router de datos (`createBrowserRouter`) en toda la aplicación.
- **Propuestas del alumnado (`/proponer`):** la misma pantalla `PaginaNuevaPregunta`, protegida para el rol `alumno` y enlazada desde la selección de temática ("Proponer una pregunta"), envía la pregunta a `POST /api/propuestas`. Los textos, la ruta de envío y el enlace de vuelta llegan por props (`rutaEnvio`, `rutaVolver`, `textoVolver`, `titulo`, `descripcion`, `textoBoton`, `textoEnviando` y `obtenerMensajeExito(nombreTematica)`), cuyos valores por defecto son los del docente. Al enviarla bien muestra "Gracias. Tu pregunta queda pendiente de revisión por un profesor."; la pregunta no aparece en los cuestionarios hasta que un docente la aprueba.
- **Revisión de propuestas (`/docente/propuestas`):** la pantalla `PaginaRevisarPropuestas`, protegida para el rol `docente`, pide `GET /api/propuestas` y muestra cada propuesta pendiente con `TarjetaPropuesta` (props `propuesta`, `estaRevisando` y `alRevisar(id, estado)`): temática, autor (o "un alumno que ya no existe" si se borró su cuenta), enunciado y las cuatro opciones, con la correcta marcada en verde y con el texto "Correcta" para no depender solo del color. "Aprobar" y "Rechazar" llaman a `PATCH /api/propuestas/:id`; si va bien, la tarjeta desaparece y se anuncia el resultado, y si falla (por ejemplo, porque otro docente ya la revisó) se muestra el mensaje del backend y se vuelve a pedir la lista. Mientras se revisa una propuesta se desactivan los botones de todas, y al terminar el foco pasa al título porque el botón pulsado puede haber desaparecido. Con la lista vacía muestra "No hay propuestas pendientes.".
- **Utilidades compartidas (`src/utils.js`):** `formatearNota`, `formatearFecha`, `obtenerClaseNota` (color de la nota con umbrales en `NOTA_MINIMA_APROBADO = 5` y `NOTA_MINIMA_ALTA = 8`), `esNotaAprobada` y `obtenerRutaCuestionario` (construcción centralizada de la ruta del cuestionario para una temática) y `rutaInicioDeRol(rol)` (`/` para el alumno y `/docente` para el docente), para que los criterios de aprobado, formato y navegación sean consistentes en toda la aplicación.

#### Sesión e inicio de sesión

- **`peticionApi(ruta, { metodo, cuerpo, token, senal })` (`src/api.js`):** envía el cuerpo como JSON y, si hay token, la cabecera `Authorization: Bearer <token>`. Si la respuesta no es correcta lanza un `Error` con el mensaje del backend (`error`) y el código HTTP en `estado`; si no hay conexión, el mensaje es "No se pudo conectar con el servidor", y si el error llega sin JSON (fallo no controlado o backend caído tras el proxy), "El servidor no pudo completar la petición".
- **`useApi()` (`src/api.js`):** devuelve `peticion(ruta, { metodo, cuerpo, senal })`, construida sobre `peticionApi`, que añade `Authorization: Bearer <token>` si hay sesión. Si recibe un error con estado 401 teniendo sesión, llama a `cerrarSesion()` y relanza el error. `senal` es la `signal` de un `AbortController`, para cancelar la petición al desmontar el componente. Todas las llamadas al backend de los componentes usan `useApi`; no queda ningún `fetch` directo fuera de `api.js`. La función devuelta no cambia al iniciar o cerrar sesión (el token se lee de una ref), así los efectos que piden datos no se relanzan por un cambio de sesión.
- **`useSesion()`:** devuelve `{ token, usuario, estaAutenticado, iniciarSesion, cerrarSesion }`. `ProveedorSesion` envuelve la aplicación en `App.jsx` y guarda la sesión en `localStorage` con la clave `eduquest-sesion`, así se conserva al recargar. Si `localStorage` falla o tiene datos corruptos, con un rol desconocido o con el token caducado, la aplicación arranca sin sesión y la sesión inválida se borra de `localStorage`. `esSesionValida(sesion)` (en `src/contextoSesion.js`) hace esa comprobación tanto para la sesión guardada como para la respuesta del backend; para la caducidad lee el campo `exp` del JWT sin verificar la firma, que la comprueba el backend.
- **Cabecera (`Encabezado`):** con sesión iniciada muestra el nombre del usuario y el botón "Cerrar sesión", que cierra la sesión y lleva a `/login`. Si el usuario es alumno, muestra también `MarcadorProgreso` (ver [Marcador de progreso y logros](#marcador-de-progreso-y-logros)); en móvil, para que quepa, se ocultan el texto de la marca y el nombre del usuario.
- **Pantallas `/login` y `/registro`:** llaman a `POST /api/auth/login` y `POST /api/auth/registro`; si van bien (y la respuesta trae `token` y un `usuario.rol` válido, `alumno` o `docente`) inician la sesión y navegan a la ruta de inicio del rol, y si fallan muestran el mensaje del backend (por ejemplo, "Ya existe una cuenta con ese correo"). Las dos comparten ese envío mediante el hook `useEnvioAutenticacion(ruta)` (`src/useEnvioAutenticacion.js`), que devuelve `{ enviar, estaEnviando, mensajeError }`. Cada pantalla enlaza con la otra. Con sesión iniciada, `/login` y `/registro` redirigen a la ruta de inicio del rol (componente `RutaSinSesion` en `src/components/RutaSinSesion.jsx`).
- **Protección de rutas (`RutaProtegida` en `src/components/RutaProtegida.jsx`):** actúa como ruta de layout en `App.jsx` para restringir el acceso según la sesión y el rol. Si no hay sesión iniciada, redirige a `/login`; si el rol del usuario no coincide con el requerido (`alumno` para `/`, `/cuestionario/:tematicaId`, `/historial`, `/logros` y `/proponer`, o `docente` para `/docente`, `/docente/preguntas/nueva` y `/docente/propuestas`), redirige a `rutaInicioDeRol(usuario.rol)`.

#### Racha y puntos

La lógica de gamificación está en `backend/logica/` como funciones puras, sin sesión. `POST /api/corregir` usa estas funciones para actualizar el progreso:

- `fechas.js`: `ZONA_HORARIA` (`Europe/Madrid`), `obtenerFechaLocal(fecha)` (día `AAAA-MM-DD` en hora de Madrid) y `diasEntre(fechaA, fechaB)`.
- `racha.js`: `calcularNuevaRacha(rachaActual, fechaUltimaPartida, fechaHoy)` y `obtenerRachaVigente(rachaActual, fechaUltimaPartida, fechaHoy)`.
- `puntos.js`: `PUNTOS_POR_ACIERTO` (10), `calcularMultiplicador(racha)` y `calcularPuntos(aciertos, racha)`.
- `progreso.js`: `actualizarProgreso(progreso, aciertos, ahora)`, que combina racha y puntos y devuelve el progreso persistible junto con el objeto `gamificacion`.
- `logros.js`: catálogo interno de seis logros con funciones puras para obtener su estado (`obtenerLogrosConEstado`), los cumplidos y los recién desbloqueados.

`primer-cuestionario` requiere al menos una partida; `nota-perfecta`, nota máxima 10; `racha-3` y `racha-7`, mejor racha de al menos 3 y 7 días; `todas-tematicas`, haber jugado todas las temáticas disponibles; y `puntos-500`, al menos 500 puntos. Los logros no se guardan en una tabla propia: se calculan desde el historial y el progreso, por lo que tampoco se conserva la fecha de desbloqueo. Si en el futuro se añade una temática, quienes ya tenían «Explorador» lo perderán temporalmente y volverá a aparecer en `logrosNuevos` cuando jueguen esa nueva temática.

**Racha:** cuenta días naturales en hora de Madrid. La primera partida la deja en 1; jugar al día siguiente de la última partida suma 1, jugar el mismo día no la cambia y saltarse un día la reinicia a 1. La racha vigente es 0 si la última partida no fue hoy ni ayer.

**Puntos:** `10 × aciertos × multiplicador`, redondeado al entero, con `multiplicador = min(1 + 0,1 × (racha − 1), 2)`. Con racha de 1 día es ×1 y llega a ×2 con 11 días o más; por ejemplo, 3 aciertos con racha de 4 días dan `30 × 1,3 = 39` puntos.

El progreso se persiste por usuario en `progreso_usuarios`; su esquema y claves se detallan en [Backend](#backend).

`POST /api/corregir` incluye el objeto `gamificacion` en sus respuestas exitosas (véase el [ejemplo de respuesta](#post-apicorregir)). La racha corresponde a la partida recién registrada; el multiplicador se calcula con esa racha y los puntos totales acumulan las partidas anteriores. `logrosNuevos` contiene únicamente los logros que pasan a cumplirse con esa partida. `GET /api/progreso` calcula el estado de los seis logros al consultar el historial y el progreso guardado. `backend/tests/logros.test.js` prueba estas condiciones, el endpoint y los logros nuevos.

`BloqueGamificacion` (`frontend/src/components/BloqueGamificacion.jsx`) muestra en el resumen los puntos ganados en la partida, el multiplicador solo cuando supera ×1 y cada logro nuevo recibido en `gamificacion.logrosNuevos`. El bloque solo aparece cuando la respuesta de corrección incluye `gamificacion`; si `logrosNuevos` aún no está disponible, los puntos y la racha se muestran igualmente sin logros.

#### Marcador de progreso y logros

- **`useProgreso()` (`src/contextoProgreso.js`):** devuelve `{ progreso, estaCargando, mensajeError, recargarProgreso }`, donde `progreso` es la respuesta de `GET /api/progreso`. `ProveedorProgreso` envuelve la aplicación dentro de `ProveedorSesion` y solo pide el progreso si la sesión es de un alumno; con un docente o sin sesión `progreso` es `null` y no se hace ninguna petición. Al cambiar de sesión se descartan los datos del usuario anterior.
- **Actualización al terminar un cuestionario:** `PantallaPregunta` llama a `recargarProgreso()` cuando `POST /api/corregir` responde bien, así la cabecera muestra la nueva racha y los nuevos puntos sin recargar la página.
- **`MarcadorProgreso`:** enlace a `/logros` en la cabecera con la racha vigente (`aria-label="Racha de N días"`) y los puntos totales.
- **`PaginaLogros` y `TarjetaLogro`:** una tarjeta por logro con su nombre, su descripción y el texto "Conseguido" o "Bloqueado", para que el estado no dependa solo del color. Las bloqueadas se atenúan con colores más apagados en lugar de `opacity`, para mantener el contraste del texto. Una columna en móvil, dos desde 640 px y tres desde 900 px.

### Dependencias

| Aplicación | Dependencia                                                 | Uso                                                |
| :--------- | :---------------------------------------------------------- | :------------------------------------------------- |
| Backend    | `bcryptjs`                                                  | Cifrado seguro de contraseñas antes de guardarlas. |
| Backend    | `jsonwebtoken`                                              | Firma y verificación de tokens JWT (`HS256`).      |
| Backend    | `express`                                                   | Servidor HTTP y API.                               |
| Backend    | `cors`                                                      | Permite peticiones desde otro origen.              |
| Backend    | `better-sqlite3`                                            | Motor SQLite local y persistencia de datos.        |
| Backend    | `nodemon` (desarrollo)                                      | Reinicio automático con `npm run dev`.             |
| Backend    | `supertest` (desarrollo)                                    | Peticiones HTTP a la API en los tests.             |
| Frontend   | `react`, `react-dom`                                        | Interfaz de usuario.                               |
| Frontend   | `react-router-dom`                                          | Sistema de enrutamiento y navegación cliente.      |
| Frontend   | `vite` (desarrollo)                                         | Servidor de desarrollo, proxy `/api` y build.      |
| Frontend   | `recharts`                                                  | Gráficos del historial.                            |
| Frontend   | `@fontsource/hanken-grotesk`, `@fontsource/space-grotesk`   | Fuentes servidas desde el propio proyecto.         |
| Ambas      | `eslint`, `prettier`, `eslint-config-prettier` (desarrollo) | Calidad y formato del código.                      |
| Raíz       | `husky` (desarrollo)                                        | Hooks de Git.                                      |

### Decisiones técnicas

- **Persistencia en SQLite con migraciones versionadas:** se utiliza SQLite local embebido mediante `better-sqlite3` para almacenar las temáticas, preguntas, historial y progreso en `backend/datos/eduquest.db` sin requerir servicios externos ni servidores adicionales. El esquema y las claves de `progreso_usuarios` se documentan en el apartado Backend. El esquema se gestiona mediante una lista ordenada de migraciones versionadas y controladas por `PRAGMA user_version`. Si la base de datos está vacía al arrancar, se carga inicialmente desde `datos/preguntas.json`. Los tests utilizan una base en memoria (`:memory:`) para asegurar el aislamiento entre ejecuciones y evitar colisiones de estado.
- **Fecha inyectable para los tests:** `crearAplicacion({ obtenerAhora })` permite fijar la hora en los tests; por defecto usa la hora real. La misma marca temporal se usa para la racha y el historial de la partida.
- **Actualización de gamificación e historial transaccional:** al corregir, el progreso y el historial se calculan y escriben dentro de una transacción SQLite, de modo que una escritura fallida no deje puntos o racha guardados sin su partida.
- **5 preguntas aleatorias por cuestionario:** la constante `PREGUNTAS_POR_CUESTIONARIO` de `backend/app.js` fija cuántas preguntas sirve `GET /api/preguntas` y cuántas respuestas exige `POST /api/corregir`. Así cada partida es distinta aunque se repita la temática, y una temática puede tener más preguntas en `preguntas.json` sin dejar de poder corregirse. El backend nunca envía la respuesta correcta al cliente, solo en la corrección.
- **Validación de preguntas en una función común del backend:** `validarDatosPregunta` (`backend/logica/validarPregunta.js`) concentra las reglas de una pregunta nueva para que las preguntas de los docentes y las propuestas de los alumnos sigan las mismas. El frontend no las repite: muestra el error que devuelve el backend.
- **Aplicación separada del arranque (`app.js` e `index.js`):** `crearAplicacion()` monta las rutas sin hacer `listen`, así los tests usan la aplicación con `supertest` sin ocupar un puerto. Cada instancia crea su propio historial y abre su propia base de datos (usando `:memory:` en los tests), de modo que cada prueba parte de un estado vacío; el servidor real crea una sola aplicación, así que su comportamiento no cambia.
- **Días de racha en hora de Madrid, restados en UTC:** la racha se cuenta por días naturales de España y no del servidor. Para restar días, cada fecha local se convierte a medianoche UTC, donde todos los días duran 24 h, así el cambio de hora no altera la cuenta.
- **Proxy de Vite en lugar de URLs absolutas:** el frontend llama a `/api/...` y Vite lo reenvía al backend, así no hay que configurar la URL del backend en el cliente.
- **Enrutamiento declarativo con `react-router-dom`:** cada pantalla dispone de su propia URL (`/`, `/cuestionario/:tematicaId`, `/historial`), lo que permite recargar la página directamente y utilizar el historial del navegador ("atrás" / "adelante").
- **Máximo de 10 partidas recientes:** el historial no está paginado y crece con cada cuestionario, así que el panel limita la lista (`MAXIMO_PARTIDAS_RECIENTES` en `PanelHistorial.jsx`).
- **Un CSS por componente:** cada componente lleva sus estilos y media queries, y los colores repetidos se centralizan en variables globales para no duplicar valores.
- **Variables de "Cognitive Clarity" con ámbito en `.vista-diseno`:** así el nuevo diseño se aplica solo a temáticas e historial sin cambiar el resto de pantallas.
- **Fuentes locales con `@fontsource`:** evitan peticiones a servicios externos.
- **Etiquetas de los gráficos en varias líneas:** el texto SVG no hace saltos de línea, así que los nombres largos de las temáticas se dividen para que no se solapen en móvil.
- **Diseño mobile first con puntos de ruptura de 640 y 900 px:** los estilos base de los componentes se definen para móvil sin `@media (max-width)`. Las adaptaciones para pantallas más anchas se introducen progresivamente con `@media (min-width: 640px)` y `@media (min-width: 900px)`, garantizando que no haya desplazamiento horizontal a partir de 320–360 px y que los botones mantengan al menos 44 px de altura en móvil.
- **Arranque único sin dependencias (`scripts/iniciar.js`):** funciona en un clon recién hecho antes de instalar nada. Al terminar detiene ambos servidores (en Windows con `taskkill /T` y en macOS/Linux con grupos de procesos) para no dejar puertos ocupados.
- **Repetición de exámenes suspendidos desde el historial:** la función utilitaria `esNotaAprobada` de `src/utils.js` delimita las notas aprobadas. En la lista de partidas recientes de `PanelHistorial`, cada partida suspendida muestra un botón "Repetir" con `<Link>` accesible mediante `aria-label` que navega directamente a la ruta generada por `obtenerRutaCuestionario`, facilitando al estudiante volver a realizar el cuestionario de esa temática sin pasar por el selector inicial.
- **Migración de GitLab a GitHub:** el repositorio, las issues, las etiquetas y los milestones se trasladaron a GitHub conservando la numeración de las issues, para que las referencias `#N` de los commits sigan siendo válidas. El pipeline de GitLab CI se sustituyó por un workflow de GitHub Actions con los mismos pasos, y la rama `main` está protegida: exige pull request con una aprobación y el CI en verde.
- **Autenticación stateless con JWT (7 días) y limitación conocida de roles:** los tokens se firman con `HS256` mediante `CLAVE_JWT` y caducan a los 7 días, evitando almacenar sesiones en el servidor; las contraseñas se cifran con `bcryptjs`. Como limitación conocida de esta primera iteración, el endpoint de registro permite elegir libremente el rol `docente` sin código de invitación ni aprobación previa.
- **Progreso en un contexto compartido:** la cabecera se monta en cada pantalla, pero el resumen del cuestionario no cambia de ruta. Guardar el progreso en `ProveedorProgreso` permite que el marcador se actualice al terminar la partida y que `/logros` muestre los datos ya cargados sin otra petición.
- **Todas las peticiones pasan por `useApi`:** centraliza el envío del token y el cierre de la sesión ante un 401, para que proteger rutas en el backend no obligue a tocar cada componente. El frontend descarta al arrancar los tokens caducados leyendo su `exp`, sin verificar la firma: así no se muestra como iniciada una sesión que el backend va a rechazar.

## Flujo de contribución

El repositorio está alojado en GitHub: https://github.com/irigoyen161817/g1.1. Las ramas, commits y pull requests deben seguir las reglas definidas en `CONTRIBUTING.md`. Todo cambio debe revisarse mediante una pull request antes de incorporarse a `main`.
