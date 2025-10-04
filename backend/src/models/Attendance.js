const pool = require('../config/database');

class Attendance {
  static async checkIn(userId) {
    const today = new Date().toISOString().split('T')[0];

    // Check if user already checked in today
    const existingRecord = await this.findByUserAndDate(userId, today);
    if (existingRecord && existingRecord.check_in_time) {
      throw new Error('You have already checked in today');
    }

    const checkInTime = new Date();
    const query = `
      INSERT INTO attendance (user_id, date, check_in_time, status)
      VALUES ($1, $2, $3, 'present')
      ON CONFLICT (user_id, date)
      DO UPDATE SET
        check_in_time = $3,
        status = 'present',
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, user_id, date, check_in_time, check_out_time, total_hours, status, created_at, updated_at
    `;

    const result = await pool.query(query, [userId, today, checkInTime]);
    return result.rows[0];
  }

  static async checkOut(userId) {
    const today = new Date().toISOString().split('T')[0];

    // Find today's attendance record
    const existingRecord = await this.findByUserAndDate(userId, today);
    if (!existingRecord || !existingRecord.check_in_time) {
      throw new Error('You must check in first before checking out');
    }

    if (existingRecord.check_out_time) {
      throw new Error('You have already checked out today');
    }

    const checkOutTime = new Date();
    const checkInTime = new Date(existingRecord.check_in_time);
    const totalHours = (checkOutTime - checkInTime) / (1000 * 60 * 60); // Convert to hours

    // Determine status based on total hours
    let status = 'present';
    if (totalHours < 4) {
      status = 'partial';
    } else if (totalHours >= 8) {
      status = 'present';
    } else if (totalHours >= 6) {
      status = 'present';
    }

    const query = `
      UPDATE attendance
      SET check_out_time = $1, total_hours = $2, status = $3, updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $4 AND date = $5
      RETURNING id, user_id, date, check_in_time, check_out_time, total_hours, status, created_at, updated_at
    `;

    const result = await pool.query(query, [checkOutTime, totalHours.toFixed(2), status, userId, today]);
    return result.rows[0];
  }

  static async findByUserAndDate(userId, date) {
    const query = `
      SELECT id, user_id, date, check_in_time, check_out_time, total_hours, status, notes, created_at, updated_at
      FROM attendance
      WHERE user_id = $1 AND date = $2
    `;

    const result = await pool.query(query, [userId, date]);
    return result.rows[0];
  }

  static async getTodayAttendance(userId) {
    const today = new Date().toISOString().split('T')[0];
    return this.findByUserAndDate(userId, today);
  }

  static async getUserAttendanceHistory(userId, limit = 30, offset = 0) {
    const query = `
      SELECT id, user_id, date, check_in_time, check_out_time, total_hours, status, notes, created_at, updated_at
      FROM attendance
      WHERE user_id = $1
      ORDER BY date DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [userId, limit, offset]);
    return result.rows;
  }

  static async getUserAttendanceByDateRange(userId, startDate, endDate) {
    const query = `
      SELECT id, user_id, date, check_in_time, check_out_time, total_hours, status, notes, created_at, updated_at
      FROM attendance
      WHERE user_id = $1 AND date BETWEEN $2 AND $3
      ORDER BY date DESC
    `;

    const result = await pool.query(query, [userId, startDate, endDate]);
    return result.rows;
  }

  static async getTeamAttendance(managerUserId, date = null) {
    const targetDate = date || new Date().toISOString().split('T')[0];

    const query = `
      SELECT
        a.id, a.user_id, a.date, a.check_in_time, a.check_out_time, a.total_hours, a.status, a.notes,
        u.first_name, u.last_name, u.email, u.designation
      FROM attendance a
      INNER JOIN users u ON a.user_id = u.id
      WHERE u.manager_id = $1 AND a.date = $2 AND u.is_active = true
      ORDER BY u.first_name, u.last_name
    `;

    const result = await pool.query(query, [managerUserId, targetDate]);
    return result.rows;
  }

  static async getAttendanceStats(userId, startDate, endDate) {
    const query = `
      SELECT
        COUNT(*) as total_days,
        COUNT(CASE WHEN status = 'present' THEN 1 END) as present_days,
        COUNT(CASE WHEN status = 'absent' THEN 1 END) as absent_days,
        COUNT(CASE WHEN status = 'partial' THEN 1 END) as partial_days,
        COUNT(CASE WHEN status = 'late' THEN 1 END) as late_days,
        COALESCE(AVG(total_hours), 0) as average_hours,
        COALESCE(SUM(total_hours), 0) as total_hours_worked
      FROM attendance
      WHERE user_id = $1 AND date BETWEEN $2 AND $3
    `;

    const result = await pool.query(query, [userId, startDate, endDate]);
    return result.rows[0];
  }

  static async updateAttendanceNotes(attendanceId, userId, notes) {
    const query = `
      UPDATE attendance
      SET notes = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND user_id = $3
      RETURNING id, user_id, date, check_in_time, check_out_time, total_hours, status, notes, created_at, updated_at
    `;

    const result = await pool.query(query, [notes, attendanceId, userId]);
    return result.rows[0];
  }

  static async getAttendanceSummary(userId, year, month) {
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]; // Last day of month

    const query = `
      SELECT
        date,
        check_in_time,
        check_out_time,
        total_hours,
        status
      FROM attendance
      WHERE user_id = $1 AND date BETWEEN $2 AND $3
      ORDER BY date
    `;

    const result = await pool.query(query, [userId, startDate, endDate]);
    return result.rows;
  }

  static async markAbsent(userId, date, reason = null) {
    const query = `
      INSERT INTO attendance (user_id, date, status, notes)
      VALUES ($1, $2, 'absent', $3)
      ON CONFLICT (user_id, date)
      DO UPDATE SET
        status = 'absent',
        notes = $3,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, user_id, date, check_in_time, check_out_time, total_hours, status, notes, created_at, updated_at
    `;

    const result = await pool.query(query, [userId, date, reason]);
    return result.rows[0];
  }
}

module.exports = Attendance;