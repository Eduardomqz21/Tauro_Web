require('dotenv').config();
const { getConnection } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query('SELECT TOP 200 NumeroLicencia, IdContribuyente FROM Licencias ORDER BY IdContribuyente DESC');
    console.log(JSON.stringify(result.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err.message);
    process.exit(2);
  }
})();
