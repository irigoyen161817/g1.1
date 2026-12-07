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

Todas las rutas empiezan por `/api` y envían y reciben JSON.

| Método | Ruta                  | Quién puede usarla | Para qué sirve                              |
| :----- | :-------------------- | :----------------- | :------------------------------------------ |
| POST   | `/api/auth/registro`  | Cualquiera         | Crear una cuenta                            |
| POST   | `/api/auth/login`     | Cualquiera         | Iniciar sesión                              |
| GET    | `/api/tematicas`      | Cualquiera         | Listar las temáticas                        |
| GET    | `/api/preguntas`      | Cualquiera         | Obtener las preguntas de un cuestionario    |
| POST   | `/api/preguntas`      | Docente            | Añadir una pregunta a los cuestionarios     |
| POST   | `/api/propuestas`     | Alumno             | Proponer una pregunta para que se revise    |
| GET    | `/api/propuestas`     | Docente            | Listar las propuestas pendientes de revisar |
| PATCH  | `/api/propuestas/:id` | Docente            | Aprobar o rechazar una propuesta            |
| POST   | `/api/corregir`       | Alumno             | Corregir un cuestionario y guardar la nota  |
| GET    | `/api/historial`      | Alumno             | Consultar las partidas y sus estadísticas   |
| GET    | `/api/progreso`       | Alumno             | Consultar los puntos, la racha y los logros |
| GET    | `/api/mensajes`       | Cualquiera         | Comprobar que el servidor responde          |

**Cómo se identifica el usuario.** Las rutas de alumno o de docente necesitan el token que devuelven el registro y el login, enviado en la cabecera `Authorization: Bearer <token>` (el frontend lo añade solo con useApi). Sin token, o con uno caducado o manipulado, responden 401; si el token es de otro rol, responden 403. Estos dos errores no se repiten en cada endpoint.

**Cómo se informa de un error.** Además del código HTTP, el cuerpo trae un campo error con el motivo, que el frontend muestra tal cual. Por ejemplo: `{ "error": "La tematica solicitada no existe" }`.

Cada endpoint se describe a continuación con el mismo esquema: qué hace, qué recibe, qué responde y qué errores puede devolver.

---

##### `POST /api/auth/registro` · Crear una cuenta

Crea una cuenta nueva y deja al usuario con la sesión ya iniciada, sin tener que hacer login después.

- **Acceso:** cualquiera.
- **Recibe:** el nombre (de 2 a 50 caracteres), el correo, la contraseña (al menos 8 caracteres) y el rol, que puede ser alumno o docente.
- **Responde 201:** un token y los datos públicos del usuario (id, nombre, correo y rol). El correo se guarda en minúsculas y sin espacios, y la contraseña cifrada con bcryptjs, nunca en claro.
- **Errores:** 400 si algún dato no cumple las reglas, indicando cuál; 409 si ya existe una cuenta con ese correo.

El token es un JWT firmado con la clave del servidor que caduca a los 7 días; el frontend lo guarda para las siguientes peticiones.

Ejemplo de respuesta:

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

---

##### `POST /api/auth/login` · Iniciar sesión

Comprueba el correo y la contraseña de una cuenta existente.

- **Acceso:** cualquiera.
- **Recibe:** el correo y la contraseña.
- **Responde 200:** un token nuevo y los datos del usuario, con el mismo formato que el registro.
- **Errores:** 401 con "Correo o contrasena incorrectos", tanto si el correo no existe como si la contraseña no coincide, para no revelar qué correos están registrados.

---

##### `GET /api/tematicas` · Listar las temáticas

Devuelve las temáticas que el alumno ve en la pantalla de inicio.

- **Acceso:** cualquiera.
- **Recibe:** nada.
- **Responde 200:** la lista de temáticas, cada una con su id, nombre, descripción y la ruta de su logo. No incluye las preguntas.

Ejemplo de respuesta:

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

---

##### `GET /api/preguntas` · Obtener las preguntas de un cuestionario

Prepara un cuestionario de una temática.

- **Acceso:** cualquiera.
- **Recibe:** la temática en la URL, por su id (`?id=cat-filosofia`) o por su nombre (`?tematica=Filosofía`, sin distinguir mayúsculas).
- **Responde 200:** 5 preguntas aprobadas elegidas al azar, o todas si la temática tiene menos, para que cada partida sea distinta. Cada pregunta trae su id, el enunciado y las cuatro opciones, pero no cuál es la correcta: el alumno solo la conoce al corregir.
- **Errores:** 404 si la temática no existe o no se indica ninguna.

