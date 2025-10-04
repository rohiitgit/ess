const express = require('express');
const { body, param } = require('express-validator');
const { handleValidationErrors } = require('../utils/validation');
const { authenticateToken, authorize } = require('../middleware/auth');

const router = express.Router();

// Import HR document controller
const hrDocumentController = require('../controllers/hrDocumentController');

// Template validation rules
const templateValidation = [
  body('templateName')
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Template name must be between 3 and 255 characters'),
  body('templateType')
    .isIn(['joining_letter', 'relieving_letter', 'address_verification', 'employee_verification', 'experience_certificate', 'salary_certificate'])
    .withMessage('Invalid template type'),
  body('templateContent')
    .trim()
    .isLength({ min: 50 })
    .withMessage('Template content must be at least 50 characters'),
  body('placeholders')
    .optional()
    .isArray()
    .withMessage('Placeholders must be an array'),
];

// Request validation rules
const requestValidation = [
  body('templateId')
    .isInt({ gt: 0 })
    .withMessage('Valid template ID is required'),
  body('requestReason')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Request reason must be between 10 and 500 characters'),
];

// Status update validation
const statusUpdateValidation = [
  param('id')
    .isInt({ gt: 0 })
    .withMessage('Invalid request ID'),
  body('status')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be approved or rejected'),
  body('managerComments')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Manager comments must not exceed 500 characters'),
];

// Template routes (Admin only)
router.post('/templates',
  authenticateToken,
  authorize('admin'),
  templateValidation,
  handleValidationErrors,
  hrDocumentController.createTemplate
);

router.get('/templates',
  authenticateToken,
  hrDocumentController.getTemplates
);

router.get('/templates/:id',
  authenticateToken,
  [param('id').isInt({ gt: 0 }).withMessage('Invalid template ID')],
  handleValidationErrors,
  hrDocumentController.getTemplateById
);

router.put('/templates/:id',
  authenticateToken,
  authorize('admin'),
  [param('id').isInt({ gt: 0 }).withMessage('Invalid template ID')],
  templateValidation,
  handleValidationErrors,
  hrDocumentController.updateTemplate
);

router.delete('/templates/:id',
  authenticateToken,
  authorize('admin'),
  [param('id').isInt({ gt: 0 }).withMessage('Invalid template ID')],
  handleValidationErrors,
  hrDocumentController.deleteTemplate
);

// Document request routes (Employee)
router.post('/requests',
  authenticateToken,
  requestValidation,
  handleValidationErrors,
  hrDocumentController.requestDocument
);

router.get('/requests/my-requests',
  authenticateToken,
  hrDocumentController.getMyRequests
);

router.put('/requests/:id/cancel',
  authenticateToken,
  [param('id').isInt({ gt: 0 }).withMessage('Invalid request ID')],
  handleValidationErrors,
  hrDocumentController.cancelRequest
);

// Manager/Admin request routes
router.get('/requests/team',
  authenticateToken,
  authorize('manager', 'admin'),
  hrDocumentController.getTeamRequests
);

router.put('/requests/:id/status',
  authenticateToken,
  authorize('manager', 'admin'),
  statusUpdateValidation,
  handleValidationErrors,
  hrDocumentController.updateRequestStatus
);

router.get('/requests/stats',
  authenticateToken,
  authorize('manager', 'admin'),
  hrDocumentController.getRequestStats
);

// Common routes
router.get('/requests/:id',
  authenticateToken,
  [param('id').isInt({ gt: 0 }).withMessage('Invalid request ID')],
  handleValidationErrors,
  hrDocumentController.getRequestById
);

router.get('/requests/:id/download',
  authenticateToken,
  [param('id').isInt({ gt: 0 }).withMessage('Invalid request ID')],
  handleValidationErrors,
  hrDocumentController.downloadDocument
);

module.exports = router;