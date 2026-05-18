# Tauro_Web
Sistema Web Administrativo – Consulta y Pagos

![Fondo](public/fondo.png)

##  Estructura del Proyecto

```
Tauro_Web/
├── public/                # FRONTEND (Archivos estáticos)
│   ├── index.html        # Página principal
│   ├── dashboard.html    # Módulo de contribuyentes
│   ├── admin.html        # Módulo de administración
│   ├── dashboard.js      # Lógica de búsqueda, adeudos, pagos e historial
│   ├── admin.js          # Visualización de usuarios y auditoría
│   ├── styles.css        # Estilos CSS
│   └── app.js            # JavaScript del cliente
│
├── src/                  #  BACKEND (API REST)
│   ├── config/           # Configuración
│   │   └── database.js   # Configuración de BD
│   ├── controllers/      # Lógica de negocio
│   │   ├── contribuyentes.controller.js
│   │   ├── db.controller.js
│   │   └── health.controller.js
│   └── routes/           # Rutas de la API
│       ├── contribuyentes.routes.js
│       ├── db.routes.js
│       └── health.routes.js
│
├── scripts/              # Utilidades de mantenimiento y seed
├── package.json          # Dependencias y scripts
├── server.js             #  Servidor principal
├── .env                  # Variables de entorno
└── .env.example          # Ejemplo de configuración
```

## Inicio Rápido

### 1. Instalar Dependencias
```bash
npm install
```

### 2. Configurar Variables de Entorno
Edita el archivo `.env` (puedes tomar como base `.env.example`) con tus credenciales de SQL Server:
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

### 3. Iniciar el Servidor
```bash
npm start          # Modo producción
npm run dev        # Modo desarrollo con nodemon
```

### 4. Cargar Datos de Prueba
```bash
npm run seed:test-data
```

Este script crea o actualiza 3 contribuyentes de prueba, sus licencias y adeudos visibles en la app web. Los registros son:
- `910001` / `PRUEBA UNO` / licencia `9100000001`
- `910002` / `PRUEBA DOS` / licencia `9100000002`
- `910003` / `PRUEBA TRES` / licencia `9100000003`

### 5. Abrir en el Navegador
Accede a: **http://localhost:3000**

### 6. Reparar BD
En el módulo de contribuyentes existe un botón **Reparar BD**. Este endpoint desactiva los triggers legacy de `PagosSinCuenta`, `Adeudos` y `Pagos` para que el flujo de pagos funcione en equipos con una BD desactualizada o con triggers incompatibles.

### 7. Módulo de Administración
El módulo de administración vive en `admin.html` y se usa para visualizar usuarios, auditoría del sistema y acciones de mantenimiento. La gestión de usuarios es de solo lectura: no se permite crear ni modificar cuentas desde la UI.

##  Tecnologías

### Frontend
- **HTML5** - Estructura
- **CSS3** - Estilos (Gradientes, animaciones)
- **JavaScript Vanilla** - Interacción con la API

### Backend
- **Node.js** - Runtime de JavaScript
- **Express.js** - Framework web
- **MSSQL** - Cliente para SQL Server
- **CORS** - Cross-Origin Resource Sharing
- **dotenv** - Gestión de variables de entorno

##  API Endpoints

- `GET /health` - Verifica el estado del servidor
- `GET /db-health` - Verifica la conexión a la base de datos
- `GET /api/contribuyentes` - Buscar contribuyentes
- `GET /api/contribuyentes/:id/adeudos` - Consultar adeudos por contribuyente
- `POST /api/contribuyentes/:id/pagos` - Registrar pagos
- `GET /api/contribuyentes/historial-pagos` - Consultar historial de pagos
- `POST /api/db/repair` - Reparar compatibilidad de la BD con el flujo de pagos
- `GET /api/admin` - Listar usuarios del módulo de administración
- `GET /api/admin/auditoria` - Consultar auditoría filtrable por fecha

##  Características Actuales

- Servidor backend funcional  
- Página web de prueba con diseño moderno y responsive  
- Alta de contribuyentes con validaciones obligatorias  
- Verificación de estado del servidor  
- Conexión a SQL Server  
- Pago de adeudos con historial sincronizado  
- Botón para reparar la BD en equipos desactualizados  
- Botón de acerca de con créditos  
- Impresión de recibo desde la alerta de pago  
- Script para cargar 3 personas test con adeudos pagables  
- API REST lista para expandir  

