const express = require('express');
const { body } = require('express-validator');
const { handleValidationErrors } = require('../utils/validation');
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

const router = express.Router();

// Import documents controller
const documentsController = require('../controllers/documentsController');

// Configure multer for document uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(process.env.UPLOAD_PATH || './uploads', 'documents');
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const userId = req.user?.id || 'unknown';
    cb(null, `${userId}-${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'jpg,jpeg,png,pdf,doc,docx').split(',');
  const fileExtension = path.extname(file.originalname).toLowerCase().substring(1);

  if (allowedTypes.includes(fileExtension)) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${fileExtension} not allowed. Allowed types: ${allowedTypes.join(', ')}`), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5242880, // 5MB default
  },
  fileFilter: fileFilter
});

// Document upload validation
const documentUploadValidation = [
  body('documentType')
    .isIn(['aadhaar', 'pan', 'passport', 'driving_license', 'resume', 'educational_certificate', 'experience_letter'])
    .withMessage('Invalid document type'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
];

// Document routes
router.get('/', authenticateToken, documentsController.getUserDocuments);
router.post('/upload', authenticateToken, upload.single('document'), documentUploadValidation, handleValidationErrors, documentsController.uploadDocument);
router.get('/:documentId', authenticateToken, documentsController.getDocument);
router.delete('/:documentId', authenticateToken, documentsController.deleteDocument);
router.get('/:documentId/download', authenticateToken, documentsController.downloadDocument);

module.exports = router;