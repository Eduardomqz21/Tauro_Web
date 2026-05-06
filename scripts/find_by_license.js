require('dotenv').config();
const { getConnection, sql } = require('../src/config/database');

(async () => {
  const lic = process.argv[2] || 'A000021607';
  try {
    const pool = await getConnection();
    const result = await pool.request().input('lic', sql.VarChar, lic).query('SELECT TOP 20 * FROM Licencias WHERE NumeroLicencia = @lic');
    console.log(JSON.stringify(result.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err.message);
    process.exit(2);
  }
})();
