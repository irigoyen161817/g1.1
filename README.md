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

Este comando instala o actualiza las dependencias de la raíz, del backend y del frontend, y después levanta los dos servidores en modo desarrollo en la misma terminal, con la salida de cada uno etiquetada como [backend] o [frontend]:

- Backend: http://localhost:3000
- Frontend: http://localhost:5173

Pulsa Ctrl+C para detener los dos a la vez; si uno se detiene de forma inesperada, el otro también se detiene. Se puede volver a ejecutar en cualquier momento, por ejemplo después de cambiar de rama, para sincronizar las dependencias con los package-lock.json.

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
| `PUERTO`          | Variable de entorno       | 3000                        | Puerto en el que escucha el backend.                                  |
| `RUTA_BASE_DATOS` | Variable de entorno       | `backend/datos/eduquest.db` | Fichero de la base de datos SQLite local.                             |
| `CLAVE_JWT`       | Variable de entorno       | Una clave de desarrollo     | Firma de los tokens JWT. Definirla en producción; si falta, se avisa. |
| Proxy de la API   | `frontend/vite.config.js` | http://localhost:3000       | Vite reenvía al backend las peticiones que empiezan por /api.         |

Si cambias el puerto, actualiza también el destino del proxy en `frontend/vite.config.js`.

## Otros comandos

| Dónde    | Comando                | Qué hace                                             |
| :------- | :--------------------- | :--------------------------------------------------- |
| Raíz     | `npm run lint`         | Ejecuta ESLint en frontend y backend.                |
| Raíz     | `npm run format`       | Aplica Prettier a frontend y backend.                |
| Raíz     | `npm run format:check` | Comprueba el formato sin modificar archivos.         |
| Raíz     | `npm test`             | Ejecuta los tests del backend.                       |
| Frontend | `npm run build`        | Genera la versión de producción en `frontend/dist/`. |
| Frontend | `npm run preview`      | Sirve localmente la versión generada con build.      |

El backend y el frontend tienen también sus propios scripts de lint y formato, y el backend su propio `npm test`.

## Tests

Los tests son del backend y están en `backend/tests/`. Se ejecutan desde la raíz o desde la carpeta del backend con:

```bash
npm test
```

Usan el runner que trae Node.js y supertest, que hace peticiones HTTP a la aplicación sin levantar el servidor. Cada test crea su propia aplicación con una base de datos en memoria, así ninguno depende de lo que haya hecho otro.

Hay tres tipos de tests:

### Tests de la API

Hacen peticiones a los endpoints y comprueban tanto la respuesta correcta como cada error que pueden devolver: datos no válidos, falta de sesión, rol equivocado, recursos que no existen y fallos de la base de datos.

- `autenticacion.test.js`: el registro y el login, que el correo se guarda normalizado y la contraseña cifrada, y que se rechazan tokens no válidos y roles equivocados.
- `tematicas.test.js`: que se listan todas las temáticas sin sus preguntas.
- `preguntas.test.js`: que las preguntas de un cuestionario llegan sin la respuesta correcta, buscando la temática por id o por nombre.
- `crearPregunta.test.js`: que el docente puede añadir preguntas y que se aplica cada regla de validación.
- `propuestas.test.js`: que las propuestas del alumno quedan pendientes y no se usan hasta que un docente las aprueba, y la revisión del docente.
- `corregir.test.js`: la nota, los puntos y la racha de cada partida, incluidos el cambio de día en Madrid y que no se guarda nada si algo falla.
- `historial.test.js`: que cada alumno ve solo sus partidas y sus estadísticas.
- `logros.test.js`: cuándo se consigue cada logro, que la corrección avisa solo de los nuevos y lo que devuelve el endpoint de progreso.

### Tests de la lógica

Prueban las funciones de `backend/logica/` directamente, sin pasar por la API.

- `racha.test.js`: cuándo sube, se mantiene o se reinicia la racha, también en el cambio de año y en el cambio de hora.
- `puntos.test.js`: que el multiplicador sube 0,1 por día hasta ×2 y que los puntos se redondean.
- `progreso.test.js`: que el progreso se crea en la primera partida y que acumula puntos y conserva la mejor racha.

### Tests de la base de datos

`persistencia.test.js` comprueba que las migraciones crean y actualizan las tablas sin perder datos, que la carga inicial no duplica nada y que los datos se conservan al cerrar y volver a abrir la base.

### Utilidades compartidas

`backend/tests/utilidades.js` reúne lo que repiten varios tests, para que cada uno solo contenga lo que prueba:

