# Arquitectura de Tauro_Web

## 0. Referencias transversales

- Convenciones y terminos comunes: [glosario-y-convenciones.md](glosario-y-convenciones.md)
- Registro de decisiones tecnicas: [decisiones-tecnicas.md](decisiones-tecnicas.md)
- Matriz de trazabilidad: [matriz-trazabilidad.md](matriz-trazabilidad.md)

## 1. Descripcion general
Tauro_Web es una aplicacion web administrativa para:

- autenticacion de operadores
- busqueda y alta de contribuyentes
- consulta de adeudos
- registro de pagos
- consulta de historial de pagos
- auditoria de movimientos
- administracion en una vista separada para visualizacion y mantenimiento

La arquitectura sigue un enfoque cliente-servidor monolitico:

- Frontend estatico en el navegador (HTML + JavaScript + Tailwind por CDN)
- Backend API con Node.js + Express
- Persistencia principal en SQL Server (base Ingresos)
- Persistencia secundaria de auditoria en archivos .log locales

## 2. Stack tecnologico

| Capa | Tecnologia | Uso en el proyecto |
|---|---|---|
| Runtime backend | Node.js | Ejecucion del servidor HTTP |
| Framework backend | Express 4 | Rutas, middlewares, API REST |
| Driver BD | mssql | Conexion y consultas a SQL Server |
| Configuracion | dotenv | Carga de variables de entorno |
| Frontend UI | HTML5 + Tailwind CSS (CDN) | Interfaz de login y dashboard |
| Frontend logica | JavaScript vanilla | Eventos, estado local, llamadas fetch |
| Dialogos UI | SweetAlert2 (CDN) | Alertas y confirmaciones |
| Bitacora local | fs/promises | Escritura y lectura de auditoria en logs |

## 3. Vista de componentes

