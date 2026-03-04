const express = require('express');
const router = express.Router();
const { testDb } = require('../controllers/db.controller');

router.get('/test-db', testDb);

module.exports = router;