- **Preparar la aplicación:** crear una aplicación de prueba que cierra su base de datos al terminar, y registrar un usuario con un rol e iniciar sesión para tener su token.
- **Preparar datos:** una pregunta válida y las respuestas de un cuestionario con tantos aciertos como se pida.
- **Hacer peticiones:** enviar una corrección, una pregunta o una propuesta, y pedir el historial, con el token indicado.
- **Comprobar fallos:** simular un fallo de la base de datos al guardar una pregunta, comprobar que la API responde 500 y leer lo que se escribió en la consola de errores.

El número de preguntas por cuestionario y de opciones por pregunta se toma de las constantes de app.js, así los tests no se desincronizan si cambian.

## Calidad y formato del código

- **ESLint** detecta errores en cada aplicación y **Prettier** impone el formato, con eslint-config-prettier para que no choquen.
- **Estilo de Prettier:** el backend usa punto y coma y no usa comas finales; el frontend, al revés. Los dos usan comillas simples, 2 espacios de sangría y 100 columnas. La carpeta `backend/datos/` queda fuera del formateo.
- **Hooks de Husky** (se activan al ejecutar `npm install` en la raíz):
  - Antes de cada commit: valida el nombre de la rama (`scripts/validarRama.js`), ejecuta ESLint en las dos aplicaciones y comprueba el formato.
  - Al escribir el mensaje del commit: valida su formato (`scripts/validarMensajeCommit.js`).
- **GitHub Actions** (`.github/workflows/ci.yml`, Node.js 22): se ejecuta en cada pull request y en cada push a main, con cuatro jobs en paralelo:
  - lint (frontend) y lint (backend): lint y comprobación del formato de cada aplicación.
  - build (frontend): compila el frontend.
  - test (backend): ejecuta los tests de la API.
