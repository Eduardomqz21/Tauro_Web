require('dotenv').config();
const express = require('express');
const sql = require('mssql');
const path = require('path');

const app = express();
app.use(express.json());
console.log(process.env.DB_SERVER);


// Configuración de conexión a SQL Server usando .env
const dbConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_DATABASE,
    port: parseInt(process.env.DB_PORT),
    options: {
        encrypt: false,
        trustServerCertificate: true
    }
};

// Servir archivos estáticos desde la carpeta public
app.use(express.static(path.join(__dirname, 'public')));

// Ruta raíz que devuelve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Ruta de login
app.post('/login', async (req, res) => {
    const { email, password } = req.body;
    console.log("Backend recibió:", email, password);

    try {
        await sql.connect(dbConfig);
        const result = await sql.query`
            SELECT * FROM dbo.Administradores 
            WHERE correo_electronico = ${email} AND contrasenia = ${password}
        `;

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
        console.error("Error en backend:", error);
        res.status(500).json({ message: 'Error en el servidor' });
    }
});

