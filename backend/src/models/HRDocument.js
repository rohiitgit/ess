const pool = require('../config/database');

class HRDocument {
  // HR Document Templates
  static async createTemplate(templateData) {
    const { templateName, templateType, templateContent, placeholders, createdBy } = templateData;

    const query = `
      INSERT INTO hr_document_templates (template_name, template_type, template_content, placeholders, created_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, template_name, template_type, template_content, placeholders, is_active, created_by, created_at
    `;

    const values = [templateName, templateType, templateContent, JSON.stringify(placeholders), createdBy];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findTemplateById(id) {
    const query = `
      SELECT
        t.id, t.template_name, t.template_type, t.template_content, t.placeholders,
        t.is_active, t.created_at, t.updated_at,
        u.first_name as created_by_first_name, u.last_name as created_by_last_name
      FROM hr_document_templates t
      LEFT JOIN users u ON t.created_by = u.id
      WHERE t.id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findAllTemplates(isActive = true) {
    let whereClause = '';
    const params = [];

    if (isActive !== null) {
      whereClause = 'WHERE t.is_active = $1';
      params.push(isActive);
    }

    const query = `
      SELECT
        t.id, t.template_name, t.template_type, t.template_content, t.placeholders,
        t.is_active, t.created_at, t.updated_at,
        u.first_name as created_by_first_name, u.last_name as created_by_last_name
      FROM hr_document_templates t
      LEFT JOIN users u ON t.created_by = u.id
      ${whereClause}
      ORDER BY t.template_type, t.template_name
    `;

    const result = await pool.query(query, params);
    return result.rows;
  }

  static async updateTemplate(id, updateData) {
    const allowedFields = ['template_name', 'template_type', 'template_content', 'placeholders', 'is_active'];
    const updateFields = [];
    const values = [];

    Object.keys(updateData).forEach((key, index) => {
      if (allowedFields.includes(key)) {
        updateFields.push(`${key} = $${values.length + 1}`);
        if (key === 'placeholders') {
          values.push(JSON.stringify(updateData[key]));
        } else {
          values.push(updateData[key]);
        }
      }
    });

    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const query = `
      UPDATE hr_document_templates
      SET ${updateFields.join(', ')}
      WHERE id = $${values.length}
      RETURNING id, template_name, template_type, template_content, placeholders, is_active, updated_at
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async deleteTemplate(id) {
    const query = `
      UPDATE hr_document_templates
      SET is_active = false, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  // HR Document Requests
  static async createRequest(requestData) {
    const { employeeId, templateId, managerId, requestReason } = requestData;

    const query = `
      INSERT INTO hr_document_requests (employee_id, template_id, manager_id, request_reason)
      VALUES ($1, $2, $3, $4)
      RETURNING id, employee_id, template_id, manager_id, status, request_reason, requested_at, created_at
    `;

    const values = [employeeId, templateId, managerId, requestReason];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findRequestById(id) {
    const query = `
      SELECT
        dr.id, dr.employee_id, dr.template_id, dr.manager_id, dr.status,
        dr.request_reason, dr.manager_comments, dr.generated_file_path,
        dr.requested_at, dr.approved_at, dr.generated_at,
        e.first_name as employee_first_name, e.last_name as employee_last_name, e.email as employee_email,
        e.department, e.designation, e.date_joined,
        m.first_name as manager_first_name, m.last_name as manager_last_name,
        t.template_name, t.template_type, t.template_content, t.placeholders
      FROM hr_document_requests dr
      INNER JOIN users e ON dr.employee_id = e.id
      LEFT JOIN users m ON dr.manager_id = m.id
      INNER JOIN hr_document_templates t ON dr.template_id = t.id
      WHERE dr.id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findRequestsByEmployeeId(employeeId, limit = 20, offset = 0) {
    const query = `
      SELECT
        dr.id, dr.employee_id, dr.template_id, dr.manager_id, dr.status,
        dr.request_reason, dr.manager_comments, dr.generated_file_path,
        dr.requested_at, dr.approved_at, dr.generated_at,
        m.first_name as manager_first_name, m.last_name as manager_last_name,
        t.template_name, t.template_type
      FROM hr_document_requests dr
      LEFT JOIN users m ON dr.manager_id = m.id
      INNER JOIN hr_document_templates t ON dr.template_id = t.id
      WHERE dr.employee_id = $1
      ORDER BY dr.requested_at DESC
      LIMIT $2 OFFSET $3
    `;

    const result = await pool.query(query, [employeeId, limit, offset]);
    return result.rows;
  }

  static async findRequestsByManagerId(managerId, status = null, limit = 50, offset = 0) {
    let whereClause = 'WHERE dr.manager_id = $1';
    const params = [managerId];
    let paramIndex = 2;

    if (status && status !== 'all') {
      whereClause += ` AND dr.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    const query = `
      SELECT
        dr.id, dr.employee_id, dr.template_id, dr.manager_id, dr.status,
        dr.request_reason, dr.manager_comments, dr.generated_file_path,
        dr.requested_at, dr.approved_at, dr.generated_at,
        e.first_name as employee_first_name, e.last_name as employee_last_name,
        e.email as employee_email, e.department, e.designation,
        t.template_name, t.template_type
      FROM hr_document_requests dr
      INNER JOIN users e ON dr.employee_id = e.id
      INNER JOIN hr_document_templates t ON dr.template_id = t.id
      ${whereClause}
      ORDER BY dr.requested_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async updateRequestStatus(id, managerId, status, managerComments = null) {
    let query, values;

    if (status === 'approved') {
      query = `
        UPDATE hr_document_requests
        SET status = $1, manager_comments = $2, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = $3 AND manager_id = $4 AND status = 'pending'
        RETURNING id, employee_id, template_id, manager_id, status, manager_comments, approved_at
      `;
      values = [status, managerComments, id, managerId];
    } else {
      query = `
        UPDATE hr_document_requests
        SET status = $1, manager_comments = $2, updated_at = CURRENT_TIMESTAMP
        WHERE id = $3 AND manager_id = $4 AND status = 'pending'
        RETURNING id, employee_id, template_id, manager_id, status, manager_comments
      `;
      values = [status, managerComments, id, managerId];
    }

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Admin-specific method to override manager restrictions
  static async adminUpdateRequestStatus(id, status, adminComments = null) {
    let query, values;

    if (status === 'approved') {
      query = `
        UPDATE hr_document_requests
        SET status = $1, manager_comments = $2, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
        WHERE id = $3 AND status = 'pending'
        RETURNING id, employee_id, template_id, manager_id, status, manager_comments, approved_at
      `;
      values = [status, adminComments, id];
    } else {
      query = `
        UPDATE hr_document_requests
        SET status = $1, manager_comments = $2, updated_at = CURRENT_TIMESTAMP
        WHERE id = $3 AND status = 'pending'
        RETURNING id, employee_id, template_id, manager_id, status, manager_comments
      `;
      values = [status, adminComments, id];
    }

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Admin method to get all requests with advanced filtering
  static async findAllRequests(filters = {}, limit = 50, offset = 0) {
    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (filters.status && filters.status !== 'all') {
      whereClause += ` AND dr.status = $${paramIndex}`;
      params.push(filters.status);
      paramIndex++;
    }

    if (filters.department) {
      whereClause += ` AND e.department ILIKE $${paramIndex}`;
      params.push(`%${filters.department}%`);
      paramIndex++;
    }

    if (filters.templateType) {
      whereClause += ` AND t.template_type = $${paramIndex}`;
      params.push(filters.templateType);
      paramIndex++;
    }

    if (filters.startDate) {
      whereClause += ` AND dr.requested_at >= $${paramIndex}`;
      params.push(filters.startDate);
      paramIndex++;
    }

    if (filters.endDate) {
      whereClause += ` AND dr.requested_at <= $${paramIndex}`;
      params.push(filters.endDate);
      paramIndex++;
    }

    const query = `
      SELECT
        dr.id, dr.employee_id, dr.template_id, dr.manager_id, dr.status,
        dr.request_reason, dr.manager_comments, dr.generated_file_path,
        dr.requested_at, dr.approved_at, dr.generated_at,
        e.first_name as employee_first_name, e.last_name as employee_last_name,
        e.email as employee_email, e.department, e.designation,
        m.first_name as manager_first_name, m.last_name as manager_last_name,
        t.template_name, t.template_type
      FROM hr_document_requests dr
      INNER JOIN users e ON dr.employee_id = e.id
      LEFT JOIN users m ON dr.manager_id = m.id
      INNER JOIN hr_document_templates t ON dr.template_id = t.id
      ${whereClause}
      ORDER BY dr.requested_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;

    params.push(limit, offset);
    const result = await pool.query(query, params);
    return result.rows;
  }

  static async updateGeneratedFilePath(id, filePath) {
    const query = `
      UPDATE hr_document_requests
      SET generated_file_path = $1, status = 'generated', generated_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, employee_id, template_id, status, generated_file_path, generated_at
    `;

    const result = await pool.query(query, [filePath, id]);
    return result.rows[0];
  }

  static async cancelRequest(id, employeeId) {
    const query = `
      UPDATE hr_document_requests
      SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND employee_id = $2 AND status = 'pending'
      RETURNING id, employee_id, template_id, status
    `;

    const result = await pool.query(query, [id, employeeId]);
    return result.rows[0];
  }

  // Utility methods
  static async getEmployeeDataForTemplate(employeeId) {
    const query = `
      SELECT
        id, email, first_name, last_name, role, department, designation,
        date_joined, created_at
      FROM users
      WHERE id = $1 AND is_active = true
    `;

    const result = await pool.query(query, [employeeId]);
    return result.rows[0];
  }

  static async getRequestStats(managerId = null) {
    let whereClause = '';
    const params = [];

    if (managerId) {
      whereClause = 'WHERE manager_id = $1';
      params.push(managerId);
    }

    const query = `
      SELECT
        status,
        COUNT(*) as count
      FROM hr_document_requests
      ${whereClause}
      GROUP BY status
      ORDER BY status
    `;

    const result = await pool.query(query, params);
    return result.rows;
  }
}

module.exports = HRDocument;