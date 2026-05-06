require('dotenv').config();
const { getConnection } = require('../src/config/database');

(async () => {
  try {
    const pool = await getConnection();
    const pagos = await pool.request().query("SELECT TOP 10 Recibo, CuentaDepto, Referencia, Concepto, Descripcion, Importe, FechaPago, Estado FROM dbo.Pagos WHERE Recibo = '8042652387' ORDER BY FechaPago DESC;");
    const pagossincuenta = await pool.request().query("SELECT TOP 10 Recibo, CuentaDepto, Nombre, Descripcion, Importe, FechaHora FROM dbo.PagosSinCuenta WHERE Recibo = '8042652387' ORDER BY FechaHora DESC;");
    const vista = await pool.request().query("SELECT TOP 10 * FROM dbo.uvw_pagosrealizados WHERE Recibo = '8042652387';");

    console.log('PAGOS');
    console.log(JSON.stringify(pagos.recordset, null, 2));
    console.log('PAGOSSINCUENTA');
    console.log(JSON.stringify(pagossincuenta.recordset, null, 2));
    console.log('VISTA');
    console.log(JSON.stringify(vista.recordset, null, 2));
    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();