| Componente | Archivo(s) principal(es) | Responsabilidad |
|---|---|---|
| Entrada del servidor | server.js | Inicializa Express, middlewares, rutas, login y static files |
| Configuracion de BD | src/config/database.js | Expone getConnection y objeto sql |
| Rutas API | src/routes/*.routes.js | Define endpoints por modulo |
| Controlador de contribuyentes | src/controllers/contribuyentes.controller.js | Busqueda, alta, adeudos, pagos, historial |
| Controlador de BD | src/controllers/db.controller.js | Health de BD y reparacion de triggers |
| Controlador de salud | src/controllers/health.controller.js | Estado basico de la API |
| Controlador de auditoria | src/controllers/audit.controller.js | Registro y lectura de bitacora |
| Logger de auditoria | src/utils/auditLogger.js | Crea/limpia/escribe/lee archivos de auditoria |
| Login frontend | public/index.html + public/app.js | Captura credenciales y redireccion a dashboard |
| Dashboard frontend | public/dashboard.html + public/dashboard.js | Operacion de contribuyentes |
| Admin frontend | public/admin.html + public/admin.js | Visualizacion de usuarios y auditoria |

## 4. Flujo de datos (alto nivel)

```mermaid
flowchart LR
  U[Usuario] --> L[Login UI index.html]
  L -->|POST /login| S[Express server.js]
  S -->|SELECT Usuarios| DB[(SQL Server)]
  S -->|200 success| D[Dashboard UI]

  D -->|GET/POST /api/*| R[Routes]
  R --> C[Controllers]
  C -->|Query/Insert/Update| DB
  C -->|JSON| D

  D -->|POST /api/auditoria| A[Audit Controller]
  A --> F[(logs/audit/*.log)]
```

## 5. Flujo interno del backend

### 5.1 Middlewares transversales

| Middleware | Implementacion | Efecto |
|---|---|---|
| JSON body parser | `express.json({ limit: '100kb' })` | Parsea payload JSON |
| URL-encoded parser | `express.urlencoded({ extended: true, limit: '100kb' })` | Parsea formularios |
| Hardening headers | `X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy` | Endurece superficie HTTP |
| HSTS condicional | `Strict-Transport-Security si req.secure` | Refuerza transporte seguro |
| Enforce HTTPS opcional | `ENFORCE_HTTPS=true` | Rechaza trafico no TLS con 426 |
| Static files | `express.static(public)` | Sirve frontend |

### 5.2 Mapeo de rutas

| Prefijo | Definicion | Destino |
|---|---|---|
| / | server.js | Entrega index.html |
| /dashboard | server.js | Entrega dashboard.html |
| /admin | server.js | Entrega admin.html |
| /login | server.js | Autenticacion contra tabla Usuarios |
| /api/contribuyentes | src/routes/contribuyentes.routes.js | CRUD parcial y operaciones de adeudos/pagos |
| /api/db | src/routes/db.routes.js | Test y reparacion de BD |
| /api/auditoria | src/routes/audit.routes.js | Registro/lectura de auditoria |
| /api/admin | src/routes/admin.routes.js | Listado de usuarios |
| /api/admin/auditoria | src/routes/admin.routes.js | Lectura filtrada de auditoria |
| /api/health | src/routes/health.routes.js | Estado API |

### 5.3 Flujo de autenticacion

1. Cliente envia user y pass a POST /login.
2. Backend aplica validaciones basicas (requeridos y longitud).
3. Se aplica control de intentos por IP+usuario en ventana de 15 minutos.
4. Se consulta Usuarios en SQL Server.
5. Si es valido: limpia contador, registra auditoria inicio_sesion y responde success=true.
6. Si no es valido: incrementa contador y responde 401.
7. Si supera maximo de intentos: responde 429 y Retry-After.

## 6. Flujo de pagos (secuencia)

```mermaid
sequenceDiagram
  participant UI as Dashboard
  participant API as Controller pagarAdeudos
  participant DB as SQL Server
  participant LOG as auditLogger

  UI->>API: POST /api/contribuyentes/:id/pagos
  API->>DB: DISABLE TRIGGER ALL (PagosSinCuenta, Adeudos, Pagos)
  API->>DB: BEGIN TRANSACTION
  API->>DB: INSERT PagosSinCuenta
  loop por cada adeudo
    API->>DB: UPDATE Adeudos set Estado='P'
    API->>DB: INSERT Pagos
  end
  API->>DB: COMMIT
  API->>LOG: writeAudit(registro_pago)
  API->>DB: ENABLE TRIGGER ALL
  API-->>UI: JSON success + recibo
```

## 7. Estado y sesion

| Ambito | Mecanismo | Notas |
|---|---|---|
| Autenticacion cliente | sessionStorage (tauro_admin_usuario) | Se usa para encabezados de auditoria |
| Estado UI dashboard | Variables JS en memoria (currentContribuyenteId, currentAdeudos, etc.) | Sin store externo |
| Sesion servidor | No hay sesiones persistentes | Enfoque stateless por request |
| Rate limit login | Map en memoria del proceso Node | Se pierde al reiniciar proceso |

## 8. Configuracion e infraestructura

### 8.1 Variables de entorno de arquitectura

| Variable | Requerida | Uso |
|---|---|---|
| PORT | No | Puerto HTTP del servidor |
| DB_USER | Si | Usuario de SQL Server |
| DB_PASSWORD | Si | Password de SQL Server |
| DB_SERVER | Si | Host/instancia SQL Server |
| DB_DATABASE | Si | Base de datos objetivo |
| DB_PORT | No | Puerto SQL (default 1433) |
| DB_ENCRYPT | No | Cifrado de conexion en server.js |
| DB_TRUST_SERVER_CERTIFICATE | No | Confianza de certificado SQL |
| ENFORCE_HTTPS | No | Obliga HTTPS a nivel backend |
| NODE_ENV | No | Afecta trustServerCertificate en src/config/database.js |

### 8.2 Nota de consistencia tecnica
Actualmente existen dos fuentes de configuracion de conexion SQL:

- server.js define dbConfig local para /login
- src/config/database.js define dbConfig para controladores API

Esto introduce riesgo de divergencia de parametros (por ejemplo, encrypt/trustServerCertificate). Recomendacion arquitectonica: centralizar todo uso de conexion en src/config/database.js y reutilizarlo tambien en /login.

## 9. Manejo de errores y respuesta

| Escenario | Patron de respuesta |
|---|---|
| Error de validacion | HTTP 400 + JSON con success=false y mensaje |
| No autorizado login | HTTP 401 + JSON |
| Exceso intentos login | HTTP 429 + Retry-After |
| Recurso no encontrado | HTTP 404 + JSON |
| Error interno/BD | HTTP 500 + JSON con message |
| Ruta API inexistente | HTTP 404 en prefijo /api con cuerpo JSON consistente |

## 10. Dependencias operativas

| Dependencia | Tipo | Impacto si falla |
|---|---|---|
| SQL Server | Critica | No hay autenticacion ni operaciones de negocio |
| Logs locales (filesystem) | Media | La app puede seguir operando, pero sin trazabilidad completa |
| CDN Tailwind/SweetAlert | Media | Afecta presentacion/UX en cliente |
| Node process memory | Media | Reinicio borra rate limit temporal y estado en memoria |

## 11. Scripts de ejecucion

```bash
npm start
npm run dev
```

Ambos levantan el mismo servidor Express; dev usa nodemon para recarga automatica.
