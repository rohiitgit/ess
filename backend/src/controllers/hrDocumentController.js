const { validationResult } = require('express-validator');
const HRDocument = require('../models/HRDocument');
const User = require('../models/User');
const { jsPDF } = require('jspdf');
require('jspdf-autotable');
const fs = require('fs').promises;
const path = require('path');
const { sendSuccess, sendCreated, sendError, sendNotFound } = require('../utils/response');

class HRDocumentController {
  // Template Management (Admin only)
  static async createTemplate(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const { templateName, templateType, templateContent, placeholders } = req.body;
      const createdBy = req.user.id;

      const template = await HRDocument.createTemplate({
        templateName,
        templateType,
        templateContent,
        placeholders: placeholders || [],
        createdBy
      });

      sendCreated(res, 'HR document template created successfully', { template });
    } catch (error) {
      next(error);
    }
  }

  static async getTemplates(req, res, next) {
    try {
      const { isActive } = req.query;
      const templates = await HRDocument.findAllTemplates(isActive !== 'false');

      sendSuccess(res, 'HR document templates retrieved successfully', { templates });
    } catch (error) {
      next(error);
    }
  }

  static async getTemplateById(req, res, next) {
    try {
      const { id } = req.params;
      const template = await HRDocument.findTemplateById(id);

      if (!template) {
        return sendNotFound(res, 'Template not found');
      }

      sendSuccess(res, 'Template retrieved successfully', { template });
    } catch (error) {
      next(error);
    }
  }

  static async updateTemplate(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const { id } = req.params;
      const updateData = req.body;

      const updatedTemplate = await HRDocument.updateTemplate(id, updateData);
      if (!updatedTemplate) {
        return sendNotFound(res, 'Template not found');
      }

      sendSuccess(res, 'Template updated successfully', { template: updatedTemplate });
    } catch (error) {
      next(error);
    }
  }

  static async deleteTemplate(req, res, next) {
    try {
      const { id } = req.params;

      const deletedTemplate = await HRDocument.deleteTemplate(id);
      if (!deletedTemplate) {
        return sendNotFound(res, 'Template not found');
      }

      sendSuccess(res, 'Template deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  // Document Request Management
  static async requestDocument(req, res, next) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return sendError(res, 400, 'Validation failed', errors.array());
      }

      const { templateId, requestReason } = req.body;
      const employeeId = req.user.id;

      // Get employee to find manager
      const employee = await User.findById(employeeId);
      if (!employee || !employee.manager_id) {
        return sendError(res, 400, 'Manager not assigned. Please contact HR.');
      }

      // Verify template exists
      const template = await HRDocument.findTemplateById(templateId);
      if (!template) {
        return sendNotFound(res, 'Document template not found');
      }

      const request = await HRDocument.createRequest({
        employeeId,
        templateId,
        managerId: employee.manager_id,
        requestReason
      });

      sendCreated(res, 'Document request submitted successfully', { request });
    } catch (error) {
      next(error);
    }
  }

  static async getMyRequests(req, res, next) {
    try {
      const employeeId = req.user.id;
      const { page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      const requests = await HRDocument.findRequestsByEmployeeId(employeeId, parseInt(limit), offset);

      sendSuccess(res, 'Document requests retrieved successfully', {
        requests,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getRequestById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      const request = await HRDocument.findRequestById(id);
      if (!request) {
        return sendNotFound(res, 'Document request not found');
      }

      // Check if user can access this request
      if (request.employee_id !== userId && request.manager_id !== userId && userRole !== 'admin') {
        return sendError(res, 403, 'Access denied');
      }

      sendSuccess(res, 'Document request retrieved successfully', { request });
    } catch (error) {
      next(error);
    }
  }

  // Manager/Admin functions
  static async getTeamRequests(req, res, next) {
    try {
      const { role, id: managerId } = req.user;
      const { status = 'all', page = 1, limit = 50, department, templateType, startDate, endDate } = req.query;

      if (role !== 'manager' && role !== 'admin') {
        return sendError(res, 403, 'Access denied. Manager or Admin role required.');
      }

      const offset = (page - 1) * limit;
      let requests;

      if (role === 'admin') {
        // Admin can see all requests with advanced filtering
        const filters = { status, department, templateType, startDate, endDate };
        requests = await HRDocument.findAllRequests(filters, parseInt(limit), offset);
      } else {
        // Manager can only see their team's requests
        requests = await HRDocument.findRequestsByManagerId(managerId, status, parseInt(limit), offset);
      }

      sendSuccess(res, 'Team document requests retrieved successfully', {
        requests,
        pagination: { page: parseInt(page), limit: parseInt(limit) }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateRequestStatus(req, res, next) {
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

      let updatedRequest;

      // Admin can override manager restrictions
      if (role === 'admin') {
        updatedRequest = await HRDocument.adminUpdateRequestStatus(id, status, managerComments);
      } else {
        updatedRequest = await HRDocument.updateRequestStatus(id, managerId, status, managerComments);
      }

      if (!updatedRequest) {
        return sendNotFound(res, 'Document request not found or already processed');
      }

      // If approved, trigger document generation
      if (status === 'approved') {
        try {
          await HRDocumentController.generateDocument(id);
        } catch (genError) {
          console.error('Document generation failed:', genError);
          // Don't fail the approval, just log the error
        }
      }

      sendSuccess(res, `Document request ${status} successfully`, { request: updatedRequest });
    } catch (error) {
      next(error);
    }
  }

  static async cancelRequest(req, res, next) {
    try {
      const { id } = req.params;
      const employeeId = req.user.id;

      const cancelledRequest = await HRDocument.cancelRequest(id, employeeId);
      if (!cancelledRequest) {
        return sendNotFound(res, 'Document request not found or cannot be cancelled');
      }

      sendSuccess(res, 'Document request cancelled successfully', { request: cancelledRequest });
    } catch (error) {
      next(error);
    }
  }

  // Document Generation
  static async generateDocument(requestId) {
    try {
      // Get full request details
      const request = await HRDocument.findRequestById(requestId);
      if (!request) {
        throw new Error('Request not found');
      }

      // Get employee data
      const employeeData = await HRDocument.getEmployeeDataForTemplate(request.employee_id);
      if (!employeeData) {
        throw new Error('Employee data not found');
      }

      // Parse placeholders and template content
      const placeholders = JSON.parse(request.placeholders || '[]');
      let content = request.template_content;

      // Get manager data if available
      let managerData = null;
      if (employeeData.manager_id) {
        managerData = await HRDocument.getEmployeeDataForTemplate(employeeData.manager_id);
      }

      // Replace placeholders with actual data
      const replacements = {
        '{EMPLOYEE_NAME}': `${employeeData.first_name} ${employeeData.last_name}`,
        '{FIRST_NAME}': employeeData.first_name,
        '{LAST_NAME}': employeeData.last_name,
        '{EMAIL}': employeeData.email,
        '{DEPARTMENT}': employeeData.department || 'N/A',
        '{DESIGNATION}': employeeData.designation || 'N/A',
        '{DATE_JOINED}': employeeData.date_joined ? new Date(employeeData.date_joined).toLocaleDateString() : 'N/A',
        '{CURRENT_DATE}': new Date().toLocaleDateString(),
        '{EMPLOYEE_ID}': employeeData.id.toString(),
        '{MANAGER_NAME}': managerData ? `${managerData.first_name} ${managerData.last_name}` : 'N/A',
        '{MANAGER_DESIGNATION}': managerData ? managerData.designation || 'N/A' : 'N/A',
        '{MANAGER_EMAIL}': managerData ? managerData.email : 'N/A',
        '{COMPANY_NAME}': process.env.COMPANY_NAME || 'ESS Portal Company',
        '{AUTHORIZED_SIGNATORY}': process.env.HR_SIGNATORY || 'HR Manager',
        '{EMPLOYEE_ADDRESS}': 'As per company records', // This could be enhanced with actual address data
        '{LAST_WORKING_DAY}': new Date().toLocaleDateString(), // For relieving letters - could be dynamic
      };

      // Replace all placeholders in content
      Object.keys(replacements).forEach(placeholder => {
        content = content.replace(new RegExp(placeholder, 'g'), replacements[placeholder]);
      });

      // Generate PDF
      const pdfBuffer = await HRDocumentController.createPDF(content, request.template_name);

      // Ensure documents directory exists
      const documentsDir = path.join(process.cwd(), 'uploads', 'hr_documents');
      await fs.mkdir(documentsDir, { recursive: true });

      // Save PDF file
      const fileName = `${request.template_type}_${employeeData.id}_${Date.now()}.pdf`;
      const filePath = path.join(documentsDir, fileName);
      const relativePath = path.join('hr_documents', fileName);

      await fs.writeFile(filePath, pdfBuffer);

      // Update request with file path
      await HRDocument.updateGeneratedFilePath(requestId, relativePath);

      return relativePath;
    } catch (error) {
      console.error('Document generation error:', error);
      throw error;
    }
  }

  static async createPDF(content, title) {
    const doc = new jsPDF();

    // Company header
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    const companyName = process.env.COMPANY_NAME || 'ESS Portal Company';
    const companyWidth = doc.getTextWidth(companyName);
    doc.text(companyName, (210 - companyWidth) / 2, 20); // Center the company name

    // Document title
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    const titleWidth = doc.getTextWidth(title);
    doc.text(title, (210 - titleWidth) / 2, 35); // Center the title

    // Add a line under the title
    doc.setLineWidth(0.5);
    doc.line(20, 40, 190, 40);

    // Add content with better formatting
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');

    // Split content into paragraphs and format them
    const paragraphs = content.split('\n\n');
    let yPosition = 55;

    paragraphs.forEach((paragraph, index) => {
      if (paragraph.trim()) {
        const lines = doc.splitTextToSize(paragraph.trim(), 170);

        // Check if we need a new page
        if (yPosition + (lines.length * 5) > 260) {
          doc.addPage();
          yPosition = 20;
        }

        doc.text(lines, 20, yPosition);
        yPosition += lines.length * 5 + 8; // Add some spacing between paragraphs
      }
    });

    // Add footer to all pages
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);

      // Footer line
      doc.setLineWidth(0.3);
      doc.line(20, 275, 190, 275);

      // Footer text
      doc.setFontSize(9);
      doc.setFont(undefined, 'normal');
      doc.text(`Generated by ${companyName} ESS Portal on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 20, 282);
      doc.text(`Page ${i} of ${pageCount}`, 150, 282);

      // Add confidentiality notice on first page
      if (i === 1) {
        doc.setFontSize(8);
        doc.text('This is a computer-generated document and does not require a physical signature.', 20, 290);
      }
    }

    return Buffer.from(doc.output('arraybuffer'));
  }

  static async downloadDocument(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const userRole = req.user.role;

      const request = await HRDocument.findRequestById(id);
      if (!request) {
        return sendNotFound(res, 'Document request not found');
      }

      // Check if user can access this document
      if (request.employee_id !== userId && request.manager_id !== userId && userRole !== 'admin') {
        return sendError(res, 403, 'Access denied');
      }

      if (request.status !== 'generated' || !request.generated_file_path) {
        return sendError(res, 400, 'Document not yet generated');
      }

      const filePath = path.join(process.cwd(), 'uploads', request.generated_file_path);

      try {
        await fs.access(filePath);
        res.download(filePath, `${request.template_name}.pdf`);
      } catch (fileError) {
        return sendNotFound(res, 'Document file not found');
      }
    } catch (error) {
      next(error);
    }
  }

  // Statistics
  static async getRequestStats(req, res, next) {
    try {
      const { role, id: managerId } = req.user;
      let stats;

      if (role === 'admin') {
        // Admin gets comprehensive system-wide statistics
        const statusStats = await HRDocument.getRequestStats();

        // Transform stats into a more useful format for admin dashboard
        const transformedStats = {
          total_requests: statusStats.reduce((sum, stat) => sum + parseInt(stat.count), 0),
          pending: statusStats.find(s => s.status === 'pending')?.count || 0,
          approved: statusStats.find(s => s.status === 'approved')?.count || 0,
          rejected: statusStats.find(s => s.status === 'rejected')?.count || 0,
          generated: statusStats.find(s => s.status === 'generated')?.count || 0,
          cancelled: statusStats.find(s => s.status === 'cancelled')?.count || 0
        };

        stats = transformedStats;
      } else if (role === 'manager') {
        stats = await HRDocument.getRequestStats(managerId);
      } else {
        return sendError(res, 403, 'Access denied');
      }

      sendSuccess(res, 'Request statistics retrieved successfully', { stats });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = HRDocumentController;