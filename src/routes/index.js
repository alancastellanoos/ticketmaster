const express = require('express');
const router = express.Router();

const { register, login, getMe } = require('../controllers/authController');
const { getAll, getById } = require('../controllers/eventosController');
const { comprar, getMisCompras } = require('../controllers/ticketsController');
const { validateLoginInput, validateRegisterInput, validateCompraInput } = require('../middlewares/validation');
const authMiddleware = require('../middlewares/auth');
const rateLimit = require('express-rate-limit');

// Rate limiting para login (max 10 intentos por 15 min por IP)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    error: 'RATE_LIMIT_EXCEEDED',
    message: 'Demasiados intentos de inicio de sesion. Intente en 15 minutos.',
  },
});

// ─── AUTH ─────────────────────────────────────────────────────────────────────
router.post('/auth/register', validateRegisterInput, register);
router.post('/auth/login', loginLimiter, validateLoginInput, login);
router.get('/auth/me', authMiddleware, getMe);

// ─── EVENTOS ──────────────────────────────────────────────────────────────────
router.get('/eventos', authMiddleware, getAll);
router.get('/eventos/:id', authMiddleware, getById);

// ─── FUNCIONES (horarios) ────────────────────────────────────────────────────
const { Funcion } = require('../models');

router.get('/eventos/:id/funciones', authMiddleware, async (req, res) => {
  try {
    const funciones = await Funcion.findAll({
      where: { evento_id: req.params.id, activo: true },
      order: [['fecha_hora', 'ASC']],
    });
    return res.json({ success: true, data: { funciones } });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Error al obtener funciones.' });
  }
});

// ─── TICKETS / COMPRAS ────────────────────────────────────────────────────────
router.post('/compras', authMiddleware, validateCompraInput, comprar);
router.get('/compras/mis-compras', authMiddleware, getMisCompras);

// ─── VALIDACION STANDALONE (para pruebas del profesor) ───────────────────────
const { validateCURP, validatePassword } = require('../middlewares/validation');

router.post('/validar/curp', (req, res) => {
  const { curp } = req.body;
  const errors = validateCURP(curp);
  return res.json({
    success: errors.length === 0,
    curp,
    valido: errors.length === 0,
    errores: errors,
  });
});

router.post('/validar/password', (req, res) => {
  const { password } = req.body;
  const errors = validatePassword(password);
  return res.json({
    success: errors.length === 0,
    valido: errors.length === 0,
    errores: errors,
  });
});

module.exports = router;