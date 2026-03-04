const { getConnection } = require('../config/database');

async function testDb(req, res) {
  try {
    await getConnection();
    res.json({ success: true, message: 'Database connection successful' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Database connection failed', error: error.message });
  }
}

module.exports = { testDb };