Ejemplo de respuesta (solo la primera pregunta):

```json
[
  {
    "id": "preg-fil-01",
    "enunciado": "¿Qué filósofo propuso el método dialéctico basado en preguntas sucesivas conocido como mayéutica?",
    "opciones": ["Sócrates", "Platón", "Aristóteles", "Heráclito"]
  }
]
```

---

##### `POST /api/preguntas` · Añadir una pregunta

El docente añade una pregunta a una temática, y desde ese momento puede salir en los cuestionarios.

- **Acceso:** docente.
- **Recibe:** la temática, el enunciado, las cuatro opciones y la posición de la correcta (de 0 a 3).
- **Responde 201:** la pregunta creada, con su id nuevo (preg- seguido de un identificador aleatorio) y el estado aprobada. Se guarda también quién la ha escrito y cuándo.
- **Errores:** 400 si falla alguna de las reglas de abajo, con el motivo; 404 si la temática no existe; 500 con "No se pudo crear la pregunta" si falla la base de datos.

Antes de guardarla se quitan los espacios del principio y del final de los textos y se comprueba que:

- El enunciado tiene de 10 a 300 caracteres.
- Hay exactamente 4 opciones, de 1 a 150 caracteres cada una y sin repetir (sin distinguir mayúsculas).
- La respuesta correcta es un número entero de 0 a 3.

Ejemplo de cuerpo:

```json
{
  "tematicaId": "cat-filosofia",
  "enunciado": "¿Quién escribió la Crítica de la razón pura?",
  "opciones": ["Kant", "Hegel", "Descartes", "Hume"],
  "respuestaCorrecta": 0
}
```

Ejemplo de respuesta:

```json
{
  "id": "preg-3f2b8c1e-6a4d-4e0b-9c5a-2d7f1e8b0a91",
  "tematicaId": "cat-filosofia",
  "enunciado": "¿Quién escribió la Crítica de la razón pura?",
  "opciones": ["Kant", "Hegel", "Descartes", "Hume"],
  "respuestaCorrecta": 0,
  "estado": "aprobada"
}
```

---

##### `POST /api/propuestas` · Proponer una pregunta

El alumno propone una pregunta para que la revise un docente.

- **Acceso:** alumno.
- **Recibe y valida** lo mismo que `POST /api/preguntas`.
- **Responde 201:** igual que `POST /api/preguntas`, pero con el estado pendiente. La pregunta no sale en los cuestionarios ni se acepta al corregir hasta que un docente la aprueba.
- **Errores:** los mismos que `POST /api/preguntas`.

---

##### `GET /api/propuestas` · Listar las propuestas pendientes

Devuelve las propuestas que el docente tiene que revisar.

- **Acceso:** docente.
- **Recibe:** nada.
- **Responde 200:** las propuestas pendientes, de la más antigua a la más reciente, para revisarlas en el orden en que llegaron. Cada una trae la temática (id y nombre), el enunciado, las opciones, cuál es la correcta, el nombre del autor y la fecha de envío. Si el autor ha borrado su cuenta, el nombre llega vacío (null).
- **Errores:** 500 si falla la base de datos.

Ejemplo de respuesta:

```json
[
  {
    "id": "preg-3f2b8c1e-6a4d-4e0b-9c5a-2d7f1e8b0a91",
    "tematicaId": "cat-filosofia",
    "tematicaNombre": "Filosofía",
    "enunciado": "¿Quién escribió la Crítica de la razón pura?",
    "opciones": ["Kant", "Hegel", "Descartes", "Hume"],
    "respuestaCorrecta": 0,
    "autorNombre": "Ana García",
    "fechaCreacion": "2026-12-01T09:15:00.000Z"
  }
]
```

---

##### `PATCH /api/propuestas/:id` · Aprobar o rechazar una propuesta

El docente decide qué pasa con una propuesta pendiente.

- **Acceso:** docente.
- **Recibe:** el id de la propuesta en la ruta y la decisión en el cuerpo: `{ "estado": "aprobada" }` o `{ "estado": "rechazada" }`.
- **Responde 200:** el id y el nuevo estado. Una propuesta aprobada pasa a salir en los cuestionarios de su temática; una rechazada se conserva, pero no se usa.
- **Errores:** 400 si el estado no es ninguno de esos dos; 404 con "La propuesta no existe o ya fue revisada", por ejemplo si otro docente se ha adelantado; 500 si falla la base de datos.

