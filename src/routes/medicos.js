const { Router } = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/medicosController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validateRequest } = require('../middlewares/validate');

const router = Router();

router.use(authenticate);

router.get('/', ctrl.listar);
router.get('/:id', ctrl.obtener);

router.post(
  '/',
  authorize('admin'),
  [
    body('usuario_id').isInt({ min: 1 }).withMessage('usuario_id inválido'),
    body('cedula_profesional').trim().notEmpty().withMessage('La cédula profesional es requerida'),
    body('especialidad_id').isInt({ min: 1 }).withMessage('especialidad_id inválido'),
  ],
  validateRequest,
  ctrl.crear
);

router.put(
  '/:id',
  authorize('admin'),
  [
    body('cedula_profesional').trim().notEmpty().withMessage('La cédula profesional es requerida'),
    body('especialidad_id').isInt({ min: 1 }).withMessage('especialidad_id inválido'),
  ],
  validateRequest,
  ctrl.actualizar
);

module.exports = router;
