const { validationResult } = require('express-validator');

/**
 * Middleware: reject request if express-validator found errors.
 */
const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errores: errors.array() });
  }
  next();
};

module.exports = { validateRequest };
