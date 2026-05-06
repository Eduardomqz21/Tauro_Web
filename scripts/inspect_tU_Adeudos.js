const { getConnection, sql } = require('../src/config/database');

async function run() {
  try {
    const pool = await getConnection();
    const result = await pool.request().query(`
      SELECT OBJECT_DEFINITION(OBJECT_ID('dbo.tU_Adeudos')) AS definition;
    `);
    const def = result.recordset[0].definition;
    const idx = def.toLowerCase().indexOf('@errno');
    console.log('index', idx);
    console.log(def.substring(Math.max(0, idx - 1200), Math.min(def.length, idx + 1200)).replace(/\r?\n/g, ' '));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
