const EmployeeDocument = require('../models/EmployeeDocument');
const { sendSuccess, sendError, sendNotFound, sendValidationError } = require('../utils/response');
const path = require('path');
const fs = require('fs').promises;

class DocumentsController {
  async getUserDocuments(req, res) {
    try {
      const documents = await EmployeeDocument.findByEmployeeId(req.user.id);

      return sendSuccess(res, 'Documents retrieved successfully', {
        documents,
        count: documents.length
      });
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve documents');
    }
  }

  async uploadDocument(req, res) {
    try {
      if (!req.file) {
        return sendError(res, 400, 'No file uploaded');
      }

      const { documentType, description } = req.body;

      // Check if document type already exists (optional - remove if multiple files of same type allowed)
      const existingDocuments = await EmployeeDocument.findByEmployeeAndType(req.user.id, documentType);
      if (existingDocuments.length > 0) {
        // Delete old document file
        const oldDocument = existingDocuments[0];
        try {
          await fs.unlink(oldDocument.file_path);
        } catch (error) {
          // Old document file not found or could not be deleted, continue
        }

        // Delete from database
        await EmployeeDocument.deleteById(oldDocument.id, req.user.id);
      }

      const documentData = {
        employeeId: req.user.id,
        documentType,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        description: description || null
      };

      const newDocument = await EmployeeDocument.create(documentData);

      return sendSuccess(res, 'Document uploaded successfully', newDocument);
    } catch (error) {
      // Clean up uploaded file on error
      if (req.file) {
        try {
          await fs.unlink(req.file.path);
        } catch (unlinkError) {
          // Failed to cleanup uploaded file
        }
      }

      return sendError(res, 500, 'Failed to upload document');
    }
  }

  async getDocument(req, res) {
    try {
      const { documentId } = req.params;
      const document = await EmployeeDocument.findByIdAndEmployee(documentId, req.user.id);

      if (!document) {
        return sendNotFound(res, 'Document not found');
      }

      return sendSuccess(res, 'Document retrieved successfully', document);
    } catch (error) {
      return sendError(res, 500, 'Failed to retrieve document');
    }
  }

  async deleteDocument(req, res) {
    try {
      const { documentId } = req.params;
      const document = await EmployeeDocument.findByIdAndEmployee(documentId, req.user.id);

      if (!document) {
        return sendNotFound(res, 'Document not found');
      }

      // Delete file from filesystem
      try {
        await fs.unlink(document.file_path);
      } catch (error) {
        // Document file not found or could not be deleted, continue
      }

      // Delete from database
      const deleted = await EmployeeDocument.deleteById(documentId, req.user.id);

      if (!deleted) {
        return sendError(res, 400, 'Failed to delete document');
      }

      return sendSuccess(res, 'Document deleted successfully');
    } catch (error) {
      return sendError(res, 500, 'Failed to delete document');
    }
  }

  async downloadDocument(req, res) {
    try {
      const { documentId } = req.params;
      const document = await EmployeeDocument.findByIdAndEmployee(documentId, req.user.id);

      if (!document) {
        return sendNotFound(res, 'Document not found');
      }

      // Check if file exists
      try {
        await fs.access(document.file_path);
      } catch (error) {
        return sendNotFound(res, 'Document file not found on server');
      }

      // Set appropriate headers
      res.setHeader('Content-Disposition', `attachment; filename="${document.original_name}"`);
      res.setHeader('Content-Type', document.mime_type);

      // Send file
      return res.sendFile(path.resolve(document.file_path));
    } catch (error) {
      return sendError(res, 500, 'Failed to download document');
    }
  }
}

module.exports = new DocumentsController();