- La rama main exige los cuatro checks en verde, así que una pull request con un test roto no puede fusionarse.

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
├── docs/                       esquema de la base de datos
├── scripts/                    arranque único y validadores de los hooks
├── .github/                    workflow de CI y plantilla de pull request
├── .husky/                     hooks de Git
├── CONTRIBUTING.md             convenciones del proyecto
└── sprint-backlog-eduquest.xlsx  product backlog, seguimiento de sprints y retrospectiva
```

### Backend

`backend/index.js` arranca el servidor en el puerto y con la base de datos configurados. La aplicación se crea en `backend/app.js` con la función crearAplicacion, a la que los tests pasan una base de datos en memoria y una fecha fija.

app.js también exporta dos constantes que usan las validaciones y los tests: PREGUNTAS_POR_CUESTIONARIO (5) y OPCIONES_POR_PREGUNTA (4).

#### Base de datos

Los datos se guardan en una base SQLite de un solo fichero, `backend/datos/eduquest.db`, que se crea sola al arrancar el backend por primera vez. Solo los repositorios de `backend/baseDatos/` la leen y la escriben; el resto del backend les pide los datos a ellos.

Tiene cinco tablas: dos con el contenido de los cuestionarios (temáticas y preguntas), una con las cuentas (usuarios) y dos con la actividad de cada alumno (historial y progreso).

![Esquema de la base de datos](docs/esquema-base-datos.svg)

| Tabla             | Qué guarda                                             | Cuándo se escribe                                                                      |
| :---------------- | :----------------------------------------------------- | :------------------------------------------------------------------------------------- |
| tematicas         | Las temáticas de los cuestionarios                     | Solo en la carga inicial                                                               |
| preguntas         | Las preguntas de cada temática, también las propuestas | En la carga inicial, cuando un docente añade una y cuando un alumno propone otra       |
| usuarios          | Las cuentas de alumnos y docentes                      | Al registrarse                                                                         |
| historial         | Una fila por cada cuestionario terminado               | Al corregir un cuestionario                                                            |
| progreso_usuarios | Una fila por alumno, con sus puntos y su racha         | Al corregir un cuestionario: se crea en la primera partida y se actualiza en las demás |

**Temáticas y preguntas**

- **Opciones:** las cuatro se guardan juntas, como un array en JSON. La respuesta correcta es la posición de una de ellas, de 0 a 3.
- **Estado de una pregunta:** las de la carga inicial y las que añade un docente nacen aprobadas; las que propone un alumno nacen pendientes, y un docente las pasa a aprobadas o rechazadas. Solo las aprobadas salen en los cuestionarios y se aceptan al corregir.
- **Autor:** las preguntas de la carga inicial no tienen autor. Si se borra la cuenta del autor, la pregunta se conserva sin autor.
- **Índices:** aceleran las dos consultas más frecuentes: las preguntas aprobadas de una temática (al servir un cuestionario) y las propuestas pendientes por fecha (al revisarlas).

**Usuarios y actividad**

- **Usuarios:** el correo es único y se guarda en minúsculas, la contraseña se guarda cifrada con bcryptjs y la propia base solo admite los roles alumno y docente.
- **Historial:** además de la temática, guarda una copia de su nombre, la nota y los aciertos sobre el total. Cada alumno solo ve sus partidas; las jugadas antes de que existieran las cuentas no tienen alumno y no se muestran a nadie.
- **Progreso:** guarda los puntos acumulados, la racha actual, la mejor racha y el día de la última partida, que sirve para saber si la racha sigue viva. Los logros no se guardan: se calculan a partir del historial y del progreso.
- **Fechas:** todas se guardan como texto en formato ISO 8601 (por ejemplo, 2026-12-01T09:15:00.000Z).

**Cómo se crea y se actualiza el esquema**

Al arrancar, el backend aplica en orden las migraciones de `backend/baseDatos/migraciones.js` que aún no tenga la base, y SQLite recuerda cuál fue la última. Así una base antigua se pone al día sin perder datos. Si después la base sigue sin temáticas, se cargan las de `backend/datos/preguntas.json` con sus preguntas.

| Versión | Qué cambia                                                                             |
| :------ | :------------------------------------------------------------------------------------- |
| 1       | Crea las tablas de temáticas, preguntas e historial                                    |
| 2       | Crea la tabla de usuarios                                                              |
| 3       | Asigna cada partida del historial a un alumno                                          |
| 4       | Crea la tabla de progreso de cada alumno                                               |
| 5       | Añade a las preguntas su estado, su autor y su fecha de creación, y los índices nuevos |
| 6       | Completa la fecha y los índices en las bases que ya tenían la versión 5                |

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

**Cómo se informa de un error.** Además del código HTTP, el cuerpo trae un campo error con el motivo, que el frontend muestra tal cual. Los errores de sesión son iguales en todas las rutas protegidas:

| Código | Cuándo                                           | Mensaje                            |
| :----- | :----------------------------------------------- | :--------------------------------- |
| 401    | Falta el token, está caducado o se ha manipulado | Debes iniciar sesion               |
| 403    | El token es de un usuario con otro rol           | No tienes permiso para esta accion |

Ejemplo de respuesta de error (401):

```json
{ "error": "Debes iniciar sesion" }
```

Cada endpoint se describe a continuación con el mismo esquema: qué hace, qué recibe, qué responde y qué errores puede devolver.

---

##### `POST /api/auth/registro` · Crear una cuenta

Crea una cuenta nueva y deja al usuario con la sesión ya iniciada, sin tener que hacer login después.

- **Acceso:** cualquiera.
- **Recibe:** el nombre (de 2 a 50 caracteres), el correo, la contraseña (al menos 8 caracteres) y el rol, que puede ser alumno o docente.
- **Responde 201:** un token y los datos públicos del usuario (id, nombre, correo y rol). El correo se guarda en minúsculas y sin espacios, y la contraseña cifrada con bcryptjs, nunca en claro.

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

Errores:

| Código | Cuándo                                    | Mensaje                                        |
| :----- | :---------------------------------------- | :--------------------------------------------- |
| 400    | El nombre no tiene de 2 a 50 caracteres   | El nombre debe tener entre 2 y 50 caracteres   |
| 400    | El correo no tiene un formato válido      | El correo no es valido                         |
| 400    | La contraseña tiene menos de 8 caracteres | La contrasena debe tener al menos 8 caracteres |
| 400    | El rol no es alumno ni docente            | El rol debe ser alumno o docente               |
| 409    | Ya hay una cuenta con ese correo          | Ya existe una cuenta con ese correo            |

Ejemplo de respuesta de error (409):

```json
{ "error": "Ya existe una cuenta con ese correo" }
```

---

##### `POST /api/auth/login` · Iniciar sesión

Comprueba el correo y la contraseña de una cuenta existente.

- **Acceso:** cualquiera.
- **Recibe:** el correo y la contraseña.
- **Responde 200:** un token nuevo y los datos del usuario, con el mismo formato que el registro.

El mensaje de error es el mismo tanto si el correo no existe como si la contraseña no coincide, para no revelar qué correos están registrados.

Errores:

| Código | Cuándo                                                                           | Mensaje                         |
| :----- | :------------------------------------------------------------------------------- | :------------------------------ |
| 401    | Falta el correo o la contraseña, el correo no existe o la contraseña no coincide | Correo o contrasena incorrectos |

Ejemplo de respuesta de error (401):

```json
{ "error": "Correo o contrasena incorrectos" }
```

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

Errores:

| Código | Cuándo                                       | Mensaje                          |
| :----- | :------------------------------------------- | :------------------------------- |
| 404    | La temática no existe o no se indica ninguna | La tematica solicitada no existe |

Ejemplo de respuesta de error (404):

```json
{ "error": "La tematica solicitada no existe" }
```

---

##### `POST /api/preguntas` · Añadir una pregunta

El docente añade una pregunta a una temática, y desde ese momento puede salir en los cuestionarios.

- **Acceso:** docente.
- **Recibe:** la temática, el enunciado, las cuatro opciones y la posición de la correcta (de 0 a 3).
- **Responde 201:** la pregunta creada, con su id nuevo (preg- seguido de un identificador aleatorio) y el estado aprobada. Se guarda también quién la ha escrito y cuándo.

Antes de guardarla se quitan los espacios del principio y del final de los textos, y se comprueban las reglas de la tabla de errores en ese orden.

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

Errores:

| Código | Cuándo                                             | Mensaje                                                     |
| :----- | :------------------------------------------------- | :---------------------------------------------------------- |
| 400    | Falta la temática                                  | Debes indicar la tematica de la pregunta                    |
| 400    | Falta el enunciado                                 | El enunciado es obligatorio                                 |
| 400    | El enunciado no tiene de 10 a 300 caracteres       | El enunciado debe tener entre 10 y 300 caracteres           |
| 400    | No hay exactamente 4 opciones                      | La pregunta debe tener exactamente 4 opciones               |
| 400    | Alguna opción no es un texto                       | Las opciones deben ser textos                               |
| 400    | Alguna opción está vacía o pasa de 150 caracteres  | Cada opcion debe tener entre 1 y 150 caracteres             |
| 400    | Hay opciones repetidas (sin distinguir mayúsculas) | Las opciones no pueden repetirse                            |
| 400    | La respuesta correcta no es un entero de 0 a 3     | La respuesta correcta debe ser un numero entero entre 0 y 3 |
| 404    | La temática no existe                              | La tematica solicitada no existe                            |
| 500    | Falla la base de datos al guardarla                | No se pudo crear la pregunta                                |

Ejemplo de respuesta de error (400):

```json
{ "error": "El enunciado debe tener entre 10 y 300 caracteres" }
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

