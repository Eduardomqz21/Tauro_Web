require('dotenv').config();
const { getConnection } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const contrib = await pool.request().query(`
      SELECT TOP 20 c.IdContribuyente, c.NombreCompleto, l.NumeroLicencia
      FROM dbo.PadronContribuyentes c
      INNER JOIN dbo.Licencias l ON l.IdContribuyente = c.IdContribuyente
      WHERE c.NombreCompleto LIKE '%Miguel Ulloa Ramos%'
      ORDER BY c.IdContribuyente DESC;
    `);

    const adeudos = await pool.request().query(`
      SELECT TOP 20 CuentaDepto, Referencia, Concepto, Descripcion, Importe, FechaVence, Estado
      FROM dbo.Adeudos
      WHERE CuentaDepto = '0000000004'
      ORDER BY FechaVence DESC;
    `);

    console.log('CONTRIBUYENTE');
    console.log(JSON.stringify(contrib.recordset, null, 2));
    console.log('ADEUDOS');
    console.log(JSON.stringify(adeudos.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();
