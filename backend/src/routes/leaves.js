const express = require('express');
const { body, param } = require('express-validator');
const { handleValidationErrors } = require('../utils/validation');
const { authenticateToken, authorize } = require('../middleware/auth');

const router = express.Router();

// Import leave controller
const leaveController = require('../controllers/leaveController');

// Leave application validation rules
const leaveApplicationValidation = [
  body('leaveType')
    .isIn(['sick_leave', 'casual_leave', 'earned_leave', 'maternity_leave', 'paternity_leave', 'emergency_leave', 'unpaid_leave'])
    .withMessage('Invalid leave type'),
  body('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date'),
  body('endDate')
    .isISO8601()
    .withMessage('End date must be a valid date'),
  body('reason')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Reason must be between 10 and 500 characters'),
];

// Leave status update validation
const statusUpdateValidation = [
  param('id')
    .isInt({ gt: 0 })
    .withMessage('Invalid leave request ID'),
  body('status')
    .isIn(['approved', 'rejected'])
    .withMessage('Status must be approved or rejected'),
  body('managerComments')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Manager comments must not exceed 500 characters'),
];

// Employee routes
router.post('/apply',
  authenticateToken,
  leaveApplicationValidation,
  handleValidationErrors,
  leaveController.applyLeave
);

router.get('/my-leaves',
  authenticateToken,
  leaveController.getMyLeaves
);

router.get('/stats',
  authenticateToken,
  leaveController.getLeaveStats
);

router.get('/balances',
  authenticateToken,
  leaveController.getLeaveBalances
);

router.put('/:id/cancel',
  authenticateToken,
  [param('id').isInt({ gt: 0 }).withMessage('Invalid leave request ID')],
  handleValidationErrors,
  leaveController.cancelLeave
);

// Admin only - update leave allocation
router.post('/allocation',
  authenticateToken,
  authorize('admin'),
  leaveController.updateLeaveAllocation
);

// Manager/Admin routes
router.get('/team',
  authenticateToken,
  authorize('manager', 'admin'),
  leaveController.getTeamLeaves
);

router.get('/team/calendar',
  authenticateToken,
  authorize('manager', 'admin'),
  leaveController.getTeamLeaveCalendar
);

router.put('/:id/status',
  authenticateToken,
  authorize('manager', 'admin'),
  statusUpdateValidation,
  handleValidationErrors,
  leaveController.updateLeaveStatus
);

// Common routes
router.get('/:id',
  authenticateToken,
  [param('id').isInt({ gt: 0 }).withMessage('Invalid leave request ID')],
  handleValidationErrors,
  leaveController.getLeaveById
);

module.exports = router;