Errores:

| Código | Cuándo                            | Mensaje                               |
| :----- | :-------------------------------- | :------------------------------------ |
| 500    | Falla la base de datos al leerlas | No se pudieron obtener las propuestas |

Ejemplo de respuesta de error (500):

```json
{ "error": "No se pudieron obtener las propuestas" }
```

---

##### `PATCH /api/propuestas/:id` · Aprobar o rechazar una propuesta

El docente decide qué pasa con una propuesta pendiente.

- **Acceso:** docente.
- **Recibe:** el id de la propuesta en la ruta y la decisión en el cuerpo: `{ "estado": "aprobada" }` o `{ "estado": "rechazada" }`.
- **Responde 200:** el id y el nuevo estado. Una propuesta aprobada pasa a salir en los cuestionarios de su temática; una rechazada se conserva, pero no se usa.

Ejemplo de respuesta:

```json
{ "id": "preg-3f2b8c1e-6a4d-4e0b-9c5a-2d7f1e8b0a91", "estado": "aprobada" }
```

Errores:

| Código | Cuándo                                                                                  | Mensaje                                     |
| :----- | :-------------------------------------------------------------------------------------- | :------------------------------------------ |
| 400    | El estado no es aprobada ni rechazada                                                   | El estado debe ser 'aprobada' o 'rechazada' |
| 404    | La propuesta no existe o ya se revisó, por ejemplo porque otro docente se ha adelantado | La propuesta no existe o ya fue revisada    |
| 500    | Falla la base de datos al guardar la revisión                                           | No se pudo revisar la propuesta             |

Ejemplo de respuesta de error (404):

```json
{ "error": "La propuesta no existe o ya fue revisada" }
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

Errores:

| Código | Cuándo                                                                      | Mensaje                                                        |
| :----- | :-------------------------------------------------------------------------- | :------------------------------------------------------------- |
| 400    | Falta la temática o la lista de respuestas, o no tienen el formato esperado | El cuerpo de la peticion es invalido                           |
| 400    | Faltan o sobran respuestas (tiene que haber una por pregunta)               | Se esperaban 5 respuestas y se han recibido 3                  |
| 400    | Hay una pregunta repetida                                                   | Las respuestas contienen preguntas duplicadas                  |
| 400    | Alguna opción elegida no es un entero de 0 a 3                              | Los indices de respuesta deben ser numeros enteros entre 0 y 3 |
| 404    | La temática no existe                                                       | La tematica solicitada no existe                               |
| 404    | Alguna pregunta no existe                                                   | La pregunta solicitada no existe                               |
| 500    | Falla la base de datos al guardar la partida                                | No se pudo guardar la correccion                               |

Ejemplo de respuesta de error (400):

```json
{ "error": "Se esperaban 5 respuestas y se han recibido 3" }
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

