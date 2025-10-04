const pool = require('../config/database');

class LeaveBalance {
  static async findByEmployeeAndYear(employeeId, year = null) {
    const currentYear = year || new Date().getFullYear();
    const query = `
      SELECT lb.*, lt.display_name, lt.is_paid, lt.max_days_per_request
      FROM leave_balances lb
      LEFT JOIN leave_types lt ON lb.leave_type = lt.name
      WHERE lb.employee_id = $1 AND lb.year = $2
      ORDER BY lb.leave_type
    `;

    const result = await pool.query(query, [employeeId, currentYear]);
    return result.rows;
  }

  static async findByEmployeeTypeAndYear(employeeId, leaveType, year = null) {
    const currentYear = year || new Date().getFullYear();
    const query = `
      SELECT *
      FROM leave_balances
      WHERE employee_id = $1 AND leave_type = $2 AND year = $3
    `;

    const result = await pool.query(query, [employeeId, leaveType, currentYear]);
    return result.rows[0];
  }

  static async updateAllocation(employeeId, leaveType, year, totalAllocated) {
    const query = `
      INSERT INTO leave_balances (employee_id, leave_type, year, total_allocated)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (employee_id, leave_type, year)
      DO UPDATE SET
        total_allocated = $4,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;

    const result = await pool.query(query, [employeeId, leaveType, year, totalAllocated]);
    return result.rows[0];
  }

  static async initializeForEmployee(employeeId, year = null) {
    const currentYear = year || new Date().getFullYear();
    const query = `
      INSERT INTO leave_balances (employee_id, leave_type, year, total_allocated)
      VALUES
        ($1, 'sick', $2, 12),
        ($1, 'casual', $2, 12),
        ($1, 'annual', $2, 21),
        ($1, 'maternity', $2, 180),
        ($1, 'paternity', $2, 15),
        ($1, 'unpaid', $2, 0)
      ON CONFLICT (employee_id, leave_type, year) DO NOTHING
      RETURNING *
    `;

    const result = await pool.query(query, [employeeId, currentYear]);
    return result.rows;
  }

  static async checkAvailability(employeeId, leaveType, requestedDays, year = null) {
    const currentYear = year || new Date().getFullYear();
    const balance = await this.findByEmployeeTypeAndYear(employeeId, leaveType, currentYear);

    if (!balance) {
      return {
        available: false,
        reason: 'Leave balance not initialized',
        balance: null
      };
    }

    const available = balance.available_days >= requestedDays;
    return {
      available,
      reason: available ? null : 'Insufficient leave balance',
      balance: balance.available_days,
      requested: requestedDays
    };
  }
}

module.exports = LeaveBalance;
