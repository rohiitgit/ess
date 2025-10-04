const User = require('../models/User');
const { sendSuccess, sendError, sendNotFound } = require('../utils/response');

class UserController {
  // Get all users (admin only)
  static async getAllUsers(req, res, next) {
    try {
      const users = await User.findAll();
      sendSuccess(res, 'Users retrieved successfully', { users });
    } catch (error) {
      next(error);
    }
  }

  // Update user's manager (admin only)
  static async updateUserManager(req, res, next) {
    try {
      const { id } = req.params;
      const { managerId } = req.body;

      // Validate that the user exists
      const user = await User.findById(id);
      if (!user) {
        return sendNotFound(res, 'User not found');
      }

      // Validate that the manager exists if provided
      if (managerId) {
        const manager = await User.findById(managerId);
        if (!manager) {
          return sendNotFound(res, 'Manager not found');
        }

        // Validate that the manager has the right role
        if (manager.role !== 'manager' && manager.role !== 'admin') {
          return sendError(res, 400, 'Selected user is not a manager or admin');
        }

        // Prevent self-assignment
        if (parseInt(id) === parseInt(managerId)) {
          return sendError(res, 400, 'User cannot be their own manager');
        }
      }

      const updatedUser = await User.updateManager(id, managerId);
      sendSuccess(res, 'Manager updated successfully', { user: updatedUser });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = UserController;
