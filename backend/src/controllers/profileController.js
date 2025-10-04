const User = require('../models/User');
const { sendSuccess, sendError, sendNotFound } = require('../utils/response');
const path = require('path');
const fs = require('fs').promises;

class ProfileController {
  async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.id);

      if (!user) {
        return sendNotFound(res, 'User not found');
      }

      return sendSuccess(res, 'Profile retrieved successfully', user);
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve profile');
    }
  }

  async updateProfile(req, res) {
    try {
      const { firstName, lastName, department, designation } = req.body;

      const updateData = {};
      if (firstName !== undefined) updateData.first_name = firstName;
      if (lastName !== undefined) updateData.last_name = lastName;
      if (department !== undefined) updateData.department = department;
      if (designation !== undefined) updateData.designation = designation;

      const updatedUser = await User.updateById(req.user.id, updateData);

      if (!updatedUser) {
        return sendNotFound(res, 'User not found');
      }

      return sendSuccess(res, 'Profile updated successfully', updatedUser);
    } catch (error) {
      return sendError(res, 500, 'Failed to update profile');
    }
  }

  async uploadProfilePhoto(req, res) {
    try {
      if (!req.file) {
        return sendError(res, 400, 'No file uploaded');
      }

      const photoPath = `/uploads/${req.file.filename}`;

      // Delete old profile photo if exists
      const user = await User.findById(req.user.id);
      if (user.profile_photo_path) {
        const oldPhotoPath = path.join(process.env.UPLOAD_PATH || './uploads', path.basename(user.profile_photo_path));
        try {
          await fs.unlink(oldPhotoPath);
        } catch (error) {
          // Old file not found or could not be deleted, continue
        }
      }

      // Update user with new photo path
      const updatedUser = await User.updateById(req.user.id, {
        profile_photo_path: photoPath
      });

      if (!updatedUser) {
        return sendNotFound(res, 'User not found');
      }

      return sendSuccess(res, 'Profile photo uploaded successfully', {
        profile_photo_path: photoPath,
        user: updatedUser
      });
    } catch (error) {
      // Clean up uploaded file on error
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (unlinkError) {
          // Failed to cleanup uploaded file
        }
      }

      return sendError(res, 500, 'Failed to upload profile photo');
    }
  }
}

module.exports = new ProfileController();