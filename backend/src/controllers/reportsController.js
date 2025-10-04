const { validationResult } = require('express-validator');
const AttendanceReports = require('../models/AttendanceReports');
const { jsPDF } = require('jspdf');
require('jspdf-autotable');
const XLSX = require('xlsx');
const { sendSuccess, sendError } = require('../utils/response');

class ReportsController {
  // Get employee's own attendance report
  static async getMyAttendanceReport(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const userId = req.user.id;
      const { startDate, endDate, status = 'all' } = req.query;

      // Validate date range
      if (new Date(startDate) > new Date(endDate)) {
        return sendError(res, 'Start date cannot be after end date', 400);
      }

      const filters = { status };
      const reportData = await AttendanceReports.getEmployeeReport(userId, startDate, endDate, filters);
      const stats = await AttendanceReports.getEmployeeAttendanceStats(userId, startDate, endDate);

      return sendSuccess(res, 'Attendance report retrieved successfully', {
        reportData,
        stats,
        period: { startDate, endDate },
        filters
      });
    } catch (error) {
      console.error('Error generating attendance report:', error);
      return sendError(res, 'Failed to generate attendance report', 500);
    }
  }

  // Get team attendance report (Manager/Admin only)
  static async getTeamAttendanceReport(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const { role, id: managerUserId } = req.user;
      const { startDate, endDate, employeeId, status = 'all', department = 'all' } = req.query;

      // Check if user has manager or admin role
      if (role !== 'manager' && role !== 'admin') {
        return sendError(res, 'Access denied. Manager or Admin role required.', 403);
      }

      // Validate date range
      if (new Date(startDate) > new Date(endDate)) {
        return sendError(res, 'Start date cannot be after end date', 400);
      }

      const filters = { employeeId, status, department };
      const reportData = await AttendanceReports.getManagerTeamReport(managerUserId, startDate, endDate, filters);
      const teamStats = await AttendanceReports.getTeamAttendanceStats(managerUserId, startDate, endDate);

      return sendSuccess(res, 'Team attendance report retrieved successfully', {
        reportData,
        teamStats,
        period: { startDate, endDate },
        filters
      });
    } catch (error) {
      console.error('Error generating team attendance report:', error);
      return sendError(res, 'Failed to generate team attendance report', 500);
    }
  }

  // Get departments for filtering
  static async getDepartments(req, res) {
    try {
      const departments = await AttendanceReports.getDepartments();
      return sendSuccess(res, 'Departments retrieved successfully', { departments });
    } catch (error) {
      console.error('Error retrieving departments:', error);
      return sendError(res, 'Failed to retrieve departments', 500);
    }
  }

  // Get team members for a manager
  static async getTeamMembers(req, res) {
    try {
      const { role, id: managerUserId } = req.user;

      if (role !== 'manager' && role !== 'admin') {
        return sendError(res, 'Access denied. Manager or Admin role required.', 403);
      }

      const teamMembers = await AttendanceReports.getTeamMembers(managerUserId);
      return sendSuccess(res, 'Team members retrieved successfully', { teamMembers });
    } catch (error) {
      console.error('Error retrieving team members:', error);
      return sendError(res, 'Failed to retrieve team members', 500);
    }
  }

  // Export attendance report as PDF
  static async exportAttendanceReportPDF(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const { role, id: userId, first_name, last_name } = req.user;
      const { startDate, endDate, reportType = 'employee', status = 'all', employeeId, department } = req.query;

      let reportData, stats, reportTitle, fileName;

      if (reportType === 'employee') {
        const filters = { status };
        reportData = await AttendanceReports.getEmployeeReport(userId, startDate, endDate, filters);
        stats = await AttendanceReports.getEmployeeAttendanceStats(userId, startDate, endDate);
        reportTitle = `Attendance Report - ${first_name} ${last_name}`;
        fileName = `attendance-report-${userId}-${startDate}-to-${endDate}.pdf`;
      } else if (reportType === 'team') {
        if (role !== 'manager' && role !== 'admin') {
          return sendError(res, 'Access denied. Manager or Admin role required.', 403);
        }

        const filters = { employeeId, status, department };
        reportData = await AttendanceReports.getManagerTeamReport(userId, startDate, endDate, filters);
        stats = await AttendanceReports.getTeamAttendanceStats(userId, startDate, endDate);
        reportTitle = `Team Attendance Report`;
        fileName = `team-attendance-report-${userId}-${startDate}-to-${endDate}.pdf`;
      } else {
        return sendError(res, 'Invalid report type', 400);
      }

      // Generate PDF
      const pdfBuffer = await ReportsController.generatePDF(reportData, stats, reportTitle, { startDate, endDate }, reportType);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error('Error exporting PDF report:', error);
      return sendError(res, 'Failed to export PDF report', 500);
    }
  }

  // Export attendance report as Excel
  static async exportAttendanceReportExcel(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const { role, id: userId, first_name, last_name } = req.user;
      const { startDate, endDate, reportType = 'employee', status = 'all', employeeId, department } = req.query;

      let reportData, stats, fileName;

      if (reportType === 'employee') {
        const filters = { status };
        reportData = await AttendanceReports.getEmployeeReport(userId, startDate, endDate, filters);
        stats = await AttendanceReports.getEmployeeAttendanceStats(userId, startDate, endDate);
        fileName = `attendance-report-${userId}-${startDate}-to-${endDate}.xlsx`;
      } else if (reportType === 'team') {
        if (role !== 'manager' && role !== 'admin') {
          return sendError(res, 'Access denied. Manager or Admin role required.', 403);
        }

        const filters = { employeeId, status, department };
        reportData = await AttendanceReports.getManagerTeamReport(userId, startDate, endDate, filters);
        stats = await AttendanceReports.getTeamAttendanceStats(userId, startDate, endDate);
        fileName = `team-attendance-report-${userId}-${startDate}-to-${endDate}.xlsx`;
      } else {
        return sendError(res, 'Invalid report type', 400);
      }

      // Generate Excel
      const excelBuffer = await ReportsController.generateExcel(reportData, stats, reportType);

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.send(excelBuffer);
    } catch (error) {
      console.error('Error exporting Excel report:', error);
      return sendError(res, 'Failed to export Excel report', 500);
    }
  }

  // Get attendance trends
  static async getAttendanceTrends(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const userId = req.user.id;
      const { startDate, endDate, groupBy = 'week' } = req.query;

      const trends = await AttendanceReports.getAttendanceTrends(userId, startDate, endDate, groupBy);

      return sendSuccess(res, 'Attendance trends retrieved successfully', {
        trends,
        period: { startDate, endDate },
        groupBy
      });
    } catch (error) {
      console.error('Error retrieving attendance trends:', error);
      return sendError(res, 'Failed to retrieve attendance trends', 500);
    }
  }

  // Generate PDF report
  static async generatePDF(reportData, stats, title, period, reportType) {
    const doc = new jsPDF();

    // Add title
    doc.setFontSize(20);
    doc.text(title, 20, 20);

    // Add period
    doc.setFontSize(12);
    doc.text(`Period: ${period.startDate} to ${period.endDate}`, 20, 30);

    // Add summary statistics
    let yPosition = 45;
    doc.setFontSize(14);
    doc.text('Summary Statistics:', 20, yPosition);
    yPosition += 10;

    doc.setFontSize(10);
    if (reportType === 'employee') {
      doc.text(`Total Days: ${stats.total_records}`, 20, yPosition);
      doc.text(`Present: ${stats.present_days}`, 80, yPosition);
      doc.text(`Absent: ${stats.absent_days}`, 130, yPosition);
      doc.text(`Attendance: ${stats.attendance_percentage}%`, 170, yPosition);
      yPosition += 8;
      doc.text(`Total Hours: ${stats.total_hours_worked}`, 20, yPosition);
      doc.text(`Average Hours: ${stats.average_hours}`, 80, yPosition);
    }

    yPosition += 15;

    // Prepare table data
    const formattedData = AttendanceReports.formatReportData(reportData, reportType);

    if (formattedData.length > 0) {
      const headers = Object.keys(formattedData[0]);
      const tableData = formattedData.map(row => Object.values(row));

      doc.autoTable({
        head: [headers],
        body: tableData,
        startY: yPosition,
        styles: { fontSize: 8 },
        headStyles: { fillColor: [66, 165, 245] },
        columnStyles: reportType === 'team' ? {
          0: { cellWidth: 30 }, // Employee name
          1: { cellWidth: 25 }, // Department
          2: { cellWidth: 25 }, // Designation
          3: { cellWidth: 20 }, // Date
        } : {
          0: { cellWidth: 25 }, // Date
          1: { cellWidth: 20 }, // Check In
          2: { cellWidth: 20 }, // Check Out
        }
      });
    }

    return Buffer.from(doc.output('arraybuffer'));
  }

  // Generate Excel report
  static async generateExcel(reportData, stats, reportType) {
    const workbook = XLSX.utils.book_new();

    // Main data sheet
    const formattedData = AttendanceReports.formatReportData(reportData, reportType);
    const dataSheet = XLSX.utils.json_to_sheet(formattedData);
    XLSX.utils.book_append_sheet(workbook, dataSheet, 'Attendance Data');

    // Summary statistics sheet
    let summaryData;
    if (reportType === 'employee') {
      summaryData = [
        { Metric: 'Total Days', Value: stats.total_records },
        { Metric: 'Present Days', Value: stats.present_days },
        { Metric: 'Absent Days', Value: stats.absent_days },
        { Metric: 'Partial Days', Value: stats.partial_days },
        { Metric: 'Late Days', Value: stats.late_days },
        { Metric: 'Total Hours Worked', Value: stats.total_hours_worked },
        { Metric: 'Average Hours', Value: stats.average_hours },
        { Metric: 'Attendance Percentage', Value: stats.attendance_percentage + '%' }
      ];
    } else {
      summaryData = stats.map(member => ({
        Employee: `${member.first_name} ${member.last_name}`,
        Department: member.department,
        'Present Days': member.present_days,
        'Total Hours': member.total_hours_worked,
        'Attendance %': member.attendance_percentage + '%'
      }));
    }

    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');

    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }
}

module.exports = ReportsController;