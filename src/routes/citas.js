const { Router } = require('express');
const { body, query } = require('express-validator');
const ctrl = require('../controllers/citasController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validateRequest } = require('../middlewares/validate');

const router = Router();

router.use(authenticate);

const bodyRules = [
  body('paciente_id').isInt({ min: 1 }).withMessage('paciente_id inválido'),
  body('medico_id').isInt({ min: 1 }).withMessage('medico_id inválido'),
  body('fecha_hora').isISO8601().withMessage('Fecha/hora inválida'),
  body('motivo').trim().notEmpty().withMessage('El motivo es requerido'),
];

router.get('/', authorize('admin', 'medico', 'recepcionista'), ctrl.listar);
router.get('/:id', authorize('admin', 'medico', 'recepcionista'), ctrl.obtener);
router.post('/', authorize('admin', 'recepcionista'), bodyRules, validateRequest, ctrl.crear);
router.put(
  '/:id',
  authorize('admin', 'recepcionista'),
  [
    body('fecha_hora').isISO8601().withMessage('Fecha/hora inválida'),
    body('motivo').trim().notEmpty().withMessage('El motivo es requerido'),
    body('estado').isIn(['programada', 'completada', 'cancelada', 'no_asistio']).withMessage('Estado inválido'),
  ],
  validateRequest,
  ctrl.actualizar
);
router.delete('/:id', authorize('admin', 'recepcionista'), ctrl.cancelar);

module.exports = router;
