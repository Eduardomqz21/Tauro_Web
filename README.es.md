<p align="center">
  <img src="./docs/banner.svg" alt="Tauro Web — Sistema Web Administrativo de Consulta y Pagos" width="100%" />
</p>

<p align="center">
  <a href="./README.md">English</a> &nbsp;·&nbsp; <strong>Español</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-Express-D4E6DC?style=flat-square&labelColor=23272D&logo=nodedotjs&logoColor=FAF8F5" alt="Node.js + Express" />
  <img src="https://img.shields.io/badge/Base_de_Datos-SQL_Server_(T--SQL)-D5E6F3?style=flat-square&labelColor=23272D" alt="SQL Server" />
  <img src="https://img.shields.io/badge/Seguridad-JWT_%2B_Rate_Limit-DCDCF4?style=flat-square&labelColor=23272D&logo=jsonwebtokens&logoColor=FAF8F5" alt="JWT + Rate Limit" />
  <img src="https://img.shields.io/badge/Licencia-MIT-F4E9CA?style=flat-square&labelColor=23272D" alt="Licencia MIT" />
</p>

<p align="center">
  <strong>Tauro Web</strong> es un sistema web administrativo y API REST para <strong>consulta de contribuyentes, seguimiento de adeudos, registro de pagos y auditoría</strong> desarrollado con Node.js, Express y Microsoft SQL Server.
</p>

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Capacidades principales

- **Módulo de contribuyentes (`dashboard.html`):** Alta y búsqueda con validaciones obligatorias, consulta de adeudos, pago con historial sincronizado e impresión de recibo desde la confirmación.
- **Módulo de administración (`admin.html`):** Visualización de usuarios en modo solo lectura, auditoría filtrable por fecha y utilidades de mantenimiento.
- **Reparación de compatibilidad de BD (`POST /api/db/repair`):** Desactiva triggers heredados en `PagosSinCuenta`, `Adeudos` y `Pagos` en instancias desactualizadas para garantizar el flujo de pagos.
- **Carga de datos de prueba:** Incluye `npm run seed:test-data` para registrar 3 contribuyentes de prueba (`910001`, `910002`, `910003`) con licencias y adeudos pagables.

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Stack tecnológico

| Capa | Tecnologías |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, JavaScript Vanilla, utilidades SweetAlert2 (`swal-utils.js`), tour guiado (`tour.js`) |
| **Backend / API** | Node.js, Express, `mssql`, JSON Web Tokens (`jsonwebtoken`), `express-rate-limit`, CORS, `dotenv` |
| **Base de datos** | Microsoft SQL Server (`T-SQL`) |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Inicio rápido

1. **Instalar dependencias:**
   ```bash
   git clone https://github.com/Eduardomqz21/Tauro_Web.git
   cd Tauro_Web
   npm install
   ```

2. **Configurar variables de entorno** (toma `.env.example` como base para tu `.env`):
   ```env
   DB_USER=tu_usuario
   DB_PASSWORD=tu_contraseña
   DB_SERVER=tu_servidor
   DB_DATABASE=tu_base_de_datos
   DB_PORT=1433
   PORT=3000
   ENFORCE_HTTPS=false
   DB_ENCRYPT=false
   DB_TRUST_SERVER_CERTIFICATE=true
   ```

3. **Cargar datos de prueba (opcional):**
   ```bash
   npm run seed:test-data
   ```

4. **Iniciar el servidor:**
   ```bash
   npm start       # Modo producción
   npm run dev     # Modo desarrollo con nodemon
   ```

Accede desde el navegador en **`http://localhost:3000`**.

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Endpoints de la API

| Método | Ruta | Descripción |
| :---: | :--- | :--- |
| `GET` | `/health` | Verifica el estado del servidor |
| `GET` | `/db-health` | Verifica la conexión a SQL Server |
| `GET` | `/api/contribuyentes` | Buscar contribuyentes |
| `GET` | `/api/contribuyentes/:id/adeudos` | Consultar adeudos por contribuyente |
| `POST` | `/api/contribuyentes/:id/pagos` | Registrar pagos |
| `GET` | `/api/contribuyentes/historial-pagos` | Consultar historial de pagos |
| `POST` | `/api/db/repair` | Reparar compatibilidad de BD desactivando triggers legacy |
| `GET` | `/api/admin` | Listar usuarios del módulo de administración (solo lectura) |
| `GET` | `/api/admin/auditoria` | Consultar auditoría filtrable por fecha |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Estructura del proyecto y documentación

```text
Tauro_Web/
├── server.js               # Servidor principal Express
├── package.json            # Dependencias y scripts
├── .env.example            # Plantilla de variables de entorno
├── public/                 # Frontend estático (index, dashboard, admin, JS y CSS)
├── src/
│   ├── config/             # Configuración de SQL Server (database.js)
│   ├── controllers/        # Lógica de negocio (contribuyentes, db, health)
│   └── routes/             # Rutas de la API REST
├── scripts/                # Utilidades de mantenimiento, inspección y seed
└── docs/                   # Documentación de arquitectura, BD, API y banners SVG
```

Consulta la documentación técnica ampliada en [`docs/indice-maestro.md`](./docs/indice-maestro.md), [`docs/arquitectura.md`](./docs/arquitectura.md), [`docs/api-endpoints.md`](./docs/api-endpoints.md) y [`docs/base-de-datos.md`](./docs/base-de-datos.md).

## Licencia

Distribuido bajo la **Licencia MIT** — consulta [LICENSE](./LICENSE).

---

<p align="center">
  <sub>Desarrollado por <strong>Eduardo Parra Márquez</strong> (<a href="https://github.com/Eduardomqz21">@Eduardomqz21</a>) · <a href="https://www.lalolab.dev">www.lalolab.dev</a> · <a href="https://www.linkedin.com/in/eduardo-isaias-parra-m%C3%A1rquez-532667456">LinkedIn</a> · <a href="mailto:edy21_@outlook.com">edy21_@outlook.com</a></sub>
</p>
