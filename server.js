require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const healthRoutes = require('./src/routes/health.routes');
const dbRoutes = require('./src/routes/db.routes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir archivos estáticos desde la carpeta public (Frontend)
app.use(express.static(path.join(__dirname, 'public')));

// Rutas de API (Backend)
app.use('/', healthRoutes);
app.use('/', dbRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
