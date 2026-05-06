require('dotenv').config();
const { getConnection } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const r1 = await pool.request().query("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='PagosSinCuenta' ORDER BY ORDINAL_POSITION");
    console.log('PagosSinCuenta cols:', r1.recordset.map(r => r.COLUMN_NAME));
    const r2 = await pool.request().query("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Pagos' ORDER BY ORDINAL_POSITION");
    console.log('Pagos cols:', r2.recordset.map(r => r.COLUMN_NAME));
    process.exit(0);
  } catch (err) {
    console.error('ERROR', err.message);
    process.exit(2);
  }
})();
