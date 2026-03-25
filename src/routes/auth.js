const { Router } = require('express');
const { body } = require('express-validator');
const { registro, login, perfil } = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { validateRequest } = require('../middlewares/validate');

const router = Router();

router.post(
  '/registro',
  [
    body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
    body('apellidos').trim().notEmpty().withMessage('Los apellidos son requeridos'),
    body('email').isEmail().normalizeEmail().withMessage('Correo inválido'),
    body('password')
      .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
      .matches(/[A-Z]/).withMessage('Debe contener al menos una letra mayúscula')
      .matches(/[0-9]/).withMessage('Debe contener al menos un número'),
    body('rol_id').optional().isInt({ min: 1, max: 4 }).withMessage('Rol inválido'),
  ],
  validateRequest,
  registro
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Correo inválido'),
    body('password').notEmpty().withMessage('La contraseña es requerida'),
  ],
  validateRequest,
  login
);

router.get('/perfil', authenticate, perfil);

module.exports = router;
