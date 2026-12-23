# BancoXYZ Backend

API REST en Node.js, TypeScript y Express con base de datos MySQL.

## Estado actual

El proyecto tiene lista la base (servidor, configuración, base de datos y Docker), pero todavía no la lógica de negocio.

| Parte | Estado |
| --- | --- |
| Servidor Express con `helmet`, `cors` y JSON | Listo |
| Validación de variables de entorno con Zod | Listo |
| Pool de MySQL y adaptador de base de datos | Listo; solo lo usa `db:status`, ningún endpoint todavía |
| Migraciones SQL con control de versión y checksum | Listo |
| Docker (API + MySQL) | Listo |
| Endpoint `GET /health` | Listo |
| Registro, login y JWT | Pendiente (`bcryptjs` y `jsonwebtoken` instalados, sin usar) |
| Endpoints de usuarios, cuentas y transferencias | Pendiente (solo existen las tablas) |
| Pruebas automatizadas | Pendiente (no hay script `test`) |

## Tecnologías

- Node.js 22 (versión de la imagen Docker) y TypeScript
- Express 5, Helmet y CORS
- MySQL 8.4 con `mysql2`
- Zod y dotenv para la configuración
- `tsx` para desarrollo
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
JWT_EXPIRES_IN=900

CORS_ORIGIN=http://localhost:5173
```

`.env.example` lista las variables, pero copiado sin rellenar no arranca. Ten en cuenta:

- `NODE_ENV` acepta `development`, `production` o `test` (no `testing`, como dice el ejemplo).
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
npm run dev
```

### Opción B: todo en Docker

```bash
docker compose up -d --build --wait db api
npm run db:migrate
```

Las migraciones se ejecutan desde tu máquina, no desde el contenedor: la imagen no incluye los archivos `.sql`. En esta opción la API corre con `NODE_ENV=production` y, si cambias código, debes repetir el comando con `--build`.

No uses las dos opciones a la vez, porque ambas ocupan el puerto 3000. Para pasar de B a A:

```bash
docker compose stop api
```

## Probar que funciona

1. API: abre <http://localhost:3000/health> o ejecuta `curl http://localhost:3000/health` (en PowerShell, `curl.exe`).

   ```json
   {"status":"OK","env":"development","app":"BancoXYZ"}
   ```

   `/health` no consulta la base de datos: un `OK` solo confirma que la API está encendida.

2. Base de datos: `npm run db:status` debe mostrar las migraciones `001` a `005`.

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
| `npm run typecheck` | Revisa tipos sin compilar |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:status` | Muestra las migraciones aplicadas |
| `npm run db:migrate:build` | Aplica migraciones con el código compilado; necesita la carpeta `src/db/migrations` |

## Base de datos

| Tabla | Contenido |
| --- | --- |
| `users` | Nombre, email único y hash de contraseña |
| `currencies` | Monedas; incluye `COP`, `USD` y `BRL` |
| `accounts` | Una cuenta por usuario, con moneda y saldo no negativo |
| `transfers` | Transferencias con beneficiario, valor, fecha y estado (`scheduled`, `completed`, `failed`) |
| `schema_migrations` | Control de migraciones aplicadas |

Para cambiar el esquema, crea un archivo nuevo en `src/db/migrations` con el siguiente número, por ejemplo `006_nombre.sql`. No edites una migración ya aplicada: el checksum cambia y `db:migrate` falla.

## Estructura

```text
src/
├── server.ts               # Arranque del servidor
├── app.ts                  # Express, middlewares y /health
├── config/environment.ts   # Lectura y validación del .env
└── db/
    ├── pool.ts             # Instancia de la base de datos
    ├── adapters/           # Implementación para MySQL
    ├── interfaces/         # Contratos de la base de datos
    ├── migrations/         # Archivos .sql
    ├── migration-runner.ts # Lógica de migraciones
    ├── migrate.ts          # Comando db:migrate
    └── migration-status.ts # Comando db:status
```

## Problemas comunes

| Problema | Solución |
| --- | --- |
| `ZodError` al arrancar | Falta una variable en `.env` o es inválida; el campo `path` del error dice cuál |
| `EADDRINUSE` en el puerto 3000 | Otra API lo está usando; prueba `docker compose stop api` |
| `ECONNREFUSED` en el puerto 3306 | MySQL no está listo; revisa `docker compose ps` y `docker compose logs db` |
| `Access denied for user` | MySQL solo toma usuario y clave al crear el volumen. Restaura los valores anteriores o, si puedes perder los datos, usa `docker compose down -v` y vuelve a empezar |
| `Migration modified after execution` | Se editó una migración aplicada, o cambiaron sus saltos de línea (LF/CRLF). Restaura el archivo original |
