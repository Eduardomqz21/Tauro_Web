const { getConnection } = require('../src/config/database');

async function run() {
  try {
    const pool = await getConnection();
    const result = await pool.request().query("SELECT OBJECT_DEFINITION(OBJECT_ID('dbo.tU_Adeudos')) AS definition;");
    const def = result.recordset[0].definition;
    const idx = def.toLowerCase().lastIndexOf('goto error');
    console.log('index', idx);
    console.log(def.substring(Math.max(0, idx - 1800), Math.min(def.length, idx + 3000)).replace(/\r?\n/g, ' '));
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
