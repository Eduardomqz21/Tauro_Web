# Tauro_Web
Sistema Web Administrativo – Consulta y Pagos

## 📋 Estructura del Proyecto

```
Tauro_Web/
├── public/                # 🎨 FRONTEND (Archivos estáticos)
│   ├── index.html        # Página principal
│   ├── styles.css        # Estilos CSS
│   └── app.js            # JavaScript del cliente
│
├── src/                  # ⚙️ BACKEND (API REST)
│   ├── config/           # Configuración
│   │   └── database.js   # Configuración de BD
│   ├── controllers/      # Lógica de negocio
│   │   ├── db.controller.js
│   │   └── health.controller.js
│   └── routes/           # Rutas de la API
│       ├── db.routes.js
│       └── health.routes.js
│
├── server.js             # 🚀 Servidor principal
├── package.json          # Dependencias
├── .env                  # Variables de entorno
└── .env.example          # Ejemplo de configuración
```

## 🚀 Inicio Rápido

### 1. Instalar Dependencias
```bash
npm install
```

### 2. Configurar Variables de Entorno
Edita el archivo `.env` con tus credenciales de SQL Server:
```env
DB_USER=tu_usuario
DB_PASSWORD=tu_contraseña
DB_SERVER=tu_servidor
DB_DATABASE=tu_base_de_datos
DB_PORT=1433
PORT=3000
```

### 3. Iniciar el Servidor
```bash
npm start          # Modo producción
npm run dev        # Modo desarrollo con nodemon
```

### 4. Abrir en el Navegador
Accede a: **http://localhost:3000**

## 🔧 Tecnologías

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

## 📡 API Endpoints

- `GET /health` - Verifica el estado del servidor
- `GET /db-health` - Verifica la conexión a la base de datos

## 🎯 Características Actuales

✅ Servidor backend funcional  
✅ Página web de prueba con diseño moderno  
✅ Verificación de estado del servidor  
✅ Conexión a SQL Server  
✅ API REST lista para expandir  

## 📝 Próximos Pasos

- [ ] Agregar sistema de autenticación
- [ ] Crear módulos de consulta
- [ ] Implementar sistema de pagos
- [ ] Agregar más páginas al frontend
