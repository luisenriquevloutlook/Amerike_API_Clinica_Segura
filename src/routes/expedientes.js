const { Router } = require('express');
const { body } = require('express-validator');
const ctrl = require('../controllers/expedientesController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validateRequest } = require('../middlewares/validate');

const router = Router();

router.use(authenticate);

router.get('/', authorize('admin', 'medico'), ctrl.listar);
router.get('/:id', authorize('admin', 'medico'), ctrl.obtener);

router.post(
  '/',
  authorize('admin', 'medico'),
  [
    body('paciente_id').isInt({ min: 1 }).withMessage('paciente_id inválido'),
    body('medico_id').isInt({ min: 1 }).withMessage('medico_id inválido'),
    body('diagnostico').trim().notEmpty().withMessage('El diagnóstico es requerido'),
    body('tratamiento').trim().notEmpty().withMessage('El tratamiento es requerido'),
  ],
  validateRequest,
  ctrl.crear
);

router.put(
  '/:id',
  authorize('admin', 'medico'),
  [
    body('diagnostico').trim().notEmpty().withMessage('El diagnóstico es requerido'),
    body('tratamiento').trim().notEmpty().withMessage('El tratamiento es requerido'),
  ],
  validateRequest,
  ctrl.actualizar
);

module.exports = router;
