# BancoXYZ Backend

API REST en Node.js, TypeScript y Express con base de datos MySQL.

## Estado actual

| Funcionalidad | Estado |
| --- | --- |
| Login con JWT | Listo |
| Consulta de saldo | Listo |
| Transferencias inmediatas, con protección contra cobros dobles | Listo |
| Transferencias agendadas, con cobro automático | Listo |
| Listado de transferencias | Listo |
| Pruebas unitarias y colección de Postman | Listo |
| Registro de usuarios | No incluido; se usa un usuario de prueba |

## Tecnologías

- Node.js 22 (versión de la imagen Docker) y TypeScript
- Express 5, Helmet y CORS
- MySQL 8.4 con `mysql2`
- Zod y dotenv para la configuración
- `bcryptjs` y `jsonwebtoken` para la autenticación
- `tsx` para desarrollo
- Ejecutor de pruebas de Node (`node:test`)
- Docker Compose

## Requisitos

- Git
- Node.js 22 o superior y npm
- Docker Desktop encendido
- Puertos `3000` (API) y `3306` (MySQL) libres

## Descargar y configurar

```bash
git clone https://github.com/Mendoza727/backend-bank.git
cd backend-bank
npm ci
```

Crea un archivo `.env` en la raíz con este contenido y cambia los secretos:

```env
NODE_ENV=development
PORT=3000
APP_NAME=BancoXYZ

DB_HOST=localhost
DB_PORT=3306
DB_NAME=bank_database
DB_USER=supervisor
DB_PASSWORD=cambia_esta_clave

JWT_SECRET=cambia_este_secreto_de_minimo_32_caracteres
JWT_EXPIRES_IN=3600

CORS_ORIGIN=http://localhost:8081
```

También puedes copiar `.env.example`, que trae estos mismos valores. Ten en cuenta:

- `NODE_ENV` acepta `development`, `production` o `test`.
- `JWT_SECRET` necesita mínimo 32 caracteres.
- `DB_USER` no puede ser `root`: la imagen de MySQL no lo permite en `MYSQL_USER`.
- `CORS_ORIGIN` es la URL del frontend.
- `.env` está en `.gitignore`; no lo subas al repositorio.

## Correr en local

### Opción A: desarrollo (recomendada)

MySQL corre en Docker y la API en tu máquina, con recarga automática.

```bash
docker compose up -d --wait db
npm run db:migrate
npm run db:seed
npm run dev
```

### Opción B: todo en Docker

```bash
docker compose up -d --build --wait db api
npm run db:seed
```

El contenedor de la API aplica las migraciones pendientes antes de arrancar. Si una falla, la API no enciende y Docker lo reinicia; revisa `docker compose logs api`. Si `db:seed` dice que falta una tabla, espera unos segundos y repítelo. En esta opción la API corre con `NODE_ENV=production` y, si cambias código, debes repetir el comando con `--build`.

No uses las dos opciones a la vez, porque ambas ocupan el puerto 3000. Para pasar de B a A:

```bash
docker compose stop api
```

### Datos de prueba

`npm run db:seed` crea este usuario. Si ya existe, no lo modifica:

| Dato | Valor |
| --- | --- |
| Correo | `prueba@bancoxyz.com` |
| Contraseña | `Prueba123!` |
| Saldo inicial | 1.000.000 COP |

La contraseña es pública, por eso el comando no se ejecuta con `NODE_ENV=production`. El usuario de prueba queda con estos destinatarios:

| Documento | Nombre |
| --- | --- |
| `900000001` | Carlos Andrés Rodríguez |
| `900000002` | María Fernanda Torres |
| `1000000001` | Juan Sebastián Martínez |

## API

| Método y ruta | Token | Qué hace |
| --- | --- | --- |
| `GET /health` | No | Indica si la API está encendida |
| `POST /login` | No | Inicia sesión y devuelve el token |
| `GET /balance` | Sí | Devuelve la moneda y el saldo |
| `POST /transfer` | Sí | Transfiere hoy o agenda para una fecha futura |
| `GET /payees/:document` | Sí | Devuelve un destinatario del usuario |
| `GET /transferlist` | Sí | Lista las transferencias, de la más reciente a la más antigua |

Las rutas con token necesitan el header `Authorization: Bearer <token>`. El token dura lo que indique `JWT_EXPIRES_IN`, en segundos.

### `POST /login`

```json
{ "email": "prueba@bancoxyz.com", "password": "Prueba123!" }
```

```json
{
  "token": "eyJ...",
  "user": { "id": 1, "name": "Usuario de Prueba", "email": "prueba@bancoxyz.com" }
}
```

### `GET /balance`

```json
{ "currency": "COP", "accountBalance": 1000000 }
```

### `POST /transfer`

```json
{
  "value": 1500.5,
  "currency": "COP",
  "payeerDocument": "900000001",
  "transferDate": "2026-12-30"
}
```

```json
{ "status": "success" }
```

- `value` es un número mayor que 0, con máximo 2 decimales.
- `currency` debe ser la moneda de la cuenta.
- `payeerDocument` debe pertenecer a un destinatario del usuario.
- `transferDate` usa la fecha de Bogotá. Si es hoy, descuenta el saldo; si es futura, la agenda.

**Transferencias agendadas:** al encender y luego cada minuto, el servidor cobra solo las que ya llegaron a su fecha. Si estuvo apagado ese día, las cobra al volver a encender. Si el saldo no alcanza en ese momento, quedan como `failed` y no se reintentan.

**Reintentos sin cobro doble:** envía el header opcional `Idempotency-Key` con un código único por transferencia, de máximo 64 caracteres. Si repites la petición con el mismo código y los mismos datos, responde `success` sin volver a cobrar. Con otros datos, responde `400`.

### `GET /payees/:document`

`GET /payees/900000001` responde:

```json
{ "document": "900000001", "name": "Carlos Andrés Rodríguez" }
```

Cada usuario solo ve y usa sus propios destinatarios. Si el documento no está entre los suyos, responde `404`, aunque otro usuario lo tenga. Todavía no hay un endpoint para agregarlos: un usuario nuevo empieza sin ninguno.

### `GET /transferlist`

```json
[
  {
    "value": 1500.5,
    "date": "2026-12-30",
    "currency": "COP",
    "payeer": { "document": "900000001", "name": "Carlos Andrés Rodríguez" }
  }
]
```

Incluye las agendadas, que se reconocen por su fecha futura. No incluye las fallidas (`failed`).

### Errores

Todos los errores de estas rutas tienen la misma forma:

```json
{ "status": "error", "message": "Saldo insuficiente" }
```

| Código | Cuándo |
| --- | --- |
| `400` | Datos inválidos, saldo insuficiente, fecha pasada, otra moneda o destinatario inexistente |
| `401` | Credenciales incorrectas, o token ausente, inválido o vencido |
| `404` | El usuario no tiene cuenta, o el destinatario consultado no está entre los suyos |
| `500` | Error interno; el detalle solo aparece en la consola del servidor |

## Pruebas

### Pruebas unitarias

```bash
npm test
```

No necesitan Docker, `.env` ni base de datos: las consultas están simuladas. Cubren el login, la protección de rutas, el saldo, las validaciones, las transacciones, la idempotencia, el cobro de las agendadas y los errores. Al estar simuladas, no comprueban el SQL ni los bloqueos de MySQL.

### Postman

1. Inicia la API con los datos de prueba.
2. En Postman, usa **Import** y elige `postman/bancoxyz.postman_collection.json`.
3. Ejecuta **Autenticación > Login**; guarda el token automáticamente.
4. Usa las demás peticiones, o ejecuta la colección completa en orden con **Run collection**.

Cada ejecución completa descuenta 1.000 COP de la cuenta de prueba y agenda una transferencia. Si la API no está en `http://localhost:3000`, cambia la variable `baseUrl` de la colección.

## Probar que funciona

