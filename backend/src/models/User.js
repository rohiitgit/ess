const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class User {
  static async findByEmail(email) {
    const query = `
      SELECT id, email, password_hash, role, first_name, last_name,
             department, designation, manager_id, date_joined, is_active,
             profile_photo_path, created_at, updated_at
      FROM users
      WHERE email = $1 AND is_active = true
    `;

    const result = await pool.query(query, [email]);
    return result.rows[0];
  }

  static async findById(id) {
    const query = `
      SELECT id, email, role, first_name, last_name, department,
             designation, manager_id, date_joined, is_active,
             profile_photo_path, created_at, updated_at
      FROM users
      WHERE id = $1 AND is_active = true
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async create(userData) {
    const { email, password, firstName, lastName, role, department, designation, managerId } = userData;

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const query = `
      INSERT INTO users (email, password_hash, first_name, last_name, role,
                        department, designation, manager_id)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, email, role, first_name, last_name, department,
                designation, manager_id, date_joined, is_active, created_at
    `;

    const values = [email, passwordHash, firstName, lastName, role, department, designation, managerId];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async updateById(id, updateData) {
    const allowedFields = ['first_name', 'last_name', 'department', 'designation', 'profile_photo_path'];
    const updateFields = [];
    const values = [];
    // Build dynamic update query
    Object.keys(updateData).forEach((key, index) => {
      if (allowedFields.includes(key)) {
        updateFields.push(`${key} = $${values.length + 1}`);
        values.push(updateData[key]);
      }
    });

    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE users
      SET ${updateFields.join(', ')}
      WHERE id = $${values.length} AND is_active = true
    `;

    await pool.query(query, values);

    // Get the updated user
    const selectQuery = `SELECT id, email, role, first_name, last_name, department,
                        designation, manager_id, date_joined, is_active,
                        profile_photo_path, updated_at
                        FROM users WHERE id = $1`;
    const selectResult = await pool.query(selectQuery, [id]);
    return selectResult.rows[0];
  }

  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  static async updatePassword(id, newPassword) {
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);

    const query = `
      UPDATE users
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND is_active = true
    `;

    await pool.query(query, [passwordHash, id]);
    return { id };
  }

  static async getTeamMembers(managerId) {
    const query = `
      SELECT id, email, first_name, last_name, department, designation,
             date_joined, is_active
      FROM users
      WHERE manager_id = $1 AND is_active = true
      ORDER BY first_name, last_name
    `;

    const result = await pool.query(query, [managerId]);
    return result.rows;
  }

  static async findAll() {
    const query = `
      SELECT id, email, role, first_name, last_name, department,
             designation, manager_id, date_joined, is_active,
             profile_photo_path, created_at, updated_at
      FROM users
      WHERE is_active = true
      ORDER BY role DESC, first_name, last_name
    `;

    const result = await pool.query(query);
    return result.rows;
  }

  static async updateManager(userId, managerId) {
    const query = `
      UPDATE users
      SET manager_id = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND is_active = true
      RETURNING id, email, role, first_name, last_name, department,
                designation, manager_id, updated_at
    `;

    const result = await pool.query(query, [managerId, userId]);
    return result.rows[0];
  }
}

module.exports = User;