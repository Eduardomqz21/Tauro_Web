require('dotenv').config();
const express = require('express');
const sql = require('mssql');
const path = require('path');

const app = express();

// Middleware para procesar JSON y formularios
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- CONFIGURACIÓN DE SQL SERVER ---
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: false, // Cambiar a true si usas Azure
        trustServerCertificate: true
    }
};

// --- ARCHIVOS ESTÁTICOS ---
// Servir archivos desde la carpeta 'public'
app.use(express.static(path.join(__dirname, 'public')));

// --- RUTAS ---

// Ruta raíz que devuelve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Ruta de login
app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    console.log(`Attempting login for: ${email}`);

    try {
        let pool = await sql.connect(dbConfig);
        const result = await pool.request()
            .input('email', sql.VarChar, email)
            .input('password', sql.VarChar, password)
            .query('SELECT * FROM dbo.Administradores WHERE correo_electronico = @email AND contrasenia = @password');

        console.log("Resultado de consulta:", result.recordset);

        if (result.recordset.length === 0) {
            return res.status(401).json({ message: 'Credenciales incorrectas' });
        }

        const usuario = result.recordset[0];
        
        if (usuario.rol === 'Administrador') {
            res.json({ message: 'Login exitoso', usuario });
        } else {
            res.status(403).json({ message: 'Acceso denegado: no eres Administrador' });
        }
    } catch (error) {
        console.error("Error en el servidor:", error);
        res.status(500).json({ message: 'Error interno del servidor', error: error.message });
    }
});

// --- INICIO DEL SERVIDOR ---
// Esta es la parte que faltaba para que el proceso se mantenga activo
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log('==============================================');
    console.log(`🚀 Servidor corriendo en: http://localhost:${PORT}`);
    console.log(`📂 Directorio base: ${__dirname}`);
    console.log('==============================================');
});
