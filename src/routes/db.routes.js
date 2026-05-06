const express = require('express');
const router = express.Router();
const { testDb, repairDb } = require('../controllers/db.controller');

router.get('/test-db', testDb);
router.post('/repair', repairDb);

module.exports = router;
