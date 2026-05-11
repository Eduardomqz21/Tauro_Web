# Instalacion

## 0. Referencias transversales

- Convenciones y terminos comunes: [glosario-y-convenciones.md](glosario-y-convenciones.md)
- Registro de decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)

## 1. Objetivo
Levantar Tauro_Web en entorno local con Node.js + SQL Server.

## 2. Requisitos previos

| Requisito | Version recomendada | Notas |
|---|---|---|
| Node.js | 18+ | Incluye npm |
| npm | 9+ | Instalacion de dependencias |
| SQL Server | 2017+ | Base `Ingresos` accesible |
| Git | Ultima estable | Clonado del repo |

Verificacion rapida:

```bash
node -v
npm -v
```

## 3. Clonar proyecto

```bash
git clone <url-del-repo>
cd Tauro_Web
```

## 4. Instalar dependencias

```bash
npm install
```

Dependencias principales instaladas:

- `express`
- `mssql`
- `dotenv`
- `cors`
- `nodemon` (dev)

## 5. Configuracion de entorno

Crear archivo `.env` en la raiz (puedes copiar de `.env.example`).

```env
# Server
PORT=3000
ENFORCE_HTTPS=false

# SQL Server
DB_USER=tu_usuario
DB_PASSWORD=tu_contrasena
DB_SERVER=tu_servidor
DB_DATABASE=Ingresos
DB_PORT=1433
DB_ENCRYPT=false
DB_TRUST_SERVER_CERTIFICATE=true
```

### 5.1 Tabla de variables

| Variable | Requerida | Descripcion |
|---|---|---|
| `PORT` | No | Puerto HTTP del backend |
| `ENFORCE_HTTPS` | No | Si es `true`, bloquea HTTP |
| `DB_USER` | Si | Usuario SQL |
| `DB_PASSWORD` | Si | Password SQL |
| `DB_SERVER` | Si | Host o instancia SQL |
| `DB_DATABASE` | Si | Nombre de BD |
| `DB_PORT` | No | Puerto SQL, default 1433 |
| `DB_ENCRYPT` | No | Cifrado en conexion login |
| `DB_TRUST_SERVER_CERTIFICATE` | No | Trust cert SQL |

## 6. Arranque de la aplicacion

### 6.1 Produccion local

```bash
npm start
```

### 6.2 Desarrollo

```bash
npm run dev
```

Servidor esperado:

- `http://localhost:3000`

## 7. Verificacion post-arranque

### 7.1 Salud de API

```bash
curl http://localhost:3000/api/health
```

Respuesta esperada:

```text
API running
```

### 7.2 Salud de BD

```bash
curl http://localhost:3000/api/db/test-db
```

Respuesta esperada:

```json
{ "success": true, "message": "Database connection successful" }
```

### 7.3 Login manual

Abrir en navegador:

- `http://localhost:3000`

## 8. Datos de prueba (seed)

El proyecto incluye script para sembrar 3 contribuyentes de prueba:

- `scripts/seed_test_personas.js`

Ejecucion:

```bash
node scripts/seed_test_personas.js
```

Registros sembrados (ids):

- `910001`
- `910002`
- `910003`

## 9. Comandos utiles de diagnostico

```bash
node src/testConnection.js
node scripts/inspect_columns.js
node scripts/inspect_history_view_columns.js
```

## 10. Flujo de despliegue local

```mermaid
flowchart TD
	A[Clonar repositorio] --> B[npm install]
	B --> C[Configurar .env]
	C --> D[Iniciar server npm run dev]
	D --> E[Probar /api/health]
	E --> F[Probar /api/db/test-db]
	F --> G[Opcional: seed_test_personas]
	G --> H[Usar app en navegador]
```

## 11. Troubleshooting

| Sintoma | Posible causa | Accion recomendada |
|---|---|---|
| `Database connection failed` | Credenciales/host/puerto incorrectos | Revisar `.env` y conectividad SQL |
| Login falla siempre | Usuario/password no existen en `Usuarios` | Validar registros en BD |
| Error de pagos por triggers | Instalacion con triggers legacy | Ejecutar `POST /api/db/repair` |
| Frontend sin estilos/dialogos | Bloqueo de CDNs | Validar acceso a internet/CDN |
| `426 HTTPS requerido` | `ENFORCE_HTTPS=true` en local HTTP | Cambiar a `false` para local o usar proxy TLS |

## 12. Notas operativas

1. La app no implementa migraciones automaticas de base de datos.
2. Antes de usar en produccion, validar politicas de seguridad (password hashing, TLS, secretos).
3. La auditoria actual se almacena en archivos locales del servidor.
