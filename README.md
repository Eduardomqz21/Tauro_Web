<p align="center">
  <img src="./docs/banner.svg" alt="Tauro Web — Administrative Taxpayer &amp; Payments Portal" width="100%" />
</p>

<p align="center">
  <strong>English</strong> &nbsp;·&nbsp; <a href="./README.es.md">Español</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-Express-D4E6DC?style=flat-square&labelColor=23272D&logo=nodedotjs&logoColor=FAF8F5" alt="Node.js + Express" />
  <img src="https://img.shields.io/badge/Database-SQL_Server_(T--SQL)-D5E6F3?style=flat-square&labelColor=23272D" alt="SQL Server" />
  <img src="https://img.shields.io/badge/Security-JWT_%2B_Rate_Limit-DCDCF4?style=flat-square&labelColor=23272D&logo=jsonwebtokens&logoColor=FAF8F5" alt="JWT + Rate Limit" />
  <img src="https://img.shields.io/badge/License-MIT-F4E9CA?style=flat-square&labelColor=23272D" alt="MIT License" />
</p>

<p align="center">
  <strong>Tauro Web</strong> is an administrative web portal and REST API for <strong>taxpayer lookup, debt tracking, payment registration, and audit logging</strong> built on Node.js, Express, and Microsoft SQL Server.
</p>

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Key Capabilities

- **Taxpayer Module (`dashboard.html`):** Search taxpayers with mandatory validations, inspect active debts, register payments with synchronized history, and print payment receipts directly from confirmation alerts.
- **Administration Module (`admin.html`):** Read-only visibility over system users, date-filterable audit logs, and maintenance utilities.
- **Database Compatibility Repair (`POST /api/db/repair`):** Disables legacy triggers on `PagosSinCuenta`, `Adeudos`, and `Pagos` on outdated SQL Server instances so payment workflows run cleanly.
- **Test Data Seeding:** Includes `npm run seed:test-data` to populate three test taxpayers (`910001`, `910002`, `910003`) with licenses and payable debts.

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript, SweetAlert2 utilities (`swal-utils.js`), interactive tour (`tour.js`) |
| **Backend / API** | Node.js, Express, `mssql`, JSON Web Tokens (`jsonwebtoken`), `express-rate-limit`, CORS, `dotenv` |
| **Database** | Microsoft SQL Server (`T-SQL`) |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Quick Start

1. **Install dependencies:**
   ```bash
   git clone https://github.com/Eduardomqz21/Tauro_Web.git
   cd Tauro_Web
   npm install
   ```

2. **Configure environment variables** (copy `.env.example` to `.env`):
   ```env
   DB_USER=your_user
   DB_PASSWORD=your_password
   DB_SERVER=your_server
   DB_DATABASE=your_database
   DB_PORT=1433
   PORT=3000
   ENFORCE_HTTPS=false
   DB_ENCRYPT=false
   DB_TRUST_SERVER_CERTIFICATE=true
   ```

3. **Load sample test records (optional):**
   ```bash
   npm run seed:test-data
   ```

4. **Start the server:**
   ```bash
   npm start       # Production mode
   npm run dev     # Development mode with nodemon
   ```

Open **`http://localhost:3000`** in your browser.

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## API Endpoints

| Method | Endpoint | Description |
| :---: | :--- | :--- |
| `GET` | `/health` | Check server status |
| `GET` | `/db-health` | Verify SQL Server database connectivity |
| `GET` | `/api/contribuyentes` | Search taxpayers |
| `GET` | `/api/contribuyentes/:id/adeudos` | Query active debts by taxpayer |
| `POST` | `/api/contribuyentes/:id/pagos` | Register a debt payment |
| `GET` | `/api/contribuyentes/historial-pagos` | Query payment history |
| `POST` | `/api/db/repair` | Disable legacy triggers incompatible with payment flow |
| `GET` | `/api/admin` | List users (read-only admin view) |
| `GET` | `/api/admin/auditoria` | Query date-filterable audit logs |

<p align="center">
  <img src="./docs/section-divider.svg" alt="" width="100%" />
</p>

## Project Structure & Documentation

```text
Tauro_Web/
├── server.js               # Express entry point
├── package.json            # Dependencies and scripts
├── .env.example            # SQL Server & server env template
├── public/                 # Static frontend (index, dashboard, admin, JS & CSS)
├── src/
│   ├── config/             # SQL Server connection config (database.js)
│   ├── controllers/        # Business logic (contribuyentes, db, health)
│   └── routes/             # REST API route definitions
├── scripts/                # Maintenance, inspection & test-data seed scripts
└── docs/                   # Architecture, DB, API, frontend & traceability docs + SVG banners
```

Additional technical documentation is available in [`docs/indice-maestro.md`](./docs/indice-maestro.md), [`docs/arquitectura.md`](./docs/arquitectura.md), [`docs/api-endpoints.md`](./docs/api-endpoints.md), and [`docs/base-de-datos.md`](./docs/base-de-datos.md).

## License

Distributed under the **MIT License** — see [LICENSE](./LICENSE).

---

<p align="center">
  <sub>Built by <strong>Eduardo Parra Márquez</strong> (<a href="https://github.com/Eduardomqz21">@Eduardomqz21</a>) · <a href="https://www.lalolab.dev">www.lalolab.dev</a> · <a href="https://www.linkedin.com/in/eduardo-isaias-parra-m%C3%A1rquez-532667456">LinkedIn</a> · <a href="mailto:edy21_@outlook.com">edy21_@outlook.com</a></sub>
</p>
