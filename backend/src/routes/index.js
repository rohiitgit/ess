const express = require('express');
const authRoutes = require('./auth');
const profileRoutes = require('./profile');
const documentsRoutes = require('./documents');
const attendanceRoutes = require('./attendance');
const reportsRoutes = require('./reports');
const leavesRoutes = require('./leaves');
const hrDocumentsRoutes = require('./hr-documents');
const usersRoutes = require('./users');

const router = express.Router();

// Health check route
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'ESS Portal API is running',
    timestamp: new Date().toISOString()
  });
});

// Route modules
router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/documents', documentsRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/reports', reportsRoutes);
router.use('/leaves', leavesRoutes);
router.use('/hr-documents', hrDocumentsRoutes);
router.use('/users', usersRoutes);

module.exports = router;