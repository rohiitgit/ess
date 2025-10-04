const pool = require('../config/database');

class AttendanceReports {
  // Get detailed attendance report for an employee
  static async getEmployeeReport(userId, startDate, endDate, filters = {}) {
    let whereClause = 'WHERE a.user_id = $1 AND a.date BETWEEN $2 AND $3';
    const params = [userId, startDate, endDate];
    let paramIndex = 4;

    // Add status filter if provided
    if (filters.status && filters.status !== 'all') {
      whereClause += ` AND a.status = $${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    const query = `
      SELECT
        a.id,
        a.date,
        a.check_in_time,
        a.check_out_time,
        a.total_hours,
        a.status,
        a.notes,
        a.created_at,
        u.first_name,
        u.last_name,
        u.email,
        u.designation,
        u.department
      FROM attendance a
      INNER JOIN users u ON a.user_id = u.id
      ${whereClause}
      ORDER BY a.date DESC
    `;

    const result = await pool.query(query, params);
    return result.rows;
  }

  // Get team attendance report for a manager
  static async getManagerTeamReport(managerUserId, startDate, endDate, filters = {}) {
    let whereClause = 'WHERE u.manager_id = $1 AND a.date BETWEEN $2 AND $3 AND u.is_active = true';
    const params = [managerUserId, startDate, endDate];
    let paramIndex = 4;

    // Add employee filter if provided
    if (filters.employeeId) {
      whereClause += ` AND a.user_id = $${paramIndex}`;
      params.push(filters.employeeId);
      paramIndex++;
    }

    // Add status filter if provided
    if (filters.status && filters.status !== 'all') {
      whereClause += ` AND a.status = $${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    // Add department filter if provided
    if (filters.department && filters.department !== 'all') {
      whereClause += ` AND u.department = $${paramIndex}`;
      params.push(filters.department);
      paramIndex++;
    }

    const query = `
      SELECT
        a.id,
        a.user_id,
        a.date,
        a.check_in_time,
        a.check_out_time,
        a.total_hours,
        a.status,
        a.notes,
        a.created_at,
        u.first_name,
        u.last_name,
        u.email,
        u.designation,
        u.department
      FROM attendance a
      INNER JOIN users u ON a.user_id = u.id
      ${whereClause}
      ORDER BY u.first_name, u.last_name, a.date DESC
    `;

    const result = await pool.query(query, params);
    return result.rows;
  }

  // Get attendance summary statistics for an employee
  static async getEmployeeAttendanceStats(userId, startDate, endDate) {
    const query = `
      SELECT
        COUNT(*) as total_records,
        COUNT(CASE WHEN status = 'present' THEN 1 END) as present_days,
        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent_days,
        COUNT(CASE WHEN status = 'partial' THEN 1 END) as partial_days,
        COUNT(CASE WHEN status = 'late' THEN 1 END) as late_days,
        COALESCE(AVG(total_hours), 0)::NUMERIC(5,2) as average_hours,
        COALESCE(SUM(total_hours), 0)::NUMERIC(7,2) as total_hours_worked,
        COUNT(CASE WHEN check_in_time IS NOT NULL THEN 1 END) as check_in_count,
        COUNT(CASE WHEN check_out_time IS NOT NULL THEN 1 END) as check_out_count
      FROM attendance
      WHERE user_id = $1 AND date BETWEEN $2 AND $3
    `;

    const result = await pool.query(query, [userId, startDate, endDate]);

    // Calculate additional metrics
    const stats = result.rows[0];
    const workingDaysInPeriod = await this.getWorkingDaysCount(startDate, endDate);

    stats.working_days_in_period = workingDaysInPeriod;
    stats.attendance_percentage = workingDaysInPeriod > 0
      ? ((parseInt(stats.present_days) / workingDaysInPeriod) * 100).toFixed(2)
      : 0;

    return stats;
  }

  // Get team attendance summary for a manager
  static async getTeamAttendanceStats(managerUserId, startDate, endDate) {
    const query = `
      SELECT
        u.id as user_id,
        u.first_name,
        u.last_name,
        u.email,
        u.designation,
        u.department,
        COUNT(a.id) as total_records,
        COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_days,
        COUNT(CASE WHEN a.status = 'absent' THEN 1 END) as absent_days,
        COUNT(CASE WHEN a.status = 'partial' THEN 1 END) as partial_days,
        COUNT(CASE WHEN a.status = 'late' THEN 1 END) as late_days,
        COALESCE(AVG(a.total_hours), 0)::NUMERIC(5,2) as average_hours,
        COALESCE(SUM(a.total_hours), 0)::NUMERIC(7,2) as total_hours_worked
      FROM users u
      LEFT JOIN attendance a ON u.id = a.user_id AND a.date BETWEEN $2 AND $3
      WHERE u.manager_id = $1 AND u.is_active = true
      GROUP BY u.id, u.first_name, u.last_name, u.email, u.designation, u.department
      ORDER BY u.first_name, u.last_name
    `;

    const result = await pool.query(query, [managerUserId, startDate, endDate]);

    // Calculate attendance percentage for each team member
    const workingDaysInPeriod = await this.getWorkingDaysCount(startDate, endDate);

    return result.rows.map(member => ({
      ...member,
      working_days_in_period: workingDaysInPeriod,
      attendance_percentage: workingDaysInPeriod > 0
        ? ((parseInt(member.present_days) / workingDaysInPeriod) * 100).toFixed(2)
        : 0
    }));
  }

  // Get departments for filtering
  static async getDepartments() {
    const query = `
      SELECT DISTINCT department
      FROM users
      WHERE department IS NOT NULL AND department != ''
      ORDER BY department
    `;

    const result = await pool.query(query);
    return result.rows.map(row => row.department);
  }

  // Get team members for a manager
  static async getTeamMembers(managerUserId) {
    const query = `
      SELECT id, first_name, last_name, email, designation, department
      FROM users
      WHERE manager_id = $1 AND is_active = true
      ORDER BY first_name, last_name
    `;

    const result = await pool.query(query, [managerUserId]);
    return result.rows;
  }

  // Calculate working days in a period (excluding weekends)
  static async getWorkingDaysCount(startDate, endDate) {
    const query = `
      SELECT COUNT(*) as working_days
      FROM generate_series($1::date, $2::date, '1 day'::interval) as day
      WHERE EXTRACT(DOW FROM day) NOT IN (0, 6)
    `;

    const result = await pool.query(query, [startDate, endDate]);
    return parseInt(result.rows[0].working_days);
  }

  // Get monthly attendance summary
  static async getMonthlyAttendanceSummary(userId, year, month) {
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    const query = `
      SELECT
        EXTRACT(DAY FROM date) as day,
        date,
        check_in_time,
        check_out_time,
        total_hours,
        status,
        notes
      FROM attendance
      WHERE user_id = $1 AND date BETWEEN $2 AND $3
      ORDER BY date
    `;

    const result = await pool.query(query, [userId, startDate, endDate]);
    return result.rows;
  }

  // Get attendance trends (daily averages over time periods)
  static async getAttendanceTrends(userId, startDate, endDate, groupBy = 'week') {
    let dateGrouping;

    switch (groupBy) {
      case 'week':
        dateGrouping = "DATE_TRUNC('week', date)";
        break;
      case 'month':
        dateGrouping = "DATE_TRUNC('month', date)";
        break;
      default:
        dateGrouping = "date";
    }

    const query = `
      SELECT
        ${dateGrouping} as period,
        COUNT(*) as total_days,
        COUNT(CASE WHEN status = 'present' THEN 1 END) as present_days,
        AVG(total_hours)::NUMERIC(5,2) as avg_hours
      FROM attendance
      WHERE user_id = $1 AND date BETWEEN $2 AND $3
      GROUP BY ${dateGrouping}
      ORDER BY period
    `;

    const result = await pool.query(query, [userId, startDate, endDate]);
    return result.rows;
  }

  // Format report data for export
  static formatReportData(reportData, reportType = 'employee') {
    if (reportType === 'employee') {
      return reportData.map(record => ({
        Date: record.date,
        'Check In': record.check_in_time ? new Date(record.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        'Check Out': record.check_out_time ? new Date(record.check_out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        'Total Hours': record.total_hours || '0.00',
        Status: record.status?.charAt(0).toUpperCase() + record.status?.slice(1) || 'N/A',
        Notes: record.notes || ''
      }));
    } else if (reportType === 'team') {
      return reportData.map(record => ({
        Employee: `${record.first_name} ${record.last_name}`,
        Department: record.department || 'N/A',
        Designation: record.designation || 'N/A',
        Date: record.date,
        'Check In': record.check_in_time ? new Date(record.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        'Check Out': record.check_out_time ? new Date(record.check_out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        'Total Hours': record.total_hours || '0.00',
        Status: record.status?.charAt(0).toUpperCase() + record.status?.slice(1) || 'N/A',
        Notes: record.notes || ''
      }));
    }
  }
}

module.exports = AttendanceReports;