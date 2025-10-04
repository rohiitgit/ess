const User = require('../models/User');
const { generateToken } = require('../utils/jwt');
const { sendSuccess, sendCreated, sendError, sendUnauthorized } = require('../utils/response');

class AuthController {
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const user = await User.findByEmail(email);
      if (!user) {
        return sendUnauthorized(res, 'Invalid email or password');
      }

      const isPasswordValid = await User.comparePassword(password, user.password_hash);
      if (!isPasswordValid) {
        return sendUnauthorized(res, 'Invalid email or password');
      }

      const tokenPayload = {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: user.first_name,
        lastName: user.last_name
      };

      const token = generateToken(tokenPayload);

      const { password_hash, ...userResponse } = user;

      sendSuccess(res, 'Login successful', {
        user: userResponse,
        token,
        tokenType: 'Bearer'
      });
    } catch (error) {
      next(error);
    }
  }

  static async register(req, res, next) {
    try {
      const { email, password, firstName, lastName, role, department, designation, managerId } = req.body;

      const existingUser = await User.findByEmail(email);
      if (existingUser) {
        return sendError(res, 409, 'User already exists with this email');
      }

      const newUser = await User.create({
        email,
        password,
        firstName,
        lastName,
        role: role || 'employee',
        department,
        designation,
        managerId
      });

      sendCreated(res, 'User registered successfully', {
        user: newUser
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const userId = req.user.id;

      const user = await User.findById(userId);
      if (!user) {
        return sendError(res, 404, 'User not found');
      }

      sendSuccess(res, 'Profile retrieved successfully', { user });
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const updateData = req.body;

      // Convert camelCase to snake_case for database
      const dbUpdateData = {};
      if (updateData.firstName) dbUpdateData.first_name = updateData.firstName;
      if (updateData.lastName) dbUpdateData.last_name = updateData.lastName;
      if (updateData.department) dbUpdateData.department = updateData.department;
      if (updateData.designation) dbUpdateData.designation = updateData.designation;
      if (updateData.profilePhotoPath) dbUpdateData.profile_photo_path = updateData.profilePhotoPath;

      const updatedUser = await User.updateById(userId, dbUpdateData);
      if (!updatedUser) {
        return sendError(res, 404, 'User not found');
      }

      sendSuccess(res, 'Profile updated successfully', { user: updatedUser });
    } catch (error) {
      next(error);
    }
  }

  static async changePassword(req, res, next) {
    try {
      const userId = req.user.id;
      const { currentPassword, newPassword } = req.body;

      // Get user with password hash
      const user = await User.findByEmail(req.user.email);
      if (!user) {
        return sendError(res, 404, 'User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await User.comparePassword(currentPassword, user.password_hash);
      if (!isCurrentPasswordValid) {
        return sendUnauthorized(res, 'Current password is incorrect');
      }

      // Update password
      await User.updatePassword(userId, newPassword);

      sendSuccess(res, 'Password changed successfully');
    } catch (error) {
      next(error);
    }
  }

  static async logout(req, res, next) {
    try {
      // In a stateless JWT setup, logout is handled client-side by removing the token
      // For enhanced security, you could implement token blacklisting here

      sendSuccess(res, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;