const Attendance = require('../models/Attendance');
const { sendSuccess, sendError, sendNotFound, sendValidationError } = require('../utils/response');

class AttendanceController {
  async checkIn(req, res) {
    try {
      const userId = req.user.id;

      const attendance = await Attendance.checkIn(userId);

      return sendSuccess(res, 'Check-in successful', {
        attendance,
        message: `Checked in at ${new Date(attendance.check_in_time).toLocaleTimeString()}`
      });
    } catch (error) {
      if (error.message.includes('already checked in')) {
        return sendValidationError(res, error.message);
      }
      return sendError(res, 500, 'Failed to check in');
    }
  }

  async checkOut(req, res) {
    try {
      const userId = req.user.id;

      const attendance = await Attendance.checkOut(userId);

      const totalHours = parseFloat(attendance.total_hours);
      const hoursWorked = Math.floor(totalHours);
      const minutes = Math.round((totalHours - hoursWorked) * 60);

      return sendSuccess(res, 'Check-out successful', {
        attendance,
        message: `Checked out at ${new Date(attendance.check_out_time).toLocaleTimeString()}. Total hours: ${hoursWorked}h ${minutes}m`
      });
    } catch (error) {
      if (error.message.includes('must check in first') || error.message.includes('already checked out')) {
        return sendValidationError(res, error.message);
      }
      return sendError(res, 500, 'Failed to check out');
    }
  }

  async getTodayAttendance(req, res) {
    try {
      const userId = req.user.id;

      const attendance = await Attendance.getTodayAttendance(userId);

      if (!attendance) {
        return sendSuccess(res, 'No attendance record for today', {
          attendance: null,
          canCheckIn: true,
          canCheckOut: false
        });
      }

      const canCheckIn = !attendance.check_in_time;
      const canCheckOut = attendance.check_in_time && !attendance.check_out_time;

      return sendSuccess(res, 'Today\'s attendance retrieved successfully', {
        attendance,
        canCheckIn,
        canCheckOut
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve today\'s attendance');
    }
  }

  async getMyAttendance(req, res) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 30 } = req.query;

      const offset = (page - 1) * limit;
      const attendanceHistory = await Attendance.getUserAttendanceHistory(userId, parseInt(limit), offset);

      return sendSuccess(res, 'Attendance history retrieved successfully', {
        attendance: attendanceHistory,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          hasMore: attendanceHistory.length === parseInt(limit)
        }
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve attendance history');
    }
  }

  async getAttendanceByDateRange(req, res) {
    try {
      const userId = req.user.id;
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return sendValidationError(res, 'Start date and end date are required');
      }

      const attendance = await Attendance.getUserAttendanceByDateRange(userId, startDate, endDate);

      return sendSuccess(res, 'Attendance data retrieved successfully', {
        attendance,
        dateRange: { startDate, endDate }
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve attendance data');
    }
  }

  async getAttendanceStats(req, res) {
    try {
      const userId = req.user.id;
      const { startDate, endDate } = req.query;

      // Default to current month if no dates provided
      const now = new Date();
      const defaultStartDate = startDate || new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const defaultEndDate = endDate || new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

      const stats = await Attendance.getAttendanceStats(userId, defaultStartDate, defaultEndDate);

      // Calculate attendance percentage
      const workingDays = parseInt(stats.total_days) || 0;
      const presentDays = parseInt(stats.present_days) || 0;
      const attendancePercentage = workingDays > 0 ? ((presentDays / workingDays) * 100).toFixed(1) : 0;

      return sendSuccess(res, 'Attendance statistics retrieved successfully', {
        stats: {
          ...stats,
          attendance_percentage: parseFloat(attendancePercentage),
          average_hours: parseFloat(stats.average_hours).toFixed(2),
          total_hours_worked: parseFloat(stats.total_hours_worked).toFixed(2)
        },
        dateRange: { startDate: defaultStartDate, endDate: defaultEndDate }
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve attendance statistics');
    }
  }

  // Manager-only endpoints
  async getTeamAttendance(req, res) {
    try {
      const managerId = req.user.id;
      const { date } = req.query;

      // Check if user is a manager
      if (req.user.role !== 'manager' && req.user.role !== 'admin') {
        return sendError(res, 403, 'Access denied. Manager role required.');
      }

      const teamAttendance = await Attendance.getTeamAttendance(managerId, date);

      return sendSuccess(res, 'Team attendance retrieved successfully', {
        attendance: teamAttendance,
        date: date || new Date().toISOString().split('T')[0],
        teamSize: teamAttendance.length
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve team attendance');
    }
  }

  async getAttendanceSummary(req, res) {
    try {
      const userId = req.user.id;
      const { year, month } = req.query;

      const currentYear = parseInt(year) || new Date().getFullYear();
      const currentMonth = parseInt(month) || new Date().getMonth() + 1;

      const summary = await Attendance.getAttendanceSummary(userId, currentYear, currentMonth);

      return sendSuccess(res, 'Attendance summary retrieved successfully', {
        summary,
        year: currentYear,
        month: currentMonth
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve attendance summary');
    }
  }

  async updateAttendanceNotes(req, res) {
    try {
      const { attendanceId } = req.params;
      const { notes } = req.body;
      const userId = req.user.id;

      if (!notes || notes.trim() === '') {
        return sendValidationError(res, 'Notes cannot be empty');
      }

      const attendance = await Attendance.updateAttendanceNotes(attendanceId, userId, notes.trim());

      if (!attendance) {
        return sendNotFound(res, 'Attendance record not found');
      }

      return sendSuccess(res, 'Attendance notes updated successfully', {
        attendance
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to update attendance notes');
    }
  }

  // Admin-only endpoint
  async markEmployeeAbsent(req, res) {
    try {
      if (req.user.role !== 'admin') {
        return sendError(res, 403, 'Access denied. Admin role required.');
      }

      const { userId, date, reason } = req.body;

      if (!userId || !date) {
        return sendValidationError(res, 'User ID and date are required');
      }

      const attendance = await Attendance.markAbsent(userId, date, reason);

      return sendSuccess(res, 'Employee marked as absent', {
        attendance
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to mark employee as absent');
    }
  }
}

module.exports = new AttendanceController();