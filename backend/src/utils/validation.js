const { validationResult } = require('express-validator');
const { sendValidationError } = require('./response');

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Validation failed for request:', req.method, req.path);
    console.log('Request body:', req.body);
    const errorMessages = errors.array().map(error => ({
      field: error.path,
      message: error.msg,
      value: error.value
    }));
    console.log('Validation errors:', errorMessages);
    return sendValidationError(res, 'Validation failed', errorMessages);
  }
  next();
};

module.exports = {
  handleValidationErrors
};