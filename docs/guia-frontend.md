# BancoXYZ: guía del frontend

Estado al 24 de diciembre de 2026. Resume las decisiones, lo que ya está hecho y lo que falta.

## 1. Cómo viaja un dato

```
pantalla → hook (TanStack Query) → action → adaptador HTTP → axios → backend
```

| Pieza | Carpeta | Su único trabajo |
|---|---|---|
| Ruta | `src/app` | Decir qué pantalla se muestra (Expo Router) |
| Pantalla | `src/screens` | Mostrar datos y recibir toques |
| Hook | `src/hooks` | Manejar carga, error y caché |
| Action | `src/actions` | Hacer una sola petición |
| Entidad | `src/domain/entities` | Definir qué es un dato para la app |
| Mapper | `src/infrastructure/mappers` | Traducir la respuesta de la API a una entidad |
| Adaptador | `src/config/adapters` | Aislar una librería externa |
| Componente | `src/components` | Piezas visuales reutilizables |

## 2. Reglas del proyecto

- Solo `axios.adapter.ts` importa axios. Para cambiar a `fetch` se crea otro adaptador y se cambia `src/config/api/http.ts`.
- Lo mismo con SecureStore: solo lo importa su adaptador.
- Las actions no llevan `try/catch` ni guardan datos. El adaptador traduce los errores y la pantalla decide qué mostrar.
- Los archivos de `src/app` son cortos: solo muestran una pantalla de `src/screens`.
- Los comentarios explican el **porqué**, no repiten lo que dice el código.
- Las librerías se instalan con `npx expo install`, para obtener versiones compatibles.
- No usar `npm audit fix --force`: bajaría Expo a una versión vieja.

## 3. Lo que ya está hecho

- [x] Expo Router, Paper, TanStack Query, axios, SecureStore e iconos instalados
- [x] Alias `@/` que apunta a `src/`
- [x] `http.adapter.ts`: el contrato (`get` y `post`)
- [x] `axios.adapter.ts`: la implementación con axios
- [x] `http-error.ts`: el error propio de la app
- [x] `config/api/http.ts`: la única instancia HTTP
- [x] `domain/entities/user.ts` y `actions/auth/login.ts`

### Cómo se comportan los errores

Un interceptor de axios convierte cada fallo en un `HttpError`. Se probó contra un servidor de prueba:

| Caso | Mensaje | `status` |
|---|---|---|
| Login incorrecto | El del backend: "Credenciales inválidas" | 401 |
| Sin saldo | El del backend: "Saldo insuficiente" | 400 |
| Servidor con fallas | Mensaje de respaldo | 500 o 502 |
| Sin conexión o timeout | Mensaje de conexión | no tiene |

Si `status` no existe, el servidor nunca respondió.

## 4. Correr en local

**Backend**, en `bancoxyz-backend`:

```bash
docker compose up -d --build api
```

Repite el comando cada vez que cambies su código: sin `--build`, Docker sigue usando la imagen anterior.

**Frontend**, en `bancoXYZ`:

1. Ejecuta `npm install`.
2. Copia `.env.example` como `.env.local` y pon la URL del backend:

   | Dónde corre la app | URL |
   |---|---|
   | Celular físico, en el mismo Wi-Fi | `http://IP_DE_TU_PC:3000` (la IP sale con `ipconfig`) |
   | Emulador de Android | `http://10.0.2.2:3000` |

3. Ejecuta `npx expo start --clear`.

Las variables `EXPO_PUBLIC_` quedan visibles dentro de la app: nunca pongas secretos ahí.

Usuario de prueba: `prueba@bancoxyz.com` / `Prueba123!`

### Problemas comunes

| Problema | Solución |
|---|---|
| `Cannot find name 'process'` | Inicia la app una vez: Expo genera `expo-env.d.ts`. Luego reinicia el servidor de TypeScript del editor. |
| Un endpoint da 404 pero `/health` responde | Reconstruye el backend con `--build`. |
| El celular no conecta | Abre `http://IP_DE_TU_PC:3000/health` en su navegador. Si no carga, revisa el Wi-Fi y el firewall de Windows. |
| Cambiaste `.env.local` y no se nota | Reinicia con `npx expo start --clear`. |

## 5. La API

| Petición | Envía | Recibe |
|---|---|---|
| `POST /login` | `email`, `password` | `token`, `user { id, name, email }` |
| `GET /balance` | token | `currency`, `accountBalance` |
| `POST /transfer` | token, `value`, `currency`, `payeerDocument`, `transferDate` (`AAAA-MM-DD`) | `status` |
| `GET /payees/:document` | token | `document`, `name` del destinatario del usuario; 404 si no lo tiene |
| `GET /transferlist` | token | lista de `value`, `date`, `currency`, `payeer { document, name }` |

- El token va en el header `Authorization: Bearer <token>` y dura 1 hora.
- `POST /transfer` acepta el header `Idempotency-Key`. Se genera una clave por transferencia y se reutiliza al reintentar, para no cobrar dos veces.
- Los errores llegan como `{ "status": "error", "message": "..." }`.
- `payeer` está mal escrito en la API a propósito. El mapper lo corrige para que no se riegue por la app.

## 6. Lo que falta, en orden

- [ ] Adaptador de almacenamiento con SecureStore, para guardar el token
- [ ] Enviar el token automáticamente desde el adaptador HTTP
- [ ] `src/app/_layout.tsx` con los providers de Paper y TanStack Query
- [ ] Tema: colores y tipografía
- [ ] Componentes base: `AppText`, `AppButton`, `AppIconButton`, `AppInput`
- [ ] Login: hook, pantalla y paso al inicio
- [ ] Inicio con el saldo
- [ ] Transferir: valor, destinatario y fecha futura
- [ ] Lista de transferencias con filtros por nombre, valor y fecha
- [ ] Pruebas unitarias con Jest
- [ ] Icono y splash definitivos en `app.json`
- [ ] README con instalación, ejecución y pruebas

## 7. Diseño

Los mockups están en `bancoxyz-backend/docs/mockup`.

| Uso | Color |
|---|---|
| Fondo / superficie | `#F6F7F4` / `#FFFFFF` |
| Texto / texto secundario | `#0E1B17` / `#4A5A54` |
| Primario / oscuro / acento | `#0B5D4B` / `#0E2A23` / `#C8F169` |
| Borde | `#75857F` |
| Programada (texto / fondo) | `#7A4300` / `#FFF1DB` |
| Enviada (texto / fondo) | `#0B5D4B` / `#E1F3EC` |
| Error (texto / fondo) | `#A8201A` / `#FDECEA` |

- Tipografía: Hanken Grotesk
- Esquinas: 12 en campos y botones, 20 en bloques
- Área táctil mínima: 48

## 8. Commits

Uno por cambio, en inglés, con prefijo: `feat`, `fix`, `chore`, `test` o `docs`. Ejemplo: `feat: add secure storage adapter`.