1. API: abre <http://localhost:3000/health> o ejecuta `curl http://localhost:3000/health` (en PowerShell, `curl.exe`).

   ```json
   {"status":"OK","env":"development","app":"BancoXYZ"}
   ```

   `/health` no consulta la base de datos: un `OK` solo confirma que la API está encendida.

2. Base de datos: `npm run db:status` debe mostrar las migraciones `001` a `008`.

3. Tipos: `npm run typecheck` debe terminar sin errores.

Para consultar las tablas a mano (pide la clave de `DB_PASSWORD`):

```bash
docker compose exec db mysql -u supervisor -p bank_database
```

```sql
SHOW TABLES;
SELECT * FROM currencies;
```

## Detener el proyecto

Con `npm run dev`, presiona `Ctrl + C`. Para los contenedores:

| Comando | Efecto |
| --- | --- |
| `docker compose stop` | Los detiene |
| `docker compose down` | Los elimina y conserva los datos |
| `docker compose down -v` | Los elimina y **borra toda la base de datos** |

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | API en desarrollo con recarga automática |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Ejecuta la versión compilada (requiere `build`) |
| `npm run typecheck` | Revisa los tipos del código y de las pruebas |
| `npm test` | Ejecuta las pruebas unitarias |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:status` | Muestra las migraciones aplicadas |
| `npm run db:seed` | Crea el usuario de prueba |
| `npm run db:migrate:build` | Aplica migraciones con el código compilado; necesita la carpeta `src/db/migrations` |

## Base de datos

| Tabla | Contenido |
| --- | --- |
| `users` | Nombre, email único y hash de contraseña |
| `currencies` | Monedas; incluye `COP`, `USD` y `BRL` |
| `accounts` | Una cuenta por usuario, con moneda y saldo no negativo |
| `payees` | Destinatarios de cada usuario: documento y nombre |
| `transfers` | Transferencias con destinatario, valor, fecha, estado (`scheduled`, `completed`, `failed`) y clave de idempotencia |
| `schema_migrations` | Control de migraciones aplicadas |

Para cambiar el esquema, crea un archivo nuevo en `src/db/migrations` con el siguiente número, por ejemplo `008_nombre.sql`. No edites una migración ya aplicada: el checksum cambia y `db:migrate` falla.

## Estructura

```text
src/
├── server.ts               # Arranque del servidor y cobro automático de agendadas
├── app.ts                  # Express, middlewares y rutas
├── config/environment.ts   # Lectura y validación del .env
├── modules/
│   ├── auth/               # POST /login
│   ├── accounts/           # GET /balance
│   └── transfers/          # POST /transfer y GET /transferlist
├── shared/
│   ├── errors/             # AppError
│   └── middlewares/        # Autenticación y manejo de errores
└── db/                     # Conexión, migraciones y seed
tests/                      # Pruebas unitarias
postman/                    # Colección de Postman
```

Cada módulo separa sus responsabilidades:

```text
routes → controller → service → repository → MySQL
```

| Archivo | Responsabilidad |
| --- | --- |
| `*.routes.ts` | Une la URL, los middlewares y el controller |
| `*.schema.ts` | Valida los datos de entrada |
| `*.controller.ts` | Lee la petición y responde |
| `*.service.ts` | Aplica las reglas de negocio y las transacciones |
| `*.repository.ts` | Ejecuta el SQL |

## Problemas comunes

| Problema | Solución |
| --- | --- |
| `ZodError` al arrancar | Falta una variable en `.env` o es inválida; el campo `path` del error dice cuál |
| `EADDRINUSE` en el puerto 3000 | Otra API lo está usando; prueba `docker compose stop api` |
| `ECONNREFUSED` en el puerto 3306 | MySQL no está listo; revisa `docker compose ps` y `docker compose logs db` |
| `Access denied for user` | MySQL solo toma usuario y clave al crear el volumen. Restaura los valores anteriores o, si puedes perder los datos, usa `docker compose down -v` y vuelve a empezar |
| `Migration modified after execution` | Se editó una migración aplicada, o cambiaron sus saltos de línea (LF/CRLF). Restaura el archivo original |