Errores:

| Código | Cuándo                                     | Mensaje                        |
| :----- | :----------------------------------------- | :----------------------------- |
| 500    | Falla la base de datos al leer el progreso | No se pudo obtener el progreso |

Ejemplo de respuesta de error (500):

```json
{ "error": "No se pudo obtener el progreso" }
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

La gamificación está en `backend/logica/` como funciones puras, que la corrección de un cuestionario usa para actualizar el progreso del alumno:

| Fichero       | Qué contiene                                                                         |
| :------------ | :----------------------------------------------------------------------------------- |
| `fechas.js`   | El día de una fecha en hora de Madrid y los días que hay entre dos fechas.           |
| `racha.js`    | La nueva racha tras una partida y la racha vigente en un día dado.                   |
| `puntos.js`   | Los puntos por acierto (10), el multiplicador por racha y los puntos de una partida. |
| `progreso.js` | La combinación de racha y puntos que se guarda tras cada partida.                    |
| `logros.js`   | El catálogo de los seis logros y qué logros cumple el alumno.                        |

- **Racha:** cuenta días naturales en hora de Madrid. La primera partida la deja en 1; jugar al día siguiente suma 1, jugar el mismo día no la cambia y saltarse un día la reinicia a 1. La racha vigente es 0 si la última partida no fue hoy ni ayer.
- **Puntos:** 10 por acierto, multiplicados según la racha y redondeados al entero. El multiplicador empieza en ×1 y sube 0,1 por cada día de racha, hasta ×2 a los 11 días. Por ejemplo, 3 aciertos con racha de 4 días dan 30 × 1,3 = 39 puntos.
- **Logros:**
  - Primeros pasos: completar un cuestionario.
  - Matrícula de honor: sacar un 10.
  - Constancia e Imparable: llegar a una racha de 3 y de 7 días.
  - Explorador: haber jugado todas las temáticas.
  - Coleccionista: conseguir 500 puntos.
- **Logros calculados, no guardados:** se obtienen del historial y del progreso, así que no hay tabla de logros ni fecha de desbloqueo. Si se añade una temática, quien tenía Explorador lo pierde hasta jugarla, y entonces vuelve a aparecer como logro nuevo.
- **Lo que devuelve la corrección:** la racha tras la partida, los puntos ganados con su multiplicador, los puntos acumulados y solo los logros que se consiguen por primera vez en esa partida.

### Frontend

#### Rutas

`frontend/src/App.jsx` define las rutas con react-router-dom. Así se pasa de una pantalla a otra:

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

| Ruta                        | Acceso     | Componente              | Qué muestra                                                  | Hijos                                      |
| :-------------------------- | :--------- | :---------------------- | :----------------------------------------------------------- | :----------------------------------------- |
| `/`                         | Alumno     | SeleccionTematica       | Temáticas, acceso al historial y enlace para proponer        | TarjetaTematica, AccesoHistorial           |
| `/cuestionario/:tematicaId` | Alumno     | PaginaCuestionario      | El cuestionario, o un aviso si la temática no existe         | PantallaPregunta                           |
| —                           | Alumno     | ResumenCuestionario     | Nota, aciertos, recompensas y detalle de cada pregunta       | BloqueGamificacion, DetallePregunta        |
| `/historial`                | Alumno     | PanelHistorial          | Resumen, dos gráficos y últimas partidas                     | EvolucionHistorial, EstadisticasCategorias |
| `/logros`                   | Alumno     | PaginaLogros            | Los 6 logros con su estado y cuántos lleva conseguidos       | TarjetaLogro                               |
| `/proponer`                 | Alumno     | PaginaNuevaPregunta     | El formulario de pregunta; queda pendiente de revisión       | FormularioPregunta                         |
| `/docente`                  | Docente    | PanelDocente            | Accesos a añadir preguntas y a revisar propuestas            | —                                          |
| `/docente/preguntas/nueva`  | Docente    | PaginaNuevaPregunta     | Temática, enunciado, cuatro opciones y respuesta correcta    | FormularioPregunta                         |
| `/docente/propuestas`       | Docente    | PaginaRevisarPropuestas | Las propuestas pendientes con los botones Aprobar y Rechazar | TarjetaPropuesta                           |
| `/login`                    | Cualquiera | PaginaInicioSesion      | Formulario de correo y contraseña                            | TarjetaAutenticacion                       |
| `/registro`                 | Cualquiera | PaginaRegistro          | Nombre, correo, contraseña y rol                             | TarjetaAutenticacion                       |

- **Cabecera:** todas las pantallas muestran el componente Encabezado; en el login y el registro lo incluye TarjetaAutenticacion.
- **Historial:** EvolucionHistorial es un gráfico de líneas con la evolución de las notas, y EstadisticasCategorias uno de barras por temática.
- **Pantalla del cuestionario:** PantallaPregunta muestra el progreso, la pregunta, los controles para avanzar y, al terminar, el resumen. El resumen no tiene ruta propia: es un estado dentro del cuestionario.
- **Rutas desconocidas:** cualquier otra ruta lleva a la de inicio, y desde ahí se redirige al login si no hay sesión o al panel docente si el usuario es docente.
- **Navegación:** cada pantalla tiene una URL propia, que se puede recargar o compartir.

#### Sesión e inicio de sesión

- **Peticiones a la API (`frontend/src/api.js`):** todas las llamadas al backend pasan por el hook useApi, que envía los datos como JSON y añade el token de la sesión. No hay peticiones directas fuera de este fichero.
  - Si el backend responde con un error, lanza un error con su mensaje y su código HTTP.
  - Si no hay conexión, el mensaje es "No se pudo conectar con el servidor"; si el error no trae JSON (fallo no controlado o backend caído), "El servidor no pudo completar la petición".
  - Si el backend responde 401 teniendo sesión, la cierra, porque el token ya no es válido.
  - Las peticiones se pueden cancelar, para no actualizar un componente que ya se ha desmontado.
  - La función no cambia al iniciar o cerrar sesión, así las pantallas no vuelven a pedir sus datos por eso.
- **Sesión (hook useSesion):** da el token, el usuario y las funciones para iniciar y cerrar sesión. La sesión se guarda en el localStorage del navegador para conservarla al recargar.
- **Sesión inválida:** si lo guardado está corrupto, tiene un rol desconocido o el token ha caducado, la aplicación arranca sin sesión y lo borra. La caducidad se lee del propio token sin verificar su firma, que verifica el backend.
- **Cabecera:** con sesión muestra el nombre del usuario y el botón "Cerrar sesión", que lleva al login. Al alumno le muestra también su marcador de racha y puntos; en móvil se ocultan el texto de la marca y el nombre del usuario para que quepa.
- **Login y registro:** comparten el envío del formulario (hook useEnvioAutenticacion).
  - Si el backend devuelve un token y un rol válido, inician la sesión y llevan a la pantalla de inicio del rol: las temáticas para el alumno y el panel para el docente.
  - Si falla, muestran el mensaje del backend, por ejemplo "Ya existe una cuenta con ese correo".
  - Con la sesión ya iniciada, las dos pantallas redirigen a la de inicio del rol.
- **Rutas protegidas (RutaProtegida):** cada ruta exige sesión y el rol que indica la tabla de [rutas](#rutas). Sin sesión lleva al login, y con otro rol a la pantalla de inicio del suyo.

#### Preguntas y propuestas

La misma pantalla, PaginaNuevaPregunta, sirve al docente para añadir preguntas (`/docente/preguntas/nueva`) y al alumno para proponerlas (`/proponer`). Lo que cambia entre las dos (los textos, el endpoint al que envía y el enlace de vuelta) llega por props, con los valores del docente por defecto.

- **Formulario (FormularioPregunta):** se elige la temática, se escriben el enunciado y las cuatro opciones y se marca la correcta.
- **Durante el envío:** los campos y el enlace de vuelta se bloquean, para que no se salga sin ver la confirmación y se repita la pregunta.
- **Tras guardar:** se vacían todos los campos salvo la temática, se muestra la confirmación junto al botón y el foco vuelve al enunciado sin mover la vista, para que en móvil se siga viendo la confirmación. Al alumno le dice "Gracias. Tu pregunta queda pendiente de revisión por un profesor."
- **Si falla:** se muestra el error del backend sin perder lo escrito, y el foco vuelve al botón.
- **Validación en el navegador:** los campos son obligatorios y tienen los mismos límites de longitud que el backend. El navegador no recorta espacios, así que un texto formado solo por espacios lo rechaza el backend.
- **Limitaciones conocidas:**
  - Si el token caduca mientras se escribe, se cierra la sesión y se pierde lo escrito. Es poco probable, porque el token dura 7 días.
  - "Cerrar sesión" y el botón atrás del navegador no se bloquean al guardar: la pregunta se crea, pero no se ve la confirmación. Bloquearlos exigiría cambiar el tipo de router de toda la aplicación.

La pantalla de revisión del docente (PaginaRevisarPropuestas, en `/docente/propuestas`) muestra cada propuesta pendiente en una tarjeta (TarjetaPropuesta):

- **Tarjeta:** temática, autor ("un alumno que ya no existe" si se borró su cuenta), enunciado y las cuatro opciones. La correcta se marca en verde y con el texto "Correcta", para no depender solo del color.
- **Aprobar o rechazar:** si va bien, la tarjeta desaparece y se anuncia el resultado; si falla (por ejemplo, porque otro docente ya la revisó), se muestra el mensaje del backend y se vuelve a cargar la lista.
- **Foco y botones:** mientras se revisa una propuesta se desactivan los botones de todas, y al terminar el foco pasa al título, porque el botón pulsado puede haber desaparecido.
- **Sin propuestas:** muestra "No hay propuestas pendientes.".

#### Marcador de progreso y logros

- **Progreso compartido (hook useProgreso):** carga los puntos, la racha y los logros del alumno una sola vez para toda la aplicación. Solo los pide si la sesión es de un alumno, y al cambiar de sesión descarta los del usuario anterior.
- **Al terminar un cuestionario:** el progreso se vuelve a cargar, así la cabecera se actualiza sin recargar la página.
- **Marcador:** en la cabecera, la racha vigente y los puntos totales, con un enlace a la pantalla de logros. Los lectores de pantalla lo anuncian como "Racha de N días".
- **Recompensas del resumen (BloqueGamificacion):** los puntos ganados, el multiplicador si supera ×1 y cada logro nuevo.
- **Pantalla de logros:** una tarjeta por logro con su nombre, su descripción y "Conseguido" o "Bloqueado", para no depender solo del color. Las bloqueadas usan colores más apagados en lugar de transparencia, para mantener el contraste del texto. Una columna en móvil, dos desde 640 px y tres desde 900 px.

#### Utilidades compartidas

`frontend/src/utils.js` reúne lo que usan varias pantallas, para que los criterios sean los mismos en toda la aplicación:

- El formato de las notas y de las fechas.
- El aprobado (desde un 5) y la nota alta (desde un 8), que deciden el color de cada nota.
- La ruta del cuestionario de una temática y la pantalla de inicio de cada rol.

### Dependencias

| Aplicación | Dependencia                                           | Uso                                         |
| :--------- | :---------------------------------------------------- | :------------------------------------------ |
| Backend    | express                                               | Servidor HTTP y API.                        |
| Backend    | cors                                                  | Permite peticiones desde otro origen.       |
| Backend    | better-sqlite3                                        | Base de datos SQLite local.                 |
| Backend    | bcryptjs                                              | Cifrado de contraseñas antes de guardarlas. |
| Backend    | jsonwebtoken                                          | Firma y verificación de los tokens JWT.     |
| Backend    | nodemon (desarrollo)                                  | Reinicio automático con `npm run dev`.      |
| Backend    | supertest (desarrollo)                                | Peticiones HTTP a la API en los tests.      |
| Frontend   | react, react-dom                                      | Interfaz de usuario.                        |
| Frontend   | react-router-dom                                      | Rutas y navegación en el cliente.           |
| Frontend   | recharts                                              | Gráficos del historial.                     |
| Frontend   | @fontsource/hanken-grotesk, @fontsource/space-grotesk | Fuentes servidas desde el propio proyecto.  |
| Frontend   | vite (desarrollo)                                     | Servidor de desarrollo, proxy y build.      |
| Ambas      | eslint, prettier, eslint-config-prettier (desarrollo) | Calidad y formato del código.               |
| Raíz       | husky (desarrollo)                                    | Hooks de Git.                               |

### Decisiones técnicas

#### Backend

- **SQLite con migraciones versionadas:** better-sqlite3 guarda todos los datos en un fichero local, sin servicios externos. El esquema se crea con una lista ordenada de migraciones, y SQLite recuerda cuál fue la última aplicada. Si la base está vacía al arrancar, se carga con las preguntas de `backend/datos/preguntas.json`.
- **Aplicación separada del arranque:** app.js monta las rutas sin abrir un puerto e index.js arranca el servidor, así los tests usan la aplicación sin ocupar ninguno. Cada instancia abre su propia base de datos (en memoria en los tests), de modo que cada prueba parte de cero.
- **Fecha inyectable:** los tests pueden fijar la hora de la aplicación; por defecto se usa la real. La misma hora sirve para la racha y para el historial de la partida.
- **Corrección en una transacción:** el progreso y el historial se guardan juntos, para que un fallo no deje puntos o racha guardados sin su partida.
- **5 preguntas aleatorias por cuestionario:** una constante fija cuántas preguntas se sirven y cuántas respuestas se exigen al corregir. Cada partida es distinta aunque se repita la temática, y el backend solo envía la respuesta correcta al corregir.
- **Validación de preguntas en una función común:** las preguntas de los docentes y las propuestas de los alumnos siguen las mismas reglas (`backend/logica/validarPregunta.js`). El frontend no las repite: muestra el error del backend.
- **Días de racha en hora de Madrid, restados en UTC:** la racha cuenta días naturales de España, no del servidor. Para restar días, cada fecha se pasa a medianoche UTC, donde todos los días duran 24 h, así el cambio de hora no altera la cuenta.
- **Autenticación sin estado con JWT:** los tokens se firman con la clave del servidor y caducan a los 7 días, sin guardar sesiones en el servidor; las contraseñas se cifran con bcryptjs. Como limitación conocida, cualquiera puede registrarse como docente, sin invitación ni aprobación.

#### Frontend

- **Proxy de Vite en lugar de URLs absolutas:** el frontend llama a /api y Vite lo reenvía al backend, así no hay que configurar la dirección del backend en el cliente.
- **Una URL por pantalla:** con react-router-dom se puede recargar cualquier pantalla y usar "atrás" y "adelante" del navegador (ver la tabla de [rutas](#rutas)).
- **Todas las peticiones pasan por useApi:** centraliza el token y el cierre de sesión ante un 401, así proteger una ruta del backend no obliga a tocar cada componente. Al arrancar se descartan los tokens caducados, para no mostrar como iniciada una sesión que el backend va a rechazar.
- **Progreso compartido:** el resumen del cuestionario no cambia de ruta, así que tener el progreso en un contexto común permite actualizar el marcador al terminar la partida. La pantalla de logros usa los datos ya cargados, sin otra petición.
- **Repetir suspendidos desde el historial:** cada partida suspendida tiene un botón "Repetir" que lleva al cuestionario de su temática sin pasar por el selector, con un texto descriptivo para los lectores de pantalla.
- **Máximo de 10 partidas recientes:** el historial no está paginado y crece con cada cuestionario, así que el panel limita la lista.
- **Un CSS por componente:** cada componente lleva sus estilos y media queries, y los colores repetidos se centralizan en variables globales.
- **Diseño "Cognitive Clarity" con ámbito propio:** sus variables (`frontend/src/vistaDiseno.css`) solo se aplican dentro de las pantallas que lo usan, que son todas salvo el cuestionario.
- **Fuentes locales con @fontsource:** evitan peticiones a servicios externos.
- **Etiquetas de los gráficos en varias líneas:** el texto SVG no hace saltos de línea, así que los nombres largos de las temáticas se dividen para que no se solapen en móvil.
- **Mobile first con puntos de ruptura de 640 y 900 px:** los estilos base son los de móvil, y las pantallas más anchas se adaptan a partir de esos dos anchos. No hay desplazamiento horizontal desde 320 px y los botones miden al menos 44 px de alto en móvil.

#### Calidad y repositorio

- **Arranque único sin dependencias (`scripts/iniciar.js`):** funciona en un clon recién hecho antes de instalar nada. Al terminar detiene los dos servidores y sus procesos hijos, en Windows, macOS y Linux, para no dejar puertos ocupados.
- **Formato y lint comprobados en cada commit y en el CI:** los hooks de Husky y GitHub Actions ejecutan las mismas comprobaciones, así un error se detecta antes de subirlo y no puede llegar a main.
- **Migración de GitLab a GitHub:** el repositorio, las issues, las etiquetas y los milestones se trasladaron conservando la numeración de las issues, para que las referencias de los commits sigan siendo válidas. GitLab CI se sustituyó por GitHub Actions con los mismos pasos, y main exige pull request con una aprobación y el CI en verde.

## Flujo de contribución

El repositorio está alojado en GitHub: https://github.com/irigoyen161817/g1.1. Las ramas, los commits y las pull requests siguen las reglas de `CONTRIBUTING.md`, y todo cambio se revisa mediante una pull request antes de incorporarse a main.
