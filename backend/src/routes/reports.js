const express = require('express');
const { query } = require('express-validator');
const { handleValidationErrors } = require('../utils/validation');
const { authenticateToken, authorize } = require('../middleware/auth');
const reportsController = require('../controllers/reportsController');

const router = express.Router();

// Validation rules for date ranges
const dateRangeValidation = [
  query('startDate')
    .isISO8601()
    .withMessage('Start date must be a valid date (YYYY-MM-DD)')
    .notEmpty()
    .withMessage('Start date is required'),
  query('endDate')
    .isISO8601()
    .withMessage('End date must be a valid date (YYYY-MM-DD)')
    .notEmpty()
    .withMessage('End date is required'),
];

// Validation rules for optional filters
const statusValidation = [
  query('status')
    .optional()
    .isIn(['all', 'present', 'absent', 'partial', 'late'])
    .withMessage('Status must be one of: all, present, absent, partial, late'),
];

// Validation rules for export
const exportValidation = [
  ...dateRangeValidation,
  query('reportType')
    .optional()
    .isIn(['employee', 'team'])
    .withMessage('Report type must be either employee or team'),
  query('status')
    .optional()
    .isIn(['all', 'present', 'absent', 'partial', 'late'])
    .withMessage('Status must be one of: all, present, absent, partial, late'),
  query('employeeId')
    .optional()
    .isInt()
    .withMessage('Employee ID must be a valid integer'),
  query('department')
    .optional()
    .isString()
    .withMessage('Department must be a string'),
];

// Validation rules for trends
const trendsValidation = [
  ...dateRangeValidation,
  query('groupBy')
    .optional()
    .isIn(['day', 'week', 'month'])
    .withMessage('Group by must be one of: day, week, month'),
];

// Employee attendance report routes
router.get('/my-attendance', authenticateToken, [...dateRangeValidation, ...statusValidation], handleValidationErrors, reportsController.getMyAttendanceReport);

// Manager/Admin team attendance report routes
router.get('/team-attendance', authenticateToken, authorize('manager', 'admin'), [
  ...dateRangeValidation,
  ...statusValidation,
  query('employeeId')
    .optional()
    .isInt()
    .withMessage('Employee ID must be a valid integer'),
  query('department')
    .optional()
    .isString()
    .withMessage('Department must be a string'),
], handleValidationErrors, reportsController.getTeamAttendanceReport);

// Get departments for filtering
router.get('/departments', authenticateToken, reportsController.getDepartments);

// Get team members for a manager
router.get('/team-members', authenticateToken, authorize('manager', 'admin'), reportsController.getTeamMembers);

// Export routes
router.get('/export/pdf', authenticateToken, exportValidation, handleValidationErrors, reportsController.exportAttendanceReportPDF);

router.get('/export/excel', authenticateToken, exportValidation, handleValidationErrors, reportsController.exportAttendanceReportExcel);

// Attendance trends
router.get('/trends', authenticateToken, trendsValidation, handleValidationErrors, reportsController.getAttendanceTrends);

module.exports = router;