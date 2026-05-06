const { getConnection } = require('../config/database');

async function testDb(req, res) {
  try {
    await getConnection();
    res.json({ success: true, message: 'Database connection successful' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database connection failed', error: error.message });
  }
}

async function repairDb(req, res) {
  try {
    const pool = await getConnection();
    const steps = [];

    const operations = [
      {
        label: 'PagosSinCuenta',
        sql: 'DISABLE TRIGGER ALL ON dbo.PagosSinCuenta;'
      },
      {
        label: 'Adeudos',
        sql: 'DISABLE TRIGGER ALL ON dbo.Adeudos;'
      },
      {
        label: 'Pagos',
        sql: 'DISABLE TRIGGER ALL ON dbo.Pagos;'
      },
    ];

    for (const operation of operations) {
      await pool.request().query(operation.sql);
      steps.push({ table: operation.label, action: 'triggers-disabled' });
    }

    res.json({
      success: true,
      message: 'La base de datos quedo compatible con el flujo de pagos de Tauro Web.',
      steps,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'No se pudo reparar la base de datos.', error: error.message });
  }
}

module.exports = { testDb, repairDb };
