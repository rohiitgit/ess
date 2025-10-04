const sendResponse = (res, statusCode, success, message, data = null, errors = null) => {
  const response = {
    success,
    message,
    ...(data && { data }),
    ...(errors && { errors }),
    timestamp: new Date().toISOString()
  };

  return res.status(statusCode).json(response);
};

const sendSuccess = (res, message = 'Success', data = null) => {
  return sendResponse(res, 200, true, message, data);
};

const sendCreated = (res, message = 'Created successfully', data = null) => {
  return sendResponse(res, 201, true, message, data);
};

const sendError = (res, statusCode = 500, message = 'Internal server error', errors = null) => {
  return sendResponse(res, statusCode, false, message, null, errors);
};

const sendValidationError = (res, message = 'Validation failed', errors = null) => {
  return sendResponse(res, 400, false, message, null, errors);
};

const sendNotFound = (res, message = 'Resource not found') => {
  return sendResponse(res, 404, false, message);
};

const sendUnauthorized = (res, message = 'Unauthorized') => {
  return sendResponse(res, 401, false, message);
};

const sendForbidden = (res, message = 'Forbidden') => {
  return sendResponse(res, 403, false, message);
};

module.exports = {
  sendResponse,
  sendSuccess,
  sendCreated,
  sendError,
  sendValidationError,
  sendNotFound,
  sendUnauthorized,
  sendForbidden
};