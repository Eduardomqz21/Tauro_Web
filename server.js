require('dotenv').config();
const express = require('express');
const sql = require('mssql');
const path = require('path');
const contribuyentesRoutes = require('./src/routes/contribuyentes.routes');
const dbRoutes = require('./src/routes/db.routes');
const healthRoutes = require('./src/routes/health.routes');
const auditRoutes = require('./src/routes/audit.routes');
const auditLogger = require('./src/utils/auditLogger');

const app = express();

// Middleware para procesar JSON y formularios
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- CONFIGURACIÓN DE SQL SERVER ---
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE, // Asegúrate que en el .env diga DB_DATABASE=Tauro_Web
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: false, 
        trustServerCertificate: true
    }
};

// --- ARCHIVOS ESTÁTICOS ---
app.use(express.static(path.join(__dirname, 'public')));

// --- RUTAS ---

// Ruta raíz que devuelve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// API del modulo de contribuyentes
app.use('/api/contribuyentes', contribuyentesRoutes);
app.use('/api/db', dbRoutes);
app.use('/api/auditoria', auditRoutes);
app.use('/api', healthRoutes);

auditLogger.init().catch((err) => {
    console.warn('No se pudo inicializar el logger de auditoría:', err.message);
});

// Respuesta JSON para rutas API inexistentes (evita errores de parseo en frontend)
app.use('/api', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Ruta API no encontrada. Verifica URL y metodo HTTP.'
    });
});

// Ruta de login modificada (Lógica de cls_Contribuyentes)
app.post('/login', async (req, res) => {
    const { user, pass } = req.body;
    console.log(`Verificando en DB a: [${user}] con clave: [${pass}]`);

    try {
        let pool = await sql.connect(dbConfig);
        
        // USAMOS TRIM() para ignorar espacios en blanco al final de las celdas
        const result = await pool.request()
            .input('u', sql.VarChar, user)
            .input('p', sql.VarChar, pass)
            .query('SELECT * FROM Usuarios WHERE RTRIM(NombreUsuario) = @u AND RTRIM(Password) = @p');

        if (result.recordset.length > 0) {
            console.log(`✅ ACCESO CONCEDIDO: ${user}`);
            try {
                await auditLogger.writeAudit({ movimiento: 'inicio_sesion', usuario: user });
            } catch (auditErr) {
                console.warn('No se pudo registrar auditoría de inicio de sesión:', auditErr.message);
            }
            res.json({ success: true });
        } else {
            console.log(`❌ DATOS INCORRECTOS PARA: ${user}`);
            res.json({ success: false, message: "Usuario o clave no coinciden en DB" });
        }
    } catch (err) {
        console.error("Error en consulta:", err.message);
        res.status(500).json({ success: false });
    }
});

// Ruta para el Dashboard (a donde redirige el app.js si el login es exitoso)
app.get('/dashboard', (req, res) => {
    // Asegúrate de tener un dashboard.html o cambia el nombre al que uses
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

// --- INICIO DEL SERVIDOR ---
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('==============================================');
    console.log(`🚀 Servidor Tauro_Web activo en: http://localhost:${PORT}`);
    console.log(`🗄️  Conectando a DB: ${dbConfig.database}`);
    console.log('==============================================');
});