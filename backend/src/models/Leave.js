const pool = require('../config/database');

class Leave {
  static async create(leaveData) {
    const { employeeId, managerId, leaveType, startDate, endDate, totalDays, reason } = leaveData;

    const query = `
      INSERT INTO leave_requests (employee_id, manager_id, leave_type, start_date, end_date, total_days, reason)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, employee_id, manager_id, leave_type, start_date, end_date, total_days, reason, status, applied_at, created_at
    `;

    const values = [employeeId, managerId, leaveType, startDate, endDate, totalDays, reason];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT
        lr.id, lr.employee_id, lr.manager_id, lr.leave_type, lr.start_date, lr.end_date,
        lr.total_days, lr.reason, lr.status, lr.manager_comments, lr.applied_at, lr.reviewed_at,
        e.first_name as employee_first_name, e.last_name as employee_last_name, e.email as employee_email,
        m.first_name as manager_first_name, m.last_name as manager_last_name
      FROM leave_requests lr
      INNER JOIN users e ON lr.employee_id = e.id
      LEFT JOIN users m ON lr.manager_id = m.id
      WHERE lr.id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByEmployeeId(employeeId, limit = 20, offset = 0) {
    const query = `
      SELECT
        lr.id, lr.employee_id, lr.manager_id, lr.leave_type, lr.start_date, lr.end_date,
        lr.total_days, lr.reason, lr.status, lr.manager_comments, lr.applied_at, lr.reviewed_at,
        m.first_name as manager_first_name, m.last_name as manager_last_name
      FROM leave_requests lr
      LEFT JOIN users m ON lr.manager_id = m.id
      WHERE lr.employee_id = $1
      ORDER BY lr.applied_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [employeeId, limit, offset]);
    return result.rows;
  }

  static async findByManagerId(managerId, status = null, limit = 50, offset = 0) {
    let whereClause = 'WHERE lr.manager_id = $1';
    const params = [managerId];
    let paramIndex = 2;

    if (status && status !== 'all') {
      whereClause += ` AND lr.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    const query = `
      SELECT
        lr.id, lr.employee_id, lr.manager_id, lr.leave_type, lr.start_date, lr.end_date,
        lr.total_days, lr.reason, lr.status, lr.manager_comments, lr.applied_at, lr.reviewed_at,
        e.first_name as employee_first_name, e.last_name as employee_last_name, e.email as employee_email, e.department
      FROM leave_requests lr
      INNER JOIN users e ON lr.employee_id = e.id
      ${whereClause}
      ORDER BY lr.applied_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async updateStatus(id, managerId, status, managerComments = null) {
    const query = `
      UPDATE leave_requests
      SET status = $1, manager_comments = $2, reviewed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $3 AND manager_id = $4 AND status = 'pending'
      RETURNING id, employee_id, manager_id, leave_type, start_date, end_date, total_days, reason, status, manager_comments, applied_at, reviewed_at
    `;

    const result = await pool.query(query, [status, managerComments, id, managerId]);
    return result.rows[0];
  }

  static async cancelRequest(id, employeeId) {
    const query = `
      UPDATE leave_requests
      SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND employee_id = $2 AND status = 'pending'
      RETURNING id, employee_id, manager_id, leave_type, start_date, end_date, total_days, reason, status, applied_at
    `;

    const result = await pool.query(query, [id, employeeId]);
    return result.rows[0];
  }

  static async getLeaveStats(employeeId, year = null) {
    const currentYear = year || new Date().getFullYear();
    const startDate = `${currentYear}-01-01`;
    const endDate = `${currentYear}-12-31`;

    const query = `
      SELECT
        leave_type,
        COUNT(*) as total_requests,
        SUM(CASE WHEN status = 'approved' THEN total_days ELSE 0 END) as approved_days,
        SUM(CASE WHEN status = 'pending' THEN total_days ELSE 0 END) as pending_days,
        SUM(CASE WHEN status = 'rejected' THEN total_days ELSE 0 END) as rejected_days
      FROM leave_requests
      WHERE employee_id = $1 AND start_date BETWEEN $2 AND $3
      GROUP BY leave_type
      ORDER BY leave_type
    `;

    const result = await pool.query(query, [employeeId, startDate, endDate]);
    return result.rows;
  }

  static async checkDateConflict(employeeId, startDate, endDate, excludeId = null) {
    let query = `
      SELECT id, start_date, end_date, status
      FROM leave_requests
      WHERE employee_id = $1
        AND status IN ('pending', 'approved')
        AND (
          (start_date <= $2 AND end_date >= $2) OR
          (start_date <= $3 AND end_date >= $3) OR
          (start_date >= $2 AND end_date <= $3)
        )
    `;

    const params = [employeeId, startDate, endDate];

    if (excludeId) {
      query += ' AND id != $4';
      params.push(excludeId);
    }

    const result = await pool.query(query, params);
    return result.rows;
  }

  static async getManagerTeamLeaveCalendar(managerId, startDate, endDate) {
    const query = `
      SELECT
        lr.id, lr.employee_id, lr.leave_type, lr.start_date, lr.end_date, lr.total_days, lr.status,
        e.first_name, e.last_name, e.department
      FROM leave_requests lr
      INNER JOIN users e ON lr.employee_id = e.id
      WHERE lr.manager_id = $1
        AND lr.status = 'approved'
        AND lr.start_date <= $3
        AND lr.end_date >= $2
      ORDER BY lr.start_date, e.first_name, e.last_name
    `;

    const result = await pool.query(query, [managerId, startDate, endDate]);
    return result.rows;
  }
}

module.exports = Leave;