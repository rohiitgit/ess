const express = require('express');
const { body, query, param } = require('express-validator');
const { handleValidationErrors } = require('../utils/validation');
const { authenticateToken, authorize } = require('../middleware/auth');

const router = express.Router();

// Import attendance controller
const attendanceController = require('../controllers/attendanceController');

// Validation rules
const dateValidation = [
  query('date')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('Date must be in valid ISO format (YYYY-MM-DD)')
];

const dateRangeValidation = [
  query('startDate')
    .isISO8601({ strict: true })
    .withMessage('Start date must be in valid ISO format (YYYY-MM-DD)'),
  query('endDate')
    .isISO8601({ strict: true })
    .withMessage('End date must be in valid ISO format (YYYY-MM-DD)')
    .custom((endDate, { req }) => {
      const startDate = req.query.startDate;
      if (startDate && new Date(endDate) < new Date(startDate)) {
        throw new Error('End date must be after start date');
      }
      return true;
    })
];

const paginationValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const notesValidation = [
  body('notes')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Notes must be between 1 and 500 characters')
];

const markAbsentValidation = [
  body('userId')
    .isInt({ min: 1 })
    .withMessage('Valid user ID is required'),
  body('date')
    .isISO8601({ strict: true })
    .withMessage('Date must be in valid ISO format (YYYY-MM-DD)'),
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Reason must not exceed 500 characters')
];

// Employee routes (all authenticated users)
router.post('/check-in', authenticateToken, attendanceController.checkIn);
router.post('/check-out', authenticateToken, attendanceController.checkOut);
router.get('/today', authenticateToken, attendanceController.getTodayAttendance);
router.get('/my-attendance', authenticateToken, paginationValidation, handleValidationErrors, attendanceController.getMyAttendance);
router.get('/my-stats', authenticateToken, dateValidation, handleValidationErrors, attendanceController.getAttendanceStats);
router.get('/summary', authenticateToken, [
  query('year').optional().isInt({ min: 2020, max: 2030 }).withMessage('Year must be between 2020 and 2030'),
  query('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12')
], handleValidationErrors, attendanceController.getAttendanceSummary);

router.get('/date-range', authenticateToken, dateRangeValidation, handleValidationErrors, attendanceController.getAttendanceByDateRange);

router.put('/notes/:attendanceId', authenticateToken, [
  param('attendanceId').isInt({ min: 1 }).withMessage('Valid attendance ID is required'),
  ...notesValidation
], handleValidationErrors, attendanceController.updateAttendanceNotes);

// Manager routes (manager and admin only)
router.get('/team', authenticateToken, authorize('manager', 'admin'), dateValidation, handleValidationErrors, attendanceController.getTeamAttendance);

// Admin routes (admin only)
router.post('/mark-absent', authenticateToken, authorize('admin'), markAbsentValidation, handleValidationErrors, attendanceController.markEmployeeAbsent);

module.exports = router;