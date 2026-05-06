require('dotenv').config();
const { getConnection, sql } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request().input('id', sql.BigInt, 456).query(`
      SELECT TOP 10
        COALESCE(pc.IdContribuyente, l.IdContribuyente) AS IdContribuyente,
        pc.NombreCompleto AS Contribuyente,
        p.Recibo,
        p.CuentaDepto,
        p.Concepto,
        p.Descripcion,
        p.Importe,
        p.FechaPago,
        p.Estado
      FROM dbo.uvw_pagosrealizados p
      LEFT JOIN dbo.Licencias l ON l.NumeroLicencia = p.CuentaDepto
      LEFT JOIN dbo.PadronContribuyentes pc ON pc.IdContribuyente = l.IdContribuyente
      WHERE l.IdContribuyente = @id
      ORDER BY p.FechaPago DESC;
    `);
    console.log(JSON.stringify(result.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();
