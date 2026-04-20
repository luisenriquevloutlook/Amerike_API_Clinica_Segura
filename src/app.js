require('dotenv').config();

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const pacientesRoutes = require('./routes/pacientes');
const medicosRoutes = require('./routes/medicos');
const citasRoutes = require('./routes/citas');
const expedientesRoutes = require('./routes/expedientes');

const app = express();

// ------------------------------------------------------------------
// Security middlewares
// ------------------------------------------------------------------
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],  // allow inline styles for portal UI
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"],
    },
  },
}));

app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

const isTest = process.env.NODE_ENV === 'test';

// Global rate limiter (100 req / 15 min per IP) — skipped in test environment
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => isTest,
  message: { error: 'Demasiadas solicitudes, intente de nuevo más tarde' },
}));

// Stricter rate limiter for auth endpoints (10 req / 15 min per IP) — skipped in test
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skip: () => isTest,
  message: { error: 'Demasiados intentos de autenticación, intente más tarde' },
});

// ------------------------------------------------------------------
// Body parsing
// ------------------------------------------------------------------
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

// ------------------------------------------------------------------
// Static portal files
// ------------------------------------------------------------------
app.use(express.static(path.join(__dirname, '..', 'public')));

// ------------------------------------------------------------------
// API Routes
// ------------------------------------------------------------------
app.get('/api/health', (req, res) => res.json({ status: 'ok', servicio: 'Clínica Segura API' }));

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/pacientes', pacientesRoutes);
app.use('/api/medicos', medicosRoutes);
app.use('/api/citas', citasRoutes);
app.use('/api/expedientes', expedientesRoutes);

// ------------------------------------------------------------------
// 404 handler
// ------------------------------------------------------------------
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// ------------------------------------------------------------------
// Global error handler
// ------------------------------------------------------------------
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Server] Error no controlado:', err);
  return res.status(500).json({ error: 'Error interno del servidor' });
});

// ------------------------------------------------------------------
// Start server
// ------------------------------------------------------------------
if (require.main === module) {
  const PORT = parseInt(process.env.PORT, 10) || 3000;
  app.listen(PORT, () => {
    console.log(`✅ Clínica Segura API corriendo en http://localhost:${PORT}`);
    console.log(`   Portal:   http://localhost:${PORT}/index.html`);
    console.log(`   Ambiente: ${process.env.NODE_ENV || 'development'}`);
  });
}

module.exports = app;
