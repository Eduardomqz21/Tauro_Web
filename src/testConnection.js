require('dotenv').config();
const sql = require('mssql');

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

async function testConnection() {
    try {
        await sql.connect(dbConfig);
        const result = await sql.query`SELECT 1 AS test`;
        console.log("Conexión exitosa:", result.recordset);
    } catch (err) {
        console.error("Error de conexión:", err);
    }
}

testConnection();
