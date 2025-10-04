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
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Badge,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  Description as DocumentIcon,
  CheckCircle as ApprovedIcon,
  Cancel as RejectedIcon,
  Schedule as PendingIcon,
  GetApp as GeneratedIcon,
  Refresh as RefreshIcon,
  Visibility as ViewIcon,
  Download as DownloadIcon,
  Delete as CancelIcon,
  Assignment as TemplateIcon,
  SupervisorAccount as ManagerIcon,
  AdminPanelSettings as AdminIcon,
  FilterList as FilterIcon,
  GetApp as ExportIcon,
  CheckBox,
  CheckBoxOutlineBlank,
  SelectAll as SelectAllIcon,
  ClearAll as ClearAllIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { hrDocumentService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const HRDocuments = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [teamRequests, setTeamRequests] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [approvalAction, setApprovalAction] = useState('');
  const [managerComments, setManagerComments] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    templateId: '',
    requestReason: '',
  });

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Admin-specific states
  const [selectedRequests, setSelectedRequests] = useState([]);
  const [bulkActionDialogOpen, setBulkActionDialogOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkComments, setBulkComments] = useState('');
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({
    department: '',
    templateType: '',
    dateRange: { start: '', end: '' },
    priority: 'all'
  });

  useEffect(() => {
    fetchTemplates();
    fetchMyRequests();
    if (user?.role === 'manager' || user?.role === 'admin') {
      fetchTeamRequests();
    }
  }, [user]);

  useEffect(() => {
    if (user?.role === 'manager' || user?.role === 'admin') {
      fetchTeamRequests();
    }
  }, [statusFilter, user]);

  const fetchTemplates = async () => {
    try {
      const response = await hrDocumentService.getHRTemplates(true);
      setTemplates(response.data.templates);
    } catch (err) {
      console.error('Failed to fetch templates:', err);
    }
  };

  const fetchMyRequests = async () => {
    try {
      setLoading(true);
      const response = await hrDocumentService.getMyHRRequests(1, 20);
      setMyRequests(response.data.requests);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch document requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchTeamRequests = async () => {
    try {
      setLoading(true);
      const response = await hrDocumentService.getTeamHRRequests(statusFilter, 1, 50);
      setTeamRequests(response.data.requests);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch team requests');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestDocument = async () => {
    try {
      setLoading(true);
      setError('');

      if (!formData.templateId || !formData.requestReason.trim()) {
        setError('Please fill in all required fields');
        return;
      }

      const requestData = {
        templateId: parseInt(formData.templateId),
        requestReason: formData.requestReason.trim(),
      };

      await hrDocumentService.requestHRDocument(requestData);
      setSuccess('HR document request submitted successfully');
      setRequestDialogOpen(false);

      // Reset form
      setFormData({
        templateId: '',
        requestReason: '',
      });

      // Refresh data
      fetchMyRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async (id) => {
    try {
      setLoading(true);
      await hrDocumentService.cancelHRRequest(id);
      setSuccess('Document request cancelled successfully');
      fetchMyRequests();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel request');
    } finally {
      setLoading(false);
    }
  };

  const handleApprovalAction = (request, action) => {
    setSelectedRequest(request);
    setApprovalAction(action);
    setManagerComments('');
    setApprovalDialogOpen(true);
  };

  const handleSubmitApproval = async () => {
    try {
      setLoading(true);
      setError('');

      await hrDocumentService.updateHRRequestStatus(
        selectedRequest.id,
        approvalAction,
        managerComments
      );

      setSuccess(`Document request ${approvalAction} successfully`);
      setApprovalDialogOpen(false);

      // Refresh data
      fetchTeamRequests();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${approvalAction} request`);
    } finally {
      setLoading(false);
    }
  };

  const handleViewRequest = (request) => {
    setSelectedRequest(request);
    setViewDialogOpen(true);
  };

  const handleDownloadDocument = async (request) => {
    try {
      setLoading(true);
      const response = await hrDocumentService.downloadHRDocument(request.id);

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${request.template_name}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to download document');
    } finally {
      setLoading(false);
    }
  };

  // Admin-specific functions
  const handleSelectRequest = (requestId) => {
    setSelectedRequests(prev =>
      prev.includes(requestId)
        ? prev.filter(id => id !== requestId)
        : [...prev, requestId]
    );
  };

  const handleSelectAllRequests = () => {
    if (selectedRequests.length === teamRequests.length) {
      setSelectedRequests([]);
    } else {
      setSelectedRequests(teamRequests.map(req => req.id));
    }
  };

  const handleBulkAction = (action) => {
    setBulkAction(action);
    setBulkComments('');
    setBulkActionDialogOpen(true);
  };

  const handleExecuteBulkAction = async () => {
    try {
      setLoading(true);
      setError('');

      for (const requestId of selectedRequests) {
        await hrDocumentService.updateHRRequestStatus(requestId, bulkAction, bulkComments);
      }

      setSuccess(`${selectedRequests.length} request(s) ${bulkAction} successfully`);
      setBulkActionDialogOpen(false);
      setSelectedRequests([]);
      fetchTeamRequests();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${bulkAction} requests`);
    } finally {
      setLoading(false);
    }
  };

  const handleAdvancedFilter = () => {
    // Apply advanced filters - in a real app, this would modify the API call
    setFilterDialogOpen(false);
    fetchTeamRequests();
  };

  const handleExportRequests = () => {
    // Export functionality - convert requests to CSV
    const headers = ['Employee', 'Document Type', 'Status', 'Requested Date', 'Reason'];
    const csvContent = [
      headers.join(','),
      ...teamRequests.map(req => [
        `"${req.employee_first_name} ${req.employee_last_name}"`,
        `"${getTemplateTypeLabel(req.template_type)}"`,
        req.status,
        formatDate(req.requested_at),
        `"${req.request_reason}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hr_requests_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      pending: { icon: <PendingIcon />, color: 'warning', label: 'Pending' },
      approved: { icon: <ApprovedIcon />, color: 'info', label: 'Approved' },
      rejected: { icon: <RejectedIcon />, color: 'error', label: 'Rejected' },
      generated: { icon: <GeneratedIcon />, color: 'success', label: 'Generated' },
    };

    const config = statusConfig[status] || { icon: null, color: 'default', label: status };

    return (
      <Chip
        icon={config.icon}
        label={config.label}
        color={config.color}
        size="small"
      />
    );
  };

  const getTemplateTypeLabel = (type) => {
    const labels = {
      joining_letter: 'Joining Letter',
      relieving_letter: 'Relieving Letter',
      address_verification: 'Address Verification',
      employee_verification: 'Employee Verification',
      experience_certificate: 'Experience Certificate',
      salary_certificate: 'Salary Certificate',
    };
    return labels[type] || type;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const pendingCount = teamRequests.filter(req => req.status === 'pending').length;

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          HR Documents
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {user?.role === 'admin' && (
            <>
              <Button
                variant="outlined"
                startIcon={<FilterIcon />}
                onClick={() => setFilterDialogOpen(true)}
              >
                Advanced Filters
              </Button>
              <Button
                variant="outlined"
                startIcon={<ExportIcon />}
                onClick={handleExportRequests}
                disabled={teamRequests.length === 0}
              >
                Export
              </Button>
              <Button
                variant="outlined"
                startIcon={<TemplateIcon />}
                onClick={() => window.open('/admin/templates', '_blank')}
              >
                Manage Templates
              </Button>
            </>
          )}
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setRequestDialogOpen(true)}
          >
            Request Document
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

      {/* Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={(e, newValue) => setActiveTab(newValue)}
          variant="fullWidth"
        >
          <Tab label="My Requests" />
          {(user?.role === 'manager' || user?.role === 'admin') && (
            <Tab
              label={
                <Badge badgeContent={pendingCount} color="error">
                  Team Requests
                </Badge>
              }
            />
          )}
          <Tab label="Available Templates" />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Box>
          {/* My Requests */}
          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Document Type</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Requested On</TableCell>
                    <TableCell>Manager</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading && myRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : myRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                        <Typography variant="body1" color="text.secondary">
                          No document requests found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    myRequests.map((request) => (
                      <TableRow key={request.id} hover>
                        <TableCell>{getTemplateTypeLabel(request.template_type)}</TableCell>
                        <TableCell>{getStatusChip(request.status)}</TableCell>
                        <TableCell>{formatDate(request.requested_at)}</TableCell>
                        <TableCell>
                          {request.manager_first_name} {request.manager_last_name}
                        </TableCell>
                        <TableCell>
                          <Tooltip title="View Details">
                            <IconButton onClick={() => handleViewRequest(request)}>
                              <ViewIcon />
                            </IconButton>
                          </Tooltip>
                          {request.status === 'generated' && (
                            <Tooltip title="Download Document">
                              <IconButton
                                onClick={() => handleDownloadDocument(request)}
                                color="primary"
                              >
                                <DownloadIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                          {request.status === 'pending' && (
                            <Tooltip title="Cancel Request">
                              <IconButton
                                onClick={() => handleCancelRequest(request.id)}
                                color="error"
                              >
                                <CancelIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      )}

      {activeTab === 1 && (user?.role === 'manager' || user?.role === 'admin') && (
        <Box>
          {/* Team Requests */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>
              Filter Team Requests
            </Typography>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status"
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <MenuItem value="all">All Status</MenuItem>
                    <MenuItem value="pending">
                      Pending {pendingCount > 0 && `(${pendingCount})`}
                    </MenuItem>
                    <MenuItem value="approved">Approved</MenuItem>
                    <MenuItem value="rejected">Rejected</MenuItem>
                    <MenuItem value="generated">Generated</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <Button
                  variant="outlined"
                  startIcon={<RefreshIcon />}
                  onClick={fetchTeamRequests}
                  disabled={loading}
                >
                  Refresh
                </Button>
              </Grid>
            </Grid>

            {/* Admin Bulk Actions */}
            {user?.role === 'admin' && selectedRequests.length > 0 && (
              <Box sx={{ mt: 3, p: 2, bgcolor: 'rgba(25, 118, 210, 0.08)', borderRadius: 2 }}>
                <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 'bold' }}>
                  {selectedRequests.length} request(s) selected
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<ApprovedIcon />}
                    onClick={() => handleBulkAction('approved')}
                    disabled={loading}
                  >
                    Bulk Approve
                  </Button>
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<RejectedIcon />}
                    onClick={() => handleBulkAction('rejected')}
                    disabled={loading}
                  >
                    Bulk Reject
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<ClearAllIcon />}
                    onClick={() => setSelectedRequests([])}
                  >
                    Clear Selection
                  </Button>
                </Box>
              </Box>
            )}
          </Paper>

          <Paper>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    {user?.role === 'admin' && (
                      <TableCell padding="checkbox">
                        <IconButton
                          onClick={handleSelectAllRequests}
                          size="small"
                          disabled={teamRequests.length === 0}
                        >
                          {selectedRequests.length === teamRequests.length && teamRequests.length > 0 ? (
                            <CheckBox />
                          ) : (
                            <CheckBoxOutlineBlank />
                          )}
                        </IconButton>
                      </TableCell>
                    )}
                    <TableCell>Employee</TableCell>
                    <TableCell>Document Type</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Requested On</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading && teamRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={user?.role === 'admin' ? 6 : 5} align="center" sx={{ py: 4 }}>
                        <CircularProgress />
                      </TableCell>
                    </TableRow>
                  ) : teamRequests.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={user?.role === 'admin' ? 6 : 5} align="center" sx={{ py: 4 }}>
                        <Typography variant="body1" color="text.secondary">
                          No team requests found
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    teamRequests.map((request) => (
                      <TableRow
                        key={request.id}
                        hover
                        selected={selectedRequests.includes(request.id)}
                      >
                        {user?.role === 'admin' && (
                          <TableCell padding="checkbox">
                            <IconButton
                              onClick={() => handleSelectRequest(request.id)}
                              size="small"
                            >
                              {selectedRequests.includes(request.id) ? (
                                <CheckBox />
                              ) : (
                                <CheckBoxOutlineBlank />
                              )}
                            </IconButton>
                          </TableCell>
                        )}
                        <TableCell>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                              {request.employee_first_name} {request.employee_last_name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {request.department}
                            </Typography>
                          </Box>
                        </TableCell>
                        <TableCell>{getTemplateTypeLabel(request.template_type)}</TableCell>
                        <TableCell>{getStatusChip(request.status)}</TableCell>
                        <TableCell>{formatDate(request.requested_at)}</TableCell>
                        <TableCell>
                          <Tooltip title="View Details">
                            <IconButton onClick={() => handleViewRequest(request)}>
                              <ViewIcon />
                            </IconButton>
                          </Tooltip>
                          {request.status === 'pending' && (
                            <>
                              <Tooltip title="Approve">
                                <IconButton
                                  onClick={() => handleApprovalAction(request, 'approved')}
                                  color="success"
                                >
                                  <ApprovedIcon />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Reject">
                                <IconButton
                                  onClick={() => handleApprovalAction(request, 'rejected')}
                                  color="error"
                                >
                                  <RejectedIcon />
                                </IconButton>
                              </Tooltip>
                            </>
                          )}
                          {request.status === 'generated' && (
                            <Tooltip title="Download Document">
                              <IconButton
                                onClick={() => handleDownloadDocument(request)}
                                color="primary"
                              >
                                <DownloadIcon />
                              </IconButton>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      )}

      {activeTab === (user?.role === 'manager' || user?.role === 'admin' ? 2 : 1) && (
        <Box>
          {/* Available Templates */}
          <Typography variant="h6" gutterBottom>
            Available Document Templates
          </Typography>
          <Grid container spacing={3}>
            {templates.map((template) => (
              <Grid item xs={12} sm={6} md={4} key={template.id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <TemplateIcon color="primary" />
                      <Typography variant="h6" component="div">
                        {template.template_name}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary" gutterBottom>
                      {getTemplateTypeLabel(template.template_type)}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                      {template.template_content?.substring(0, 100)}...
                    </Typography>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => {
                        setFormData({ ...formData, templateId: template.id });
                        setRequestDialogOpen(true);
                      }}
                    >
                      Request This Document
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Request Document Dialog */}
      <Dialog
        open={requestDialogOpen}
        onClose={() => setRequestDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4 }
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6,
            position: 'relative',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Request HR Document
          </Typography>
          <IconButton
            onClick={() => setRequestDialogOpen(false)}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid item xs={12}>
              <FormControl fullWidth sx={{ minWidth: '100%' }}>
                <InputLabel>Document Type</InputLabel>
                <Select
                  value={formData.templateId}
                  label="Document Type"
                  onChange={(e) => setFormData({ ...formData, templateId: e.target.value })}
                  displayEmpty
                  sx={{
                    '& .MuiSelect-select': {
                      minWidth: '100%',
                    },
                  }}
                >
                  <MenuItem value="" disabled>
                    Select Document Type
                  </MenuItem>
                  {templates.map((template) => (
                    <MenuItem key={template.id} value={template.id}>
                      {template.template_name} ({getTemplateTypeLabel(template.template_type)})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Reason for Request"
                multiline
                rows={4}
                fullWidth
                value={formData.requestReason}
                onChange={(e) => setFormData({ ...formData, requestReason: e.target.value })}
                placeholder="Please provide the reason for requesting this document..."
              />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRequestDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleRequestDocument}
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : 'Submit Request'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Approval Dialog */}
      <Dialog
        open={approvalDialogOpen}
        onClose={() => setApprovalDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4 }
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6,
            position: 'relative',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            {approvalAction === 'approved' ? 'Approve' : 'Reject'} Document Request
          </Typography>
          <IconButton
            onClick={() => setApprovalDialogOpen(false)}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {selectedRequest && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="body1" gutterBottom>
                <strong>Employee:</strong> {selectedRequest.employee_first_name} {selectedRequest.employee_last_name}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Document Type:</strong> {getTemplateTypeLabel(selectedRequest.template_type)}
              </Typography>
              <Typography variant="body1" gutterBottom>
                <strong>Reason:</strong> {selectedRequest.request_reason}
              </Typography>
            </Box>
          )}
          <TextField
            label="Manager Comments (Optional)"
            multiline
            rows={4}
            fullWidth
            value={managerComments}
            onChange={(e) => setManagerComments(e.target.value)}
            placeholder="Add your comments here..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApprovalDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleSubmitApproval}
            variant="contained"
            color={approvalAction === 'approved' ? 'success' : 'error'}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : `${approvalAction === 'approved' ? 'Approve' : 'Reject'} Request`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* View Request Dialog */}
      <Dialog
        open={viewDialogOpen}
        onClose={() => setViewDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4 }
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6,
            position: 'relative',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Document Request Details
          </Typography>
          <IconButton
            onClick={() => setViewDialogOpen(false)}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          {selectedRequest && (
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">Document Type</Typography>
                <Typography variant="body1">{getTemplateTypeLabel(selectedRequest.template_type)}</Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">Status</Typography>
                <Box sx={{ mt: 1 }}>{getStatusChip(selectedRequest.status)}</Box>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="body2" color="text.secondary">Requested On</Typography>
                <Typography variant="body1">{formatDate(selectedRequest.requested_at)}</Typography>
              </Grid>
              {selectedRequest.approved_at && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Approved On</Typography>
                  <Typography variant="body1">{formatDate(selectedRequest.approved_at)}</Typography>
                </Grid>
              )}
              {selectedRequest.generated_at && (
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Generated On</Typography>
                  <Typography variant="body1">{formatDate(selectedRequest.generated_at)}</Typography>
                </Grid>
              )}
              <Grid item xs={12}>
                <Typography variant="body2" color="text.secondary">Reason for Request</Typography>
                <Typography variant="body1">{selectedRequest.request_reason}</Typography>
              </Grid>
              {selectedRequest.manager_comments && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">Manager Comments</Typography>
                  <Typography variant="body1">{selectedRequest.manager_comments}</Typography>
                </Grid>
              )}
              {selectedRequest.manager_first_name && (
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">Manager</Typography>
                  <Typography variant="body1">
                    {selectedRequest.manager_first_name} {selectedRequest.manager_last_name}
                  </Typography>
                </Grid>
              )}
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          {selectedRequest?.status === 'generated' && (
            <Button
              onClick={() => handleDownloadDocument(selectedRequest)}
              variant="contained"
              startIcon={<DownloadIcon />}
            >
              Download Document
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Bulk Action Dialog */}
      <Dialog
        open={bulkActionDialogOpen}
        onClose={() => setBulkActionDialogOpen(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4 }
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6,
            position: 'relative',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            {bulkAction === 'approved' ? 'Bulk Approve' : 'Bulk Reject'} Requests
          </Typography>
          <IconButton
            onClick={() => setBulkActionDialogOpen(false)}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Typography variant="body1" gutterBottom>
            Are you sure you want to {bulkAction === 'approved' ? 'approve' : 'reject'} {selectedRequests.length} selected request(s)?
          </Typography>
          <TextField
            label="Comments (Optional)"
            multiline
            rows={4}
            fullWidth
            value={bulkComments}
            onChange={(e) => setBulkComments(e.target.value)}
            placeholder="Add your comments here..."
            sx={{ mt: 2 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkActionDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleExecuteBulkAction}
            variant="contained"
            color={bulkAction === 'approved' ? 'success' : 'error'}
            disabled={loading}
          >
            {loading ? <CircularProgress size={20} /> : `${bulkAction === 'approved' ? 'Approve' : 'Reject'} ${selectedRequests.length} Request(s)`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Advanced Filter Dialog */}
      <Dialog
        open={filterDialogOpen}
        onClose={() => setFilterDialogOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 4 }
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6,
            position: 'relative',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Advanced Filters
          </Typography>
          <IconButton
            onClick={() => setFilterDialogOpen(false)}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={3} sx={{ mt: 1 }}>
            <Grid xs={12} sm={6}>
              <TextField
                label="Department"
                fullWidth
                value={advancedFilters.department}
                onChange={(e) => setAdvancedFilters({
                  ...advancedFilters,
                  department: e.target.value
                })}
                placeholder="Filter by department"
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <FormControl fullWidth sx={{ minWidth: '100%' }}>
                <InputLabel>Template Type</InputLabel>
                <Select
                  value={advancedFilters.templateType}
                  label="Template Type"
                  onChange={(e) => setAdvancedFilters({
                    ...advancedFilters,
                    templateType: e.target.value
                  })}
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
                  <MenuItem value="">All Types</MenuItem>
                  <MenuItem value="joining_letter">Joining Letter</MenuItem>
                  <MenuItem value="relieving_letter">Relieving Letter</MenuItem>
                  <MenuItem value="experience_certificate">Experience Certificate</MenuItem>
                  <MenuItem value="address_verification">Address Verification</MenuItem>
                  <MenuItem value="employment_verification">Employment Verification</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid xs={12} sm={6}>
              <TextField
                label="Start Date"
                type="date"
                fullWidth
                value={advancedFilters.dateRange.start}
                onChange={(e) => setAdvancedFilters({
                  ...advancedFilters,
                  dateRange: { ...advancedFilters.dateRange, start: e.target.value }
                })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid xs={12} sm={6}>
              <TextField
                label="End Date"
                type="date"
                fullWidth
                value={advancedFilters.dateRange.end}
                onChange={(e) => setAdvancedFilters({
                  ...advancedFilters,
                  dateRange: { ...advancedFilters.dateRange, end: e.target.value }
                })}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            <Grid xs={12}>
              <FormControl fullWidth sx={{ minWidth: '100%' }}>
                <InputLabel>Priority</InputLabel>
                <Select
                  value={advancedFilters.priority}
                  label="Priority"
                  onChange={(e) => setAdvancedFilters({
                    ...advancedFilters,
                    priority: e.target.value
                  })}
                  displayEmpty
                  sx={{
                    '& .MuiSelect-select': {
                      minWidth: '100%',
                    },
                  }}
                >
                  <MenuItem value="" disabled>
                    Select Priority
                  </MenuItem>
                  <MenuItem value="all">All Priorities</MenuItem>
                  <MenuItem value="urgent">Urgent (3+ days pending)</MenuItem>
                  <MenuItem value="normal">Normal</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setFilterDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={() => {
              setAdvancedFilters({
                department: '',
                templateType: '',
                dateRange: { start: '', end: '' },
                priority: 'all'
              });
            }}
            variant="outlined"
          >
            Clear Filters
          </Button>
          <Button
            onClick={handleAdvancedFilter}
            variant="contained"
          >
            Apply Filters
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default HRDocuments;