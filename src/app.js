require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { syncDatabase } = require('./models');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../public')));

// ─── API ROUTES ───────────────────────────────────────────────────────────────
app.use('/api', routes);

// ─── FRONTEND ROUTES ─────────────────────────────────────────────────────────
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/pages/dashboard.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ─── ERROR HANDLER ────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[App] Error no controlado:', err);
  res.status(500).json({
    success: false,
    error: 'INTERNAL_SERVER_ERROR',
    message: 'Error interno del servidor.',
  });
});

// ─── START ───────────────────────────────────────────────────────────────────
const start = async () => {
  await syncDatabase();
  app.listen(PORT, () => {
    console.log(`\n[App] TicketMaster corriendo en http://localhost:${PORT}`);
    console.log(`[App] Ambiente: ${process.env.NODE_ENV || 'development'}`);
    console.log(`[App] Para cargar datos de prueba: npm run seed\n`);
  });
};

start();
