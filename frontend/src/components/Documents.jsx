import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Button,
  Box,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  CardActions,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Chip,
  IconButton,
  Grid,
  useTheme,
  alpha,
  Slide,
  Grow,
  Zoom,
} from '@mui/material';
import {
  Upload as UploadIcon,
  Download as DownloadIcon,
  Delete as DeleteIcon,
  InsertDriveFile as FileIcon,
  Add as AddIcon,
  Close as CloseIcon,
  Visibility as ViewIcon,
  PictureAsPdf as PdfIcon,
  Image as ImageIcon,
  Description as DocIcon,
} from '@mui/icons-material';
import { documentsService } from '../services/api';

const documentTypes = [
  { value: 'aadhaar', label: 'Aadhaar Card' },
  { value: 'pan', label: 'PAN Card' },
  { value: 'passport', label: 'Passport' },
  { value: 'driving_license', label: 'Driving License' },
  { value: 'resume', label: 'Resume' },
  { value: 'educational_certificate', label: 'Educational Certificate' },
  { value: 'experience_letter', label: 'Experience Letter' }
];

const Documents = () => {
  const theme = useTheme();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [viewDialog, setViewDialog] = useState({ open: false, document: null });

  const [uploadForm, setUploadForm] = useState({
    documentType: '',
    description: '',
    file: null
  });

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const response = await documentsService.getUserDocuments();
      setDocuments(response.data.documents);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch documents');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadDialogOpen = () => {
    setUploadDialogOpen(true);
    setError('');
  };

  const handleUploadDialogClose = () => {
    setUploadDialogOpen(false);
    setUploadForm({ documentType: '', description: '', file: null });
    setError('');
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a valid file (JPG, PNG, PDF, DOC, DOCX)');
      return;
    }

    if (file.size > 5242880) {
      setError('File size must be less than 5MB');
      return;
    }

    setUploadForm(prev => ({ ...prev, file }));
    setError('');
  };

  const handleUpload = async () => {
    if (!uploadForm.file || !uploadForm.documentType) {
      setError('Please select a file and document type');
      return;
    }

    setUploading(true);
    setError('');

    try {
      await documentsService.uploadDocument(
        uploadForm.file,
        uploadForm.documentType,
        uploadForm.description
      );
      setSuccess('Document uploaded successfully!');
      handleUploadDialogClose();
      fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (documentId, originalName) => {
    try {
      const response = await documentsService.downloadDocument(documentId);
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', originalName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download document');
    }
  };

  const handleView = async (document) => {
    try {
      const response = await documentsService.downloadDocument(document.id);
      const blob = new Blob([response.data], { type: document.mime_type });
      const url = window.URL.createObjectURL(blob);
      setViewDialog({ open: true, document: { ...document, viewUrl: url } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to view document');
    }
  };

  const handleCloseView = () => {
    if (viewDialog.document?.viewUrl) {
      window.URL.revokeObjectURL(viewDialog.document.viewUrl);
    }
    setViewDialog({ open: false, document: null });
  };

  const handleDelete = async (documentId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;

    try {
      await documentsService.deleteDocument(documentId);
      setSuccess('Document deleted successfully!');
      fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete document');
    }
  };

  const getDocumentTypeLabel = (type) => {
    const docType = documentTypes.find(dt => dt.value === type);
    return docType ? docType.label : type;
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileIcon = (mimeType) => {
    if (mimeType?.includes('image')) return '🖼️';
    if (mimeType?.includes('pdf')) return '📄';
    if (mimeType?.includes('word') || mimeType?.includes('document')) return '📝';
    return '📎';
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Slide direction="down" in={!loading} timeout={800}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={4} flexWrap="wrap" gap={2}>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 'bold' }}>
            My Documents 📄
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleUploadDialogOpen}
            size="large"
            sx={{
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 'bold',
              px: 4,
              py: 1.5,
              background: theme.palette.gradient.primary,
              '&:hover': {
                background: theme.palette.gradient.primary,
                filter: 'brightness(1.1)',
              },
            }}
          >
            Upload Document
          </Button>
        </Box>
      </Slide>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {loading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress />
        </Box>
      ) : documents.length === 0 ? (
        <Grow in={!loading} timeout={1000}>
          <Card
            sx={{
              p: 6,
              textAlign: 'center',
              background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.05)} 0%, ${alpha(theme.palette.secondary.main, 0.05)} 100%)`,
              border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}`,
            }}
          >
            <FileIcon sx={{ fontSize: 96, color: theme.palette.grey[400], mb: 3 }} />
            <Typography variant="h4" color="text.secondary" gutterBottom sx={{ fontWeight: 'bold' }}>
              No documents uploaded yet
            </Typography>
            <Typography variant="h6" color="text.secondary" mb={4} sx={{ maxWidth: 600, mx: 'auto' }}>
              Upload your important documents to keep them organized and accessible.
            </Typography>
            <Button
              variant="contained"
              startIcon={<UploadIcon />}
              onClick={handleUploadDialogOpen}
              size="large"
              sx={{
                borderRadius: 3,
                textTransform: 'none',
                fontWeight: 'bold',
                px: 4,
                py: 2,
                background: theme.palette.gradient.primary,
                '&:hover': {
                  background: theme.palette.gradient.primary,
                  filter: 'brightness(1.1)',
                },
              }}
            >
              Upload Your First Document
            </Button>
          </Card>
        </Grow>
      ) : (
        <Grid container spacing={4}>
          {documents.map((document, index) => (
            <Grid xs={12} sm={6} lg={4} xl={3} key={document.id}>
              <Zoom in={!loading} timeout={1200 + index * 100} style={{ transitionDelay: `${index * 50}ms` }}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    overflow: 'hidden',
                    '&:hover': {
                      transform: 'translateY(-8px) scale(1.02)',
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: theme.shadows[8],
                    },
                  }}
                >
                  <CardContent sx={{ flexGrow: 1, p: 3, position: 'relative' }}>
                    <Box display="flex" alignItems="flex-start" mb={2}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 3,
                          background: theme.palette.gradient.info,
                          color: 'white',
                          mr: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: 56,
                          height: 56,
                        }}
                      >
                        {document.mime_type?.includes('image') ? (
                          <ImageIcon sx={{ fontSize: 28 }} />
                        ) : document.mime_type?.includes('pdf') ? (
                          <PdfIcon sx={{ fontSize: 28 }} />
                        ) : (
                          <DocIcon sx={{ fontSize: 28 }} />
                        )}
                      </Box>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }} noWrap>
                          {getDocumentTypeLabel(document.document_type)}
                        </Typography>
                        <Chip
                          label={document.document_type.toUpperCase()}
                          size="small"
                          sx={{
                            background: alpha(theme.palette.primary.main, 0.1),
                            color: theme.palette.primary.main,
                            fontWeight: 'bold',
                            borderRadius: 2,
                          }}
                        />
                      </Box>
                    </Box>

                    <Typography variant="body1" sx={{ mb: 1, fontWeight: 'medium' }} noWrap title={document.original_name}>
                      {document.original_name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" display="block" sx={{ mb: 0.5 }}>
                      Size: <strong>{formatFileSize(document.file_size)}</strong>
                    </Typography>
                    <Typography variant="body2" color="text.secondary" display="block" mb={2}>
                      Uploaded: <strong>{new Date(document.upload_date).toLocaleDateString()}</strong>
                    </Typography>
                    {document.description && (
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          fontStyle: 'italic',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                        title={document.description}
                      >
                        {document.description}
                      </Typography>
                    )}
                  </CardContent>

                  <CardActions sx={{ p: 3, pt: 0, gap: 1 }}>
                    <Button
                      size="medium"
                      startIcon={<ViewIcon />}
                      onClick={() => handleView(document)}
                      sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 'bold',
                        color: theme.palette.info.main,
                        '&:hover': {
                          backgroundColor: alpha(theme.palette.info.main, 0.1),
                        },
                      }}
                    >
                      View
                    </Button>
                    <Button
                      size="medium"
                      startIcon={<DownloadIcon />}
                      onClick={() => handleDownload(document.id, document.original_name)}
                      sx={{
                        borderRadius: 2,
                        textTransform: 'none',
                        fontWeight: 'bold',
                        color: theme.palette.success.main,
                        '&:hover': {
                          backgroundColor: alpha(theme.palette.success.main, 0.1),
                        },
                      }}
                    >
                      Download
                    </Button>
                    <IconButton
                      size="medium"
                      onClick={() => handleDelete(document.id)}
                      sx={{
                        color: theme.palette.error.main,
                        '&:hover': {
                          backgroundColor: alpha(theme.palette.error.main, 0.1),
                        },
                      }}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </CardActions>
                </Card>
              </Zoom>
            </Grid>
          ))}
        </Grid>
      )}

      {/* View Dialog */}
      <Dialog
        open={viewDialog.open}
        onClose={handleCloseView}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
            minHeight: '80vh',
          },
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            {viewDialog.document?.original_name}
          </Typography>
          <IconButton
            onClick={handleCloseView}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 0, minHeight: '60vh' }}>
          {viewDialog.document && (
            <Box sx={{ width: '100%', height: '60vh' }}>
              {viewDialog.document.mime_type?.includes('image') ? (
                <img
                  src={viewDialog.document.viewUrl}
                  alt={viewDialog.document.original_name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    backgroundColor: '#f5f5f5',
                  }}
                />
              ) : viewDialog.document.mime_type?.includes('pdf') ? (
                <iframe
                  src={viewDialog.document.viewUrl}
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 'none',
                  }}
                  title={viewDialog.document.original_name}
                />
              ) : (
                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    backgroundColor: alpha(theme.palette.grey[100], 0.5),
                  }}
                >
                  <DocIcon sx={{ fontSize: 64, color: theme.palette.grey[400], mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    Preview not available
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    This file type cannot be previewed in the browser.
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<DownloadIcon />}
                    onClick={() => handleDownload(viewDialog.document.id, viewDialog.document.original_name)}
                  >
                    Download to View
                  </Button>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
      </Dialog>

      {/* Upload Dialog */}
      <Dialog
        open={uploadDialogOpen}
        onClose={handleUploadDialogClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
            background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.05)} 0%, ${alpha(theme.palette.secondary.main, 0.05)} 100%)`,
          },
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6,
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Upload Document
          </Typography>
          <IconButton
            onClick={handleUploadDialogClose}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent sx={{ pt: 3, pb: 3 }}>
          {error && (
            <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          <Grid container spacing={3}>
            <Grid xs={12}>
              <TextField
                select
                fullWidth
                label="Document Type"
                value={uploadForm.documentType}
                onChange={(e) =>
                  setUploadForm(prev => ({ ...prev, documentType: e.target.value }))
                }
                required
                displayEmpty
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 3,
                  },
                  '& .MuiSelect-select': {
                    minWidth: '100%',
                  },
                }}
              >
                <MenuItem value="" disabled>
                  Select Document Type
                </MenuItem>
                {documentTypes.map((option) => (
                  <MenuItem key={option.value} value={option.value}>
                    {option.label}
                  </MenuItem>
                ))}
              </TextField>
            </Grid>

            <Grid xs={12}>
              <input
                accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
                style={{ display: 'none' }}
                id="document-upload"
                type="file"
                onChange={handleFileSelect}
              />
              <label htmlFor="document-upload">
                <Button
                  variant="outlined"
                  component="span"
                  fullWidth
                  startIcon={<UploadIcon />}
                  sx={{
                    py: 3,
                    borderRadius: 3,
                    borderStyle: 'dashed',
                    borderWidth: 2,
                    textTransform: 'none',
                    fontWeight: 'bold',
                    fontSize: '1rem',
                    '&:hover': {
                      borderStyle: 'dashed',
                      borderWidth: 2,
                      backgroundColor: alpha(theme.palette.primary.main, 0.05),
                    },
                  }}
                >
                  {uploadForm.file ? uploadForm.file.name : 'Choose File (JPG, PNG, PDF, DOC, DOCX)'}
                </Button>
              </label>
            </Grid>

            <Grid xs={12}>
              <TextField
                fullWidth
                label="Description (Optional)"
                multiline
                rows={4}
                value={uploadForm.description}
                onChange={(e) =>
                  setUploadForm(prev => ({ ...prev, description: e.target.value }))
                }
                placeholder="Add a description for this document..."
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 3,
                  },
                }}
              />
            </Grid>
          </Grid>
        </DialogContent>

        <DialogActions sx={{ p: 3, gap: 2 }}>
          <Button
            onClick={handleUploadDialogClose}
            disabled={uploading}
            variant="outlined"
            sx={{
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 'bold',
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleUpload}
            variant="contained"
            disabled={uploading || !uploadForm.file || !uploadForm.documentType}
            startIcon={uploading ? <CircularProgress size={20} color="inherit" /> : <UploadIcon />}
            sx={{
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 'bold',
              background: theme.palette.gradient.primary,
              '&:hover': {
                background: theme.palette.gradient.primary,
                filter: 'brightness(1.1)',
              },
            }}
          >
            {uploading ? 'Uploading...' : 'Upload Document'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Documents;
