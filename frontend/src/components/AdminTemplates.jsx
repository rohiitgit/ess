import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  CircularProgress,
  Alert,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Switch,
  FormControlLabel,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Tab,
  Tabs,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  useTheme,
  alpha,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Visibility as PreviewIcon,
  FileCopy as DuplicateIcon,
  Download as ExportIcon,
  Upload as ImportIcon,
  ExpandMore as ExpandMoreIcon,
  Assignment as TemplateIcon,
  Code as PlaceholderIcon,
  Refresh as RefreshIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  CheckCircle as ActiveIcon,
  Block as InactiveIcon,
  Analytics as AnalyticsIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { hrDocumentService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const AdminTemplates = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [templateStats, setTemplateStats] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isEditing, setIsEditing] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    templateName: '',
    templateType: '',
    templateContent: '',
    placeholders: [],
    isActive: true,
  });

  // Available placeholders
  const availablePlaceholders = [
    'EMPLOYEE_NAME', 'FIRST_NAME', 'LAST_NAME', 'EMAIL', 'DEPARTMENT',
    'DESIGNATION', 'DATE_JOINED', 'CURRENT_DATE', 'EMPLOYEE_ID',
    'MANAGER_NAME', 'MANAGER_DESIGNATION', 'MANAGER_EMAIL',
    'COMPANY_NAME', 'AUTHORIZED_SIGNATORY', 'EMPLOYEE_ADDRESS',
    'LAST_WORKING_DAY'
  ];

  // Template types
  const templateTypes = [
    'joining_letter',
    'relieving_letter',
    'experience_certificate',
    'address_verification',
    'employment_verification',
    'salary_certificate',
    'no_objection_certificate',
    'internship_certificate'
  ];

  useEffect(() => {
    fetchTemplates();
    fetchTemplateStats();
  }, []);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const response = await hrDocumentService.getHRTemplates(); // Get all templates (active + inactive)
      setTemplates(response.data.templates);
    } catch (err) {
      setError('Failed to fetch templates');
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplateStats = async () => {
    try {
      const response = await hrDocumentService.getHRRequestStats();
      setTemplateStats(response.data.stats);
    } catch (err) {
      console.error('Failed to fetch template stats:', err);
    }
  };

  const handleCreateTemplate = () => {
    setFormData({
      templateName: '',
      templateType: '',
      templateContent: '',
      placeholders: [],
      isActive: true,
    });
    setIsEditing(false);
    setTemplateDialogOpen(true);
  };

  const handleEditTemplate = (template) => {
    setFormData({
      templateName: template.template_name,
      templateType: template.template_type,
      templateContent: template.template_content,
      placeholders: JSON.parse(template.placeholders || '[]'),
      isActive: template.is_active,
    });
    setSelectedTemplate(template);
    setIsEditing(true);
    setTemplateDialogOpen(true);
  };

  const handleDuplicateTemplate = (template) => {
    setFormData({
      templateName: `${template.template_name} (Copy)`,
      templateType: template.template_type,
      templateContent: template.template_content,
      placeholders: JSON.parse(template.placeholders || '[]'),
      isActive: true,
    });
    setIsEditing(false);
    setTemplateDialogOpen(true);
  };

  const handleSaveTemplate = async () => {
    try {
      setLoading(true);
      setError('');

      if (!formData.templateName.trim() || !formData.templateType || !formData.templateContent.trim()) {
        setError('Please fill in all required fields');
        return;
      }

      const templateData = {
        templateName: formData.templateName.trim(),
        templateType: formData.templateType,
        templateContent: formData.templateContent.trim(),
        placeholders: formData.placeholders,
        isActive: formData.isActive,
      };

      if (isEditing) {
        await hrDocumentService.updateHRTemplate(selectedTemplate.id, templateData);
        setSuccess('Template updated successfully');
      } else {
        await hrDocumentService.createHRTemplate(templateData);
        setSuccess('Template created successfully');
      }

      setTemplateDialogOpen(false);
      fetchTemplates();
      fetchTemplateStats();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save template');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTemplate = async () => {
    try {
      setLoading(true);
      await hrDocumentService.deleteHRTemplate(selectedTemplate.id);
      setSuccess('Template deleted successfully');
      setDeleteDialogOpen(false);
      fetchTemplates();
      fetchTemplateStats();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete template');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTemplateStatus = async (template) => {
    try {
      setLoading(true);
      const updateData = { isActive: !template.is_active };
      await hrDocumentService.updateHRTemplate(template.id, updateData);
      setSuccess(`Template ${updateData.isActive ? 'activated' : 'deactivated'} successfully`);
      fetchTemplates();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update template status');
    } finally {
      setLoading(false);
    }
  };

  const addPlaceholder = (placeholder) => {
    if (!formData.placeholders.includes(placeholder)) {
      setFormData({
        ...formData,
        placeholders: [...formData.placeholders, placeholder]
      });
    }
  };

  const removePlaceholder = (placeholder) => {
    setFormData({
      ...formData,
      placeholders: formData.placeholders.filter(p => p !== placeholder)
    });
  };

  const insertPlaceholderInContent = (placeholder) => {
    const textarea = document.getElementById('template-content');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = formData.templateContent;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);
    const newText = before + `{${placeholder}}` + after;

    setFormData({
      ...formData,
      templateContent: newText
    });

    // Add placeholder to list if not already there
    addPlaceholder(placeholder);
  };

  const getTemplateTypeLabel = (type) => {
    const labels = {
      joining_letter: 'Joining Letter',
      relieving_letter: 'Relieving Letter',
      experience_certificate: 'Experience Certificate',
      address_verification: 'Address Verification',
      employment_verification: 'Employment Verification',
      salary_certificate: 'Salary Certificate',
      no_objection_certificate: 'No Objection Certificate',
      internship_certificate: 'Internship Certificate',
    };
    return labels[type] || type;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const activeTemplates = templates.filter(t => t.is_active);
  const inactiveTemplates = templates.filter(t => !t.is_active);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Template Management
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => { fetchTemplates(); fetchTemplateStats(); }}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleCreateTemplate}
          >
            Create Template
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccess('')}>
          {success}
        </Alert>
      )}

      {/* Template Statistics */}
      {templateStats && (
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <TemplateIcon sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
                  {templates.length}
                </Typography>
                <Typography variant="body1">Total Templates</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <ActiveIcon sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
                  {activeTemplates.length}
                </Typography>
                <Typography variant="body1">Active Templates</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', color: 'white' }}>
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <AnalyticsIcon sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
                  {templateStats.total_requests || 0}
                </Typography>
                <Typography variant="body1">Total Requests</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <InactiveIcon sx={{ fontSize: 40, mb: 1 }} />
                <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
                  {inactiveTemplates.length}
                </Typography>
                <Typography variant="body1">Inactive Templates</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="fullWidth"
        >
          <Tab label={`Active Templates (${activeTemplates.length})`} />
          <Tab label={`Inactive Templates (${inactiveTemplates.length})`} />
          <Tab label="All Templates" />
        </Tabs>
      </Paper>

      {/* Templates Table */}
      <Paper>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Template Name</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Usage</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && templates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : (
                (() => {
                  let displayTemplates = templates;
                  if (activeTab === 0) displayTemplates = activeTemplates;
                  else if (activeTab === 1) displayTemplates = inactiveTemplates;

                  return displayTemplates.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography variant="body1" color="text.secondary">
                          No templates found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    displayTemplates.map((template) => (
                      <TableRow key={template.id} hover>
                        <TableCell>
                          <Box>
                            <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                              {template.template_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {template.template_content?.substring(0, 50)}...
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={getTemplateTypeLabel(template.template_type)}
                            size="small"
                            color="primary"
                            variant="outlined"
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            icon={template.is_active ? <ActiveIcon /> : <InactiveIcon />}
                            label={template.is_active ? 'Active' : 'Inactive'}
                            color={template.is_active ? 'success' : 'default'}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>{formatDate(template.created_at)}</TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {/* This would come from usage analytics */}
                            0 requests
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Tooltip title="Preview">
                              <IconButton
                                size="small"
                                onClick={() => {
                                  setSelectedTemplate(template);
                                  setPreviewDialogOpen(true);
                                }}
                              >
                                <PreviewIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Edit">
                              <IconButton
                                size="small"
                                onClick={() => handleEditTemplate(template)}
                              >
                                <EditIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Duplicate">
                              <IconButton
                                size="small"
                                onClick={() => handleDuplicateTemplate(template)}
                              >
                                <DuplicateIcon />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title={template.is_active ? 'Deactivate' : 'Activate'}>
                              <IconButton
                                size="small"
                                onClick={() => handleToggleTemplateStatus(template)}
                                disabled={loading}
                              >
                                {template.is_active ? <InactiveIcon /> : <ActiveIcon />}
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => {
                                  setSelectedTemplate(template);
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <DeleteIcon />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))
                  );
                })()
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Template Dialog */}
      <Dialog
        open={templateDialogOpen}
        onClose={() => setTemplateDialogOpen(false)}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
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
            {isEditing ? 'Edit Template' : 'Create New Template'}
          </Typography>
          <IconButton
            onClick={() => setTemplateDialogOpen(false)}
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
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid xs={12} md={6}>
              <TextField
                label="Template Name"
                fullWidth
                value={formData.templateName}
                onChange={(e) => setFormData({ ...formData, templateName: e.target.value })}
                required
              />
            </Grid>
            <Grid xs={12} md={6}>
              <FormControl fullWidth required sx={{ minWidth: '100%' }}>
                <InputLabel>Template Type</InputLabel>
                <Select
                  value={formData.templateType}
                  label="Template Type"
                  onChange={(e) => setFormData({ ...formData, templateType: e.target.value })}
                  displayEmpty
                  sx={{
                    '& .MuiSelect-select': {
                      minWidth: '100%',
                    },
                  }}
                >
                  <MenuItem value="" disabled>
                    Select Template Type
                  </MenuItem>
                  {templateTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {getTemplateTypeLabel(type)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  />
                }
                label="Active Template"
              />
            </Grid>
            <Grid xs={12} md={8}>
              <TextField
                id="template-content"
                label="Template Content"
                multiline
                rows={12}
                fullWidth
                value={formData.templateContent}
                onChange={(e) => setFormData({ ...formData, templateContent: e.target.value })}
                placeholder="Enter your template content here. Use placeholders like {EMPLOYEE_NAME}, {DATE_JOINED}, etc."
                required
              />
            </Grid>
            <Grid xs={12} md={4}>
              <Typography variant="h6" gutterBottom>
                Available Placeholders
              </Typography>
              <Paper sx={{ p: 2, maxHeight: 300, overflowY: 'auto' }}>
                <List dense>
                  {availablePlaceholders.map((placeholder) => (
                    <ListItem
                      key={placeholder}
                      button
                      onClick={() => insertPlaceholderInContent(placeholder)}
                      sx={{
                        borderRadius: 1,
                        mb: 0.5,
                        bgcolor: formData.placeholders.includes(placeholder)
                          ? alpha(theme.palette.primary.main, 0.1)
                          : 'transparent'
                      }}
                    >
                      <ListItemIcon>
                        <PlaceholderIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        primary={`{${placeholder}}`}
                        primaryTypographyProps={{ variant: 'body2', fontFamily: 'monospace' }}
                      />
                    </ListItem>
                  ))}
                </List>
              </Paper>
              {formData.placeholders.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Used Placeholders:
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                    {formData.placeholders.map((placeholder) => (
                      <Chip
                        key={placeholder}
                        label={`{${placeholder}}`}
                        size="small"
                        onDelete={() => removePlaceholder(placeholder)}
                        color="primary"
                        variant="outlined"
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTemplateDialogOpen(false)} startIcon={<CancelIcon />}>
            Cancel
          </Button>
          <Button
            onClick={handleSaveTemplate}
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} /> : <SaveIcon />}
          >
            {isEditing ? 'Update' : 'Create'} Template
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog
        open={previewDialogOpen}
        onClose={() => setPreviewDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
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
            Template Preview
          </Typography>
          <IconButton
            onClick={() => setPreviewDialogOpen(false)}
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
        <DialogContent sx={{ pt: 3 }}>
          {selectedTemplate && (
            <Box>
              <Typography variant="h6" gutterBottom>
                {selectedTemplate.template_name}
              </Typography>
              <Chip
                label={getTemplateTypeLabel(selectedTemplate.template_type)}
                color="primary"
                sx={{ mb: 2 }}
              />
              <Paper sx={{ p: 3, bgcolor: alpha(theme.palette.background.paper, 0.8) }}>
                <Typography
                  variant="body1"
                  sx={{
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'monospace',
                    lineHeight: 1.6
                  }}
                >
                  {selectedTemplate.template_content}
                </Typography>
              </Paper>
              <Typography variant="subtitle2" sx={{ mt: 2, mb: 1 }}>
                Available Placeholders:
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {JSON.parse(selectedTemplate.placeholders || '[]').map((placeholder) => (
                  <Chip
                    key={placeholder}
                    label={`{${placeholder}}`}
                    size="small"
                    color="primary"
                    variant="outlined"
                  />
                ))}
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        PaperProps={{
          sx: {
            borderRadius: 4,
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
            Confirm Delete
          </Typography>
          <IconButton
            onClick={() => setDeleteDialogOpen(false)}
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
        <DialogContent sx={{ pt: 3 }}>
          <Typography>
            Are you sure you want to delete the template "{selectedTemplate?.template_name}"?
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleDeleteTemplate}
            color="error"
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminTemplates;