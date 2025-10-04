const { validationResult } = require('express-validator');
const Leave = require('../models/Leave');
const User = require('../models/User');
const LeaveBalance = require('../models/LeaveBalance');
const { sendSuccess, sendCreated, sendError, sendNotFound } = require('../utils/response');
const { toBalanceType } = require('../utils/leaveTypeMapper');

class LeaveController {
  // Apply for leave
  static async applyLeave(req, res, next) {
    try {
      console.log('Leave apply request body:', req.body);
      console.log('User:', req.user);

      const { leaveType, startDate, endDate, reason } = req.body;
      const employeeId = req.user.id;

      // Get user to find manager
      const user = await User.findById(employeeId);
      if (!user || !user.manager_id) {
        return sendError(res, 400, 'Manager not assigned. Please contact HR.');
      }

      // Calculate total days
      const start = new Date(startDate);
      const end = new Date(endDate);
      const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

      if (totalDays <= 0) {
        return sendError(res, 400, 'End date must be after start date');
      }

      // Check leave balance availability (convert leave type to balance format)
      const year = start.getFullYear();
      const balanceLeaveType = toBalanceType(leaveType);

      // Skip balance check for emergency leave (no balance tracking)
      if (balanceLeaveType !== null) {
        const availabilityCheck = await LeaveBalance.checkAvailability(employeeId, balanceLeaveType, totalDays, year);

        if (!availabilityCheck.available) {
          return sendError(res, 400, availabilityCheck.reason, {
            availableBalance: availabilityCheck.balance,
            requestedDays: totalDays
          });
        }
      }

      // Check for date conflicts
      const conflicts = await Leave.checkDateConflict(employeeId, startDate, endDate);
      if (conflicts.length > 0) {
        return sendError(res, 409, 'Leave dates conflict with existing leave request');
      }

      const leaveRequest = await Leave.create({
        employeeId,
        managerId: user.manager_id,
        leaveType,
        startDate,
        endDate,
        totalDays,
        reason
      });

      sendCreated(res, 'Leave request submitted successfully', { leaveRequest });
    } catch (error) {
      next(error);
    }
  }

  // Get my leave requests
  static async getMyLeaves(req, res, next) {
    try {
      const employeeId = req.user.id;
      const { page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      const leaves = await Leave.findByEmployeeId(employeeId, parseInt(limit), offset);

      sendSuccess(res, 'Leave requests retrieved successfully', {
        leaves,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get leave details by ID
  static async getLeaveById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      const leave = await Leave.findById(id);
      if (!leave) {
        return sendNotFound(res, 'Leave request not found');
      }

      // Check if user can access this leave request
      if (leave.employee_id !== userId && leave.manager_id !== userId && userRole !== 'admin') {
        return sendError(res, 403, 'Access denied');
      }

      sendSuccess(res, 'Leave request retrieved successfully', { leave });
    } catch (error) {
      next(error);
    }
  }

  // Get team leave requests (for managers)
  static async getTeamLeaves(req, res, next) {
    try {
      const { role, id: managerId } = req.user;
      const { status = 'all', page = 1, limit = 50 } = req.query;

      if (role !== 'manager' && role !== 'admin') {
        return sendError(res, 403, 'Access denied. Manager or Admin role required.');
      }

      const offset = (page - 1) * limit;
      const leaves = await Leave.findByManagerId(managerId, status, parseInt(limit), offset);

      sendSuccess(res, 'Team leave requests retrieved successfully', {
        leaves,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      });
    } catch (error) {
      next(error);
    }
  }

  // Approve/Reject leave request
  static async updateLeaveStatus(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const { id } = req.params;
      const { status, managerComments } = req.body;
      const { role, id: managerId } = req.user;

      if (role !== 'manager' && role !== 'admin') {
        return sendError(res, 403, 'Access denied. Manager or Admin role required.');
      }

      const updatedLeave = await Leave.updateStatus(id, managerId, status, managerComments);
      if (!updatedLeave) {
        return sendNotFound(res, 'Leave request not found or already processed');
      }

      sendSuccess(res, `Leave request ${status} successfully`, { leave: updatedLeave });
    } catch (error) {
      next(error);
    }
  }

  // Cancel leave request
  static async cancelLeave(req, res, next) {
    try {
      const { id } = req.params;
      const employeeId = req.user.id;

      const cancelledLeave = await Leave.cancelRequest(id, employeeId);
      if (!cancelledLeave) {
        return sendNotFound(res, 'Leave request not found or cannot be cancelled');
      }

      sendSuccess(res, 'Leave request cancelled successfully', { leave: cancelledLeave });
    } catch (error) {
      next(error);
    }
  }

  // Get leave statistics
  static async getLeaveStats(req, res, next) {
    try {
      const employeeId = req.user.id;
      const { year } = req.query;

      const stats = await Leave.getLeaveStats(employeeId, year ? parseInt(year) : null);

      sendSuccess(res, 'Leave statistics retrieved successfully', { stats });
    } catch (error) {
      next(error);
    }
  }

  // Get team leave calendar (for managers)
  static async getTeamLeaveCalendar(req, res, next) {
    try {
      const { role, id: managerId } = req.user;
      const { startDate, endDate } = req.query;

      if (role !== 'manager' && role !== 'admin') {
        return sendError(res, 403, 'Access denied. Manager or Admin role required.');
      }

      // Default to current month if dates not provided
      const now = new Date();
      const defaultStartDate = startDate || new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const defaultEndDate = endDate || new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

      const calendar = await Leave.getManagerTeamLeaveCalendar(managerId, defaultStartDate, defaultEndDate);

      sendSuccess(res, 'Team leave calendar retrieved successfully', {
        calendar,
        period: { startDate: defaultStartDate, endDate: defaultEndDate }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get leave balances
  static async getLeaveBalances(req, res, next) {
    try {
      const employeeId = req.user.id;
      const { year } = req.query;

      const balances = await LeaveBalance.findByEmployeeAndYear(employeeId, year);

      sendSuccess(res, 'Leave balances retrieved successfully', { balances });
    } catch (error) {
      next(error);
    }
  }

  // Update leave allocation (admin only)
  static async updateLeaveAllocation(req, res, next) {
    try {
      const { employeeId, leaveType, year, totalAllocated } = req.body;

      if (!employeeId || !leaveType || !year || totalAllocated === undefined) {
        return sendError(res, 400, 'Missing required fields');
      }

      // Convert leave type to balance format
      const balanceLeaveType = toBalanceType(leaveType);

      if (balanceLeaveType === null) {
        return sendError(res, 400, 'This leave type does not have balance tracking');
      }

      const balance = await LeaveBalance.updateAllocation(employeeId, balanceLeaveType, year, totalAllocated);

      sendSuccess(res, 'Leave allocation updated successfully', { balance });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = LeaveController;