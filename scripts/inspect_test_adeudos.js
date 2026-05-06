require('dotenv').config();
const { getConnection, sql } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('id', sql.BigInt, 4)
      .query(`
        SET DATEFORMAT dmy;
        SELECT TOP 20
          c.IdContribuyente,
          l.NumeroLicencia AS CuentaDepto,
          a.Concepto,
          a.Descripcion AS ConceptoAdeudo,
          a.Importe AS ImporteBase,
          ISNULL(a.ImporteRecargo,0) AS Recargos,
          ISNULL(a.Importe,0) + ISNULL(a.ImporteRecargo,0) AS TotalAdeudo,
          a.FechaVence,
          a.Referencia,
          a.Estado
        FROM [Ingresos].[dbo].[PadronContribuyentes] c
        INNER JOIN [Ingresos].[dbo].[Licencias] l ON c.IdContribuyente = l.IdContribuyente
        INNER JOIN [Ingresos].[dbo].[uvw_AdeudosPadronYLicencias] a ON l.NumeroLicencia = a.CuentaDepto
        WHERE a.Estado = 'A' AND c.IdContribuyente = @id
        ORDER BY a.FechaVence ASC;
      `);
    console.log(JSON.stringify(result.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();
