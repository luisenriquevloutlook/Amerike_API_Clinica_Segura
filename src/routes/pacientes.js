const { Router } = require('express');
const { body, param } = require('express-validator');
const ctrl = require('../controllers/pacientesController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validateRequest } = require('../middlewares/validate');

const router = Router();

router.use(authenticate);

const bodyRules = [
  body('nombre').trim().notEmpty().withMessage('El nombre es requerido'),
  body('apellidos').trim().notEmpty().withMessage('Los apellidos son requeridos'),
  body('fecha_nacimiento').isDate().withMessage('Fecha de nacimiento inválida'),
  body('genero').isIn(['M', 'F', 'Otro']).withMessage('Género inválido'),
  body('curp').trim().isLength({ min: 18, max: 18 }).withMessage('CURP inválido (18 caracteres)'),
  body('telefono').trim().notEmpty().withMessage('El teléfono es requerido'),
  body('email').isEmail().normalizeEmail().withMessage('Correo inválido'),
  body('direccion').trim().notEmpty().withMessage('La dirección es requerida'),
];

router.get('/', authorize('admin', 'medico', 'recepcionista'), ctrl.listar);
router.get('/:id', authorize('admin', 'medico', 'recepcionista'), ctrl.obtener);
router.post('/', authorize('admin', 'recepcionista'), bodyRules, validateRequest, ctrl.crear);
router.put('/:id', authorize('admin', 'recepcionista'), bodyRules, validateRequest, ctrl.actualizar);
router.delete('/:id', authorize('admin'), ctrl.eliminar);

module.exports = router;
