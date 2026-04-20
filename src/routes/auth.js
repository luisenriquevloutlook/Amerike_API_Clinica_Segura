const { Router } = require('express');
const { body, oneOf } = require('express-validator');
const { registro, login, perfil } = require('../controllers/authController');
const { authenticate } = require('../middlewares/auth');
const { validateRequest } = require('../middlewares/validate');

const router = Router();

router.post(
  '/registro',
  [
    body('nombre_usuario')
      .trim().notEmpty().withMessage('El nombre de usuario es requerido')
      .isAlphanumeric('es-ES', { ignore: '_' }).withMessage('Solo letras, números y guión bajo')
      .isLength({ min: 3, max: 50 }).withMessage('El nombre de usuario debe tener entre 3 y 50 caracteres'),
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
    // At least one credential (username or email) must be present
    oneOf(
      [
        body('usuario').trim().notEmpty(),
        body('email').isEmail().normalizeEmail(),
      ],
      { message: 'Se requiere usuario o correo electrónico' }
    ),
    body('password').notEmpty().withMessage('La contraseña es requerida'),
  ],
  validateRequest,
  login
);

router.get('/perfil', authenticate, perfil);

module.exports = router;
