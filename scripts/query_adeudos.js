require('dotenv').config();
const { sql } = require('../src/config/database');
const { getConnection } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request().query('SELECT TOP 20 * FROM uvw_AdeudosPadronYLicencias');
    console.log(JSON.stringify(result.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err.message);
    process.exit(2);
  }
})();