Ejemplo de respuesta:

```json
{ "id": "preg-3f2b8c1e-6a4d-4e0b-9c5a-2d7f1e8b0a91", "estado": "aprobada" }
```

---

##### `POST /api/corregir` · Corregir un cuestionario

El frontend lo envía cuando el alumno responde la última pregunta. Con esa única petición, el backend:

1. Corrige las respuestas y calcula la nota sobre 10, con un decimal.
2. Guarda la partida en el historial del alumno.
3. Actualiza su racha y sus puntos, y comprueba si ha desbloqueado algún logro (ver [Racha, puntos y logros](#racha-puntos-y-logros)).

Los pasos 2 y 3 se guardan juntos: si algo falla, no se guarda nada.

- **Acceso:** alumno.
- **Recibe:** la temática y, por cada pregunta, su id y la opción elegida (de 0 a 3).
- **Responde 200:** los aciertos, los fallos, la nota, el detalle de cada pregunta (opción elegida, opción correcta y si ha acertado) y lo que ha ganado en la partida: racha, puntos, multiplicador, puntos acumulados y logros nuevos.
- **Errores:**
  - 400 si el cuerpo no tiene el formato esperado, faltan o sobran respuestas (tiene que haber 5, o tantas como preguntas tenga la temática si son menos), hay una pregunta repetida o alguna opción no es un entero de 0 a 3.
  - 404 si la temática o alguna de las preguntas no existe.
  - 500 si no se pudo guardar la corrección.

Ejemplo de cuerpo:

```json
{
  "tematicaId": "cat-filosofia",
  "respuestas": [
    { "idPregunta": "preg-fil-01", "indiceRespuesta": 0 },
    { "idPregunta": "preg-fil-02", "indiceRespuesta": 2 }
  ]
}
```

Ejemplo de respuesta (con el detalle de solo dos preguntas):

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

---

##### `GET /api/historial` · Consultar las partidas

Devuelve lo que muestra la pantalla de historial del alumno.

- **Acceso:** alumno.
- **Recibe:** nada.
- **Responde 200:** dos listas. La primera, las partidas del alumno de la más antigua a la más reciente, con la fecha, la temática, los aciertos sobre el total y la nota. La segunda, por cada temática jugada, cuántos cuestionarios ha hecho y su nota media, que se usan en los gráficos. Si el alumno aún no ha jugado, las dos llegan vacías.

Ejemplo de respuesta:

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

---

##### `GET /api/progreso` · Consultar los puntos, la racha y los logros

Devuelve lo que muestran el marcador de la cabecera y la pantalla de logros.

- **Acceso:** alumno.
- **Recibe:** nada.
- **Responde 200:** los puntos acumulados, la racha actual, la mejor racha y los seis logros, indicando cuáles tiene desbloqueados. La racha actual vale 0 si no ha jugado ni hoy ni ayer, aunque la guardada sea mayor, porque la racha se rompe al saltarse un día.
- **Errores:** 500 con "No se pudo obtener el progreso" si falla la base de datos.

Ejemplo de respuesta:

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

---

##### `GET /api/mensajes` · Comprobar que el servidor responde

Sirve para comprobar a mano que el backend está levantado; el frontend no lo usa.

- **Acceso:** cualquiera.
- **Recibe:** nada.
- **Responde 200:** un mensaje fijo y la hora del servidor.

Ejemplo de respuesta:

```json
{
  "estado": "conectado",
  "mensaje": "Servidor backend conectado exitosamente con el frontend",
  "marcaTiempo": "2026-10-16T10:30:00.000Z"
}
```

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

#### Rutas

`App.jsx` define las rutas con `react-router-dom`. Así se pasa de una pantalla a otra:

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

| Ruta                        | Acceso    | Componente                | Qué muestra                                                  | Hijos                                          |
| :-------------------------- | :-------- | :------------------------ | :----------------------------------------------------------- | :--------------------------------------------- |
| `/`                         | `alumno`  | `SeleccionTematica`       | Temáticas, acceso al historial y enlace para proponer        | `TarjetaTematica`, `AccesoHistorial`           |
| `/cuestionario/:tematicaId` | `alumno`  | `PaginaCuestionario`      | El cuestionario, o un 404 si la temática no existe           | `PantallaPregunta`                             |
| —                           | `alumno`  | `ResumenCuestionario`     | Nota, aciertos, recompensas y detalle de cada pregunta       | `BloqueGamificacion`, `DetallePregunta`        |
| `/historial`                | `alumno`  | `PanelHistorial`          | Resumen, dos gráficos y últimas partidas                     | `EvolucionHistorial`, `EstadisticasCategorias` |
| `/logros`                   | `alumno`  | `PaginaLogros`            | Los 6 logros con su estado y cuántos lleva conseguidos       | `TarjetaLogro`                                 |
| `/proponer`                 | `alumno`  | `PaginaNuevaPregunta`     | El formulario de pregunta; queda pendiente de revisión       | `FormularioPregunta`                           |
| `/docente`                  | `docente` | `PanelDocente`            | Accesos a añadir preguntas y a revisar propuestas            | —                                              |
| `/docente/preguntas/nueva`  | `docente` | `PaginaNuevaPregunta`     | Temática, enunciado, cuatro opciones y respuesta correcta    | `FormularioPregunta`                           |
| `/docente/propuestas`       | `docente` | `PaginaRevisarPropuestas` | Las propuestas pendientes con los botones Aprobar y Rechazar | `TarjetaPropuesta`                             |
| `/login`                    | Público   | `PaginaInicioSesion`      | Formulario de correo y contraseña                            | `TarjetaAutenticacion`                         |
| `/registro`                 | Público   | `PaginaRegistro`          | Nombre, correo, contraseña y rol                             | `TarjetaAutenticacion`                         |

- **Cabecera:** todas las pantallas muestran `Encabezado`; en `/login` y `/registro` lo incluye `TarjetaAutenticacion`.
- **Historial:** `EvolucionHistorial` es un gráfico de líneas con la evolución de las notas y `EstadisticasCategorias`, uno de barras por temática.
- **Pantalla del cuestionario:** `PantallaPregunta` contiene `ProgresoCuestionario`, `TarjetaPregunta`, `ControlesPregunta` y `ResumenCuestionario`. El resumen es un estado dentro del cuestionario, no una ruta.
- **Rutas desconocidas:** `*` redirige a `/`, y desde ahí `RutaProtegida` lleva a `/login` si no hay sesión o a `/docente` si el rol es `docente`.
- **Navegación:** `BrowserRouter`, `Routes` y `Route` en `App.jsx`. `SeleccionTematica` navega con `useNavigate`, y `PanelHistorial` usa `useNavigate` para volver y `<Link>` para repetir un suspendido.

#### Sesión e inicio de sesión

- **`peticionApi(ruta, { metodo, cuerpo, token, senal })` (`src/api.js`):** envía el cuerpo como JSON y, si hay token, la cabecera `Authorization`. Si la respuesta falla lanza un `Error` con el mensaje del backend y el código HTTP en `estado`:
  - Sin conexión: "No se pudo conectar con el servidor".
  - Error sin JSON (fallo no controlado o backend caído tras el proxy): "El servidor no pudo completar la petición".
- **`useApi()` (`src/api.js`):** devuelve `peticion(ruta, { metodo, cuerpo, senal })`, que añade el token de la sesión. Ante un `401` con sesión, llama a `cerrarSesion()` y relanza el error.
  - `senal` es la `signal` de un `AbortController`, para cancelar la petición al desmontar el componente.
  - La función no cambia al iniciar o cerrar sesión (lee el token de una ref), así los efectos que piden datos no se relanzan.
  - Todas las llamadas al backend pasan por `useApi`; no hay `fetch` directos fuera de `api.js`.
- **`useSesion()`:** devuelve `{ token, usuario, estaAutenticado, iniciarSesion, cerrarSesion }`. `ProveedorSesion` guarda la sesión en `localStorage` (clave `eduquest-sesion`) para conservarla al recargar.
- **Sesión inválida:** si `localStorage` falla o tiene datos corruptos, un rol desconocido o un token caducado, la aplicación arranca sin sesión y la borra. `esSesionValida(sesion)` (`src/contextoSesion.js`) lo comprueba leyendo el `exp` del JWT sin verificar la firma, que verifica el backend.
- **Cabecera (`Encabezado`):** con sesión muestra el nombre del usuario y "Cerrar sesión", que lleva a `/login`. Al alumno le muestra también `MarcadorProgreso`; en móvil se ocultan el texto de la marca y el nombre del usuario para que quepa.
- **`/login` y `/registro`:** llaman a `POST /api/auth/login` y `POST /api/auth/registro` mediante `useEnvioAutenticacion(ruta)`, que devuelve `{ enviar, estaEnviando, mensajeError }`.
  - Si la respuesta trae `token` y un rol válido, inician la sesión y llevan a la ruta de inicio del rol.
  - Si falla, muestran el mensaje del backend (por ejemplo, "Ya existe una cuenta con ese correo").
  - Con sesión iniciada, `RutaSinSesion` redirige las dos a la ruta de inicio del rol.
- **`RutaProtegida`:** ruta de layout que exige sesión y el rol de la ruta (ver la tabla de [rutas](#rutas)). Sin sesión redirige a `/login`, y con otro rol a `rutaInicioDeRol(usuario.rol)`.

#### Preguntas y propuestas

`PaginaNuevaPregunta` sirve para el alta de preguntas del docente (`/docente/preguntas/nueva`, envía a `POST /api/preguntas`) y para las propuestas del alumno (`/proponer`, envía a `POST /api/propuestas`).

- **Props de `PaginaNuevaPregunta`:** `rutaEnvio`, `rutaVolver`, `textoVolver`, `titulo`, `descripcion`, `textoBoton`, `textoEnviando` y `obtenerMensajeExito(nombreTematica)`. Los valores por defecto son los del docente.
- **Propuesta enviada:** muestra "Gracias. Tu pregunta queda pendiente de revisión por un profesor.". La pregunta no sale en los cuestionarios hasta que un docente la aprueba.
- **Props de `FormularioPregunta`:**
  - `tematicas`: las que se pueden elegir, obtenidas con `useTematicas`.
  - `textoBoton` y `textoEnviando` (por defecto `Guardando pregunta...`).
  - `mensajeExito`: confirmación junto al botón; `alCambiar` se llama al editar cualquier campo, por ejemplo para ocultarla.
  - `alEnviar`: recibe `{ tematicaId, enunciado, opciones, respuestaCorrecta }` y lanza un error si el envío falla.
- **Durante el envío:** los campos y el enlace de vuelta se bloquean, para que no se salga sin ver la confirmación y se repita la pregunta.
- **Tras guardar:** se vacían todos los campos salvo la temática y el foco vuelve al enunciado sin mover la vista, para que en móvil se siga viendo la confirmación. Si falla, el foco vuelve al botón y se muestra el error del backend sin perder lo escrito.
- **Validación en el navegador:** `required`, `minLength` y `maxLength` con los límites de `validarPregunta.js`. No recortan espacios, así que un texto formado solo por espacios lo rechaza el backend.
- **Limitaciones conocidas:**
  - Si el token caduca, el backend responde `401`, `useApi` cierra la sesión y se pierde lo escrito. Es poco probable, porque el token dura 7 días.
  - "Cerrar sesión" y el botón atrás del navegador no se bloquean al guardar: la pregunta se crea, pero no se ve la confirmación. Bloquearlos con `useBlocker` exigiría cambiar `BrowserRouter` por `createBrowserRouter` en toda la aplicación.

`PaginaRevisarPropuestas` (`/docente/propuestas`) pide `GET /api/propuestas` y muestra cada propuesta con `TarjetaPropuesta` (props `propuesta`, `estaRevisando` y `alRevisar(id, estado)`):

- **Tarjeta:** temática, autor ("un alumno que ya no existe" si se borró su cuenta), enunciado y las cuatro opciones. La correcta se marca en verde y con el texto "Correcta", para no depender solo del color.
- **Aprobar o rechazar:** llama a `PATCH /api/propuestas/:id`. Si va bien, la tarjeta desaparece y se anuncia el resultado; si falla (por ejemplo, porque otro docente ya la revisó), se muestra el mensaje del backend y se vuelve a pedir la lista.
- **Foco y botones:** mientras se revisa una propuesta se desactivan los botones de todas, y al terminar el foco pasa al título, porque el botón pulsado puede haber desaparecido.
- **Sin propuestas:** muestra "No hay propuestas pendientes.".

#### Marcador de progreso y logros

- **`useProgreso()` (`src/contextoProgreso.js`):** devuelve `{ progreso, estaCargando, mensajeError, recargarProgreso }`, con `progreso` igual a la respuesta de `GET /api/progreso`. `ProveedorProgreso` solo lo pide si la sesión es de un alumno; si no, vale `null`. Al cambiar de sesión descarta los datos del usuario anterior.
- **Al terminar un cuestionario:** `PantallaPregunta` llama a `recargarProgreso()` cuando `POST /api/corregir` responde bien, así la cabecera se actualiza sin recargar la página.
- **`MarcadorProgreso`:** enlace a `/logros` en la cabecera con la racha vigente (`aria-label="Racha de N días"`) y los puntos totales.
- **`BloqueGamificacion`:** en el resumen, los puntos ganados, el multiplicador si supera ×1 y cada logro de `gamificacion.logrosNuevos`. Solo aparece si la corrección incluye `gamificacion`.
- **`PaginaLogros` y `TarjetaLogro`:** una tarjeta por logro con su nombre, su descripción y "Conseguido" o "Bloqueado", para no depender solo del color. Las bloqueadas usan colores más apagados en lugar de `opacity`, para mantener el contraste. Una columna en móvil, dos desde 640 px y tres desde 900 px.

#### Utilidades compartidas (`src/utils.js`)

- `formatearNota` y `formatearFecha`.
- `obtenerClaseNota` y `esNotaAprobada`, con los umbrales `NOTA_MINIMA_APROBADO = 5` y `NOTA_MINIMA_ALTA = 8`.
- `obtenerRutaCuestionario(tematicaId)`: ruta del cuestionario de una temática.
- `rutaInicioDeRol(rol)`: `/` para el alumno y `/docente` para el docente.

### Dependencias

| Aplicación | Dependencia                                                 | Uso                                           |
| :--------- | :---------------------------------------------------------- | :-------------------------------------------- |
| Backend    | `express`                                                   | Servidor HTTP y API.                          |
| Backend    | `cors`                                                      | Permite peticiones desde otro origen.         |
| Backend    | `better-sqlite3`                                            | Motor SQLite local y persistencia de datos.   |
| Backend    | `bcryptjs`                                                  | Cifrado de contraseñas antes de guardarlas.   |
| Backend    | `jsonwebtoken`                                              | Firma y verificación de tokens JWT (`HS256`). |
| Backend    | `nodemon` (desarrollo)                                      | Reinicio automático con `npm run dev`.        |
| Backend    | `supertest` (desarrollo)                                    | Peticiones HTTP a la API en los tests.        |
| Frontend   | `react`, `react-dom`                                        | Interfaz de usuario.                          |
| Frontend   | `react-router-dom`                                          | Rutas y navegación en el cliente.             |
| Frontend   | `recharts`                                                  | Gráficos del historial.                       |
| Frontend   | `@fontsource/hanken-grotesk`, `@fontsource/space-grotesk`   | Fuentes servidas desde el propio proyecto.    |
| Frontend   | `vite` (desarrollo)                                         | Servidor de desarrollo, proxy `/api` y build. |
| Ambas      | `eslint`, `prettier`, `eslint-config-prettier` (desarrollo) | Calidad y formato del código.                 |
| Raíz       | `husky` (desarrollo)                                        | Hooks de Git.                                 |

### Decisiones técnicas

#### Backend

- **SQLite con migraciones versionadas:** `better-sqlite3` guarda todos los datos en un fichero local, sin servicios externos. El esquema se crea con una lista ordenada de migraciones controladas por `PRAGMA user_version`, y si la base está vacía al arrancar se carga desde `datos/preguntas.json`.
- **Aplicación separada del arranque (`app.js` e `index.js`):** `crearAplicacion()` monta las rutas sin hacer `listen`, así los tests usan `supertest` sin ocupar un puerto. Cada instancia abre su propia base de datos (`:memory:` en los tests), de modo que cada prueba parte de un estado vacío.
- **Fecha inyectable:** `crearAplicacion({ obtenerAhora })` permite fijar la hora en los tests; por defecto usa la real. La misma marca temporal sirve para la racha y para el historial de la partida.
- **Corrección en una transacción:** el progreso y el historial se escriben en una transacción SQLite, para que un fallo no deje puntos o racha guardados sin su partida.
- **5 preguntas aleatorias por cuestionario:** `PREGUNTAS_POR_CUESTIONARIO` fija cuántas preguntas sirve `GET /api/preguntas` y cuántas respuestas exige `POST /api/corregir`. Cada partida es distinta aunque se repita la temática, y el backend solo envía la respuesta correcta en la corrección.
- **Validación de preguntas en una función común:** `validarDatosPregunta` aplica las mismas reglas a las preguntas de los docentes y a las propuestas de los alumnos. El frontend no las repite: muestra el error del backend.
- **Días de racha en hora de Madrid, restados en UTC:** la racha cuenta días naturales de España, no del servidor. Para restar días, cada fecha local se pasa a medianoche UTC, donde todos los días duran 24 h, así el cambio de hora no altera la cuenta.
- **Autenticación sin estado con JWT:** los tokens se firman con `HS256` y `CLAVE_JWT` y caducan a los 7 días, sin guardar sesiones en el servidor; las contraseñas se cifran con `bcryptjs`. Como limitación conocida, el registro permite elegir el rol `docente` sin invitación ni aprobación.

#### Frontend

- **Proxy de Vite en lugar de URLs absolutas:** el frontend llama a `/api/...` y Vite lo reenvía al backend, así no hay que configurar la URL del backend en el cliente.
- **Enrutamiento declarativo con `react-router-dom`:** cada pantalla tiene su propia URL (ver la tabla de [rutas](#rutas)), así se puede recargar y usar "atrás" y "adelante" del navegador.
- **Todas las peticiones pasan por `useApi`:** centraliza el token y el cierre de sesión ante un `401`, así proteger una ruta del backend no obliga a tocar cada componente. Al arrancar se descartan los tokens caducados leyendo su `exp`, para no mostrar como iniciada una sesión que el backend va a rechazar.
- **Progreso en un contexto compartido:** el resumen del cuestionario no cambia de ruta, así que guardar el progreso en `ProveedorProgreso` permite actualizar el marcador al terminar la partida. `/logros` usa los datos ya cargados sin otra petición.
- **Repetir suspendidos desde el historial:** cada partida suspendida (según `esNotaAprobada`) tiene un botón "Repetir" con `aria-label` que lleva al cuestionario de su temática sin pasar por el selector.
- **Máximo de 10 partidas recientes:** el historial no está paginado y crece con cada cuestionario, así que el panel limita la lista (`MAXIMO_PARTIDAS_RECIENTES` en `PanelHistorial.jsx`).
- **Un CSS por componente:** cada componente lleva sus estilos y media queries, y los colores repetidos se centralizan en variables globales.
- **Variables de "Cognitive Clarity" con ámbito en `.vista-diseno`:** el diseño se aplica a todas las pantallas salvo el cuestionario, sin afectar a sus estilos.
- **Fuentes locales con `@fontsource`:** evitan peticiones a servicios externos.
- **Etiquetas de los gráficos en varias líneas:** el texto SVG no hace saltos de línea, así que los nombres largos de las temáticas se dividen para que no se solapen en móvil.
- **Mobile first con puntos de ruptura de 640 y 900 px:** los estilos base son los de móvil, sin `@media (max-width)`, y las pantallas anchas se adaptan con `@media (min-width: 640px)` y `@media (min-width: 900px)`. No hay desplazamiento horizontal desde 320 px y los botones miden al menos 44 px de alto en móvil.

#### Calidad y repositorio

- **Arranque único sin dependencias (`scripts/iniciar.js`):** funciona en un clon recién hecho antes de instalar nada. Al terminar detiene los dos servidores (`taskkill /T` en Windows y grupos de procesos en macOS y Linux) para no dejar puertos ocupados.
- **Formato y lint comprobados en cada commit y en el CI:** los hooks de Husky y GitHub Actions ejecutan las mismas comprobaciones, así un error se detecta antes de subirlo y no puede llegar a `main`.
- **Migración de GitLab a GitHub:** el repositorio, las issues, las etiquetas y los milestones se trasladaron conservando la numeración de las issues, para que las referencias `#N` de los commits sigan siendo válidas. GitLab CI se sustituyó por GitHub Actions con los mismos pasos, y `main` exige pull request con una aprobación y el CI en verde.

## Flujo de contribución

El repositorio está alojado en GitHub: https://github.com/irigoyen161817/g1.1. Las ramas, commits y pull requests siguen las reglas de `CONTRIBUTING.md`, y todo cambio se revisa mediante una pull request antes de incorporarse a `main`.
