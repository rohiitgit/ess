const pool = require('../config/database');

class EmployeeDocument {
  static async create(documentData) {
    const { employeeId, documentType, fileName, originalName, filePath, fileSize, mimeType, description } = documentData;

    const query = `
      INSERT INTO employee_documents (employee_id, document_type, file_name, original_name,
                                    file_path, file_size, mime_type, description)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, employee_id, document_type, file_name, original_name, file_path,
                file_size, mime_type, description, upload_date, created_at, updated_at
    `;

    const values = [employeeId, documentType, fileName, originalName, filePath, fileSize, mimeType, description];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  static async findByEmployeeId(employeeId) {
    const query = `
      SELECT id, employee_id, document_type, file_name, original_name, file_path,
             file_size, mime_type, description, upload_date, created_at, updated_at
      FROM employee_documents
      WHERE employee_id = $1
      ORDER BY upload_date DESC
    `;

    const result = await pool.query(query, [employeeId]);
    return result.rows;
  }

  static async findById(id) {
    const query = `
      SELECT id, employee_id, document_type, file_name, original_name, file_path,
             file_size, mime_type, description, upload_date, created_at, updated_at
      FROM employee_documents
      WHERE id = $1
    `;

    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  static async findByIdAndEmployee(id, employeeId) {
    const query = `
      SELECT id, employee_id, document_type, file_name, original_name, file_path,
             file_size, mime_type, description, upload_date, created_at, updated_at
      FROM employee_documents
      WHERE id = $1 AND employee_id = $2
    `;

    const result = await pool.query(query, [id, employeeId]);
    return result.rows[0];
  }

  static async deleteById(id, employeeId) {
    const query = `DELETE FROM employee_documents WHERE id = $1 AND employee_id = $2`;
    const result = await pool.query(query, [id, employeeId]);
    return result.rowCount > 0;
  }

  static async findByEmployeeAndType(employeeId, documentType) {
    const query = `
      SELECT id, employee_id, document_type, file_name, original_name, file_path,
             file_size, mime_type, description, upload_date, created_at, updated_at
      FROM employee_documents
      WHERE employee_id = $1 AND document_type = $2
      ORDER BY upload_date DESC
    `;

    const result = await pool.query(query, [employeeId, documentType]);
    return result.rows;
  }

  static async updateDescription(id, employeeId, description) {
    const query = `
      UPDATE employee_documents
      SET description = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND employee_id = $3
    `;

    await pool.query(query, [description, id, employeeId]);

    // Return updated document
    return this.findByIdAndEmployee(id, employeeId);
  }
}

module.exports = EmployeeDocument;