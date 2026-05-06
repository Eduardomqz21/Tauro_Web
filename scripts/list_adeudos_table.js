require('dotenv').config();
const { getConnection, sql } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query("SELECT TOP 50 CuentaDepto, Referencia, FechaVence, Importe, Estado FROM Adeudos WHERE Estado = 'A' ORDER BY FechaVence DESC");
    console.log(JSON.stringify(result.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err.message);
    process.exit(2);
  }
})();
