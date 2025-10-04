const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');
const { authenticateToken, authorize } = require('../middleware/auth');

// All routes require admin authentication
router.use(authenticateToken);
router.use(authorize('admin'));

// Get all users
router.get('/', UserController.getAllUsers);

// Update user's manager
router.put('/:id/manager', UserController.updateUserManager);

module.exports = router;
