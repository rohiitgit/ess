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
  Checkbox,
  Toolbar,
  Fab,
  useTheme,
} from '@mui/material';
import {
  DatePicker,
  LocalizationProvider,
} from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  CheckCircle as ApproveIcon,
  Cancel as RejectIcon,
  Visibility as ViewIcon,
  CalendarToday as CalendarIcon,
  Group as TeamIcon,
  Pending as PendingIcon,
  Schedule as ScheduleIcon,
  Refresh as RefreshIcon,
  SelectAll as SelectAllIcon,
  Done as BulkApproveIcon,
  Close as BulkRejectIcon,
  PlaylistAddCheck as BulkActionsIcon,
  GetApp as ExportIcon,
  FilterList as FilterIcon,
  Warning as ConflictIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { leaveService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const ManagerLeaves = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [teamLeaves, setTeamLeaves] = useState([]);
  const [leaveCalendar, setLeaveCalendar] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState('pending');
  const [calendarStartDate, setCalendarStartDate] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [calendarEndDate, setCalendarEndDate] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
  });

  // Dialog states
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [approvalAction, setApprovalAction] = useState('');
  const [managerComments, setManagerComments] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Bulk operations state
  const [selectedLeaves, setSelectedLeaves] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState('');
  const [bulkComments, setBulkComments] = useState('');

  // Advanced features state
  const [exportLoading, setExportLoading] = useState(false);
  const [filterDialogOpen, setFilterDialogOpen] = useState(false);
  const [filters, setFilters] = useState({
    department: '',
    employee: '',
    leaveType: '',
    dateFrom: null,
    dateTo: null
  });

  useEffect(() => {
    if (user?.role === 'manager' || user?.role === 'admin') {
      fetchTeamLeaves();
    }
  }, [statusFilter, page, user]);

  useEffect(() => {
    if (user?.role === 'manager' || user?.role === 'admin') {
      fetchLeaveCalendar();
    }
  }, [calendarStartDate, calendarEndDate, user]);

  const fetchTeamLeaves = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await leaveService.getTeamLeaves(statusFilter, page, 50);

      if (page === 1) {
        setTeamLeaves(response.data.leaves);
      } else {
        setTeamLeaves(prev => [...prev, ...response.data.leaves]);
      }

      setHasMore(response.data.leaves.length === 50);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch team leave requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaveCalendar = async () => {
    try {
      const startDate = calendarStartDate.toISOString().split('T')[0];
      const endDate = calendarEndDate.toISOString().split('T')[0];

      const response = await leaveService.getTeamLeaveCalendar(startDate, endDate);
      setLeaveCalendar(response.data.calendar);
    } catch (err) {
      console.error('Failed to fetch leave calendar:', err);
    }
  };

  const handleApprovalAction = (leave, action) => {
    setSelectedLeave(leave);
    setApprovalAction(action);
    setManagerComments('');
    setApprovalDialogOpen(true);
  };

  const handleSubmitApproval = async () => {
    try {
      setLoading(true);
      setError('');

      await leaveService.updateLeaveStatus(
        selectedLeave.id,
        approvalAction,
        managerComments
      );

      setSuccess(`Leave request ${approvalAction} successfully`);
      setApprovalDialogOpen(false);

      // Refresh data
      setPage(1);
      fetchTeamLeaves();
      fetchLeaveCalendar();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${approvalAction} leave request`);
    } finally {
      setLoading(false);
    }
  };

  const handleViewLeave = (leave) => {
    setSelectedLeave(leave);
    setViewDialogOpen(true);
  };

  // Bulk operations handlers
  const handleSelectLeave = (leaveId, checked) => {
    if (checked) {
      setSelectedLeaves(prev => [...prev, leaveId]);
    } else {
      setSelectedLeaves(prev => prev.filter(id => id !== leaveId));
    }
  };

  const handleSelectAll = (checked) => {
    setSelectAll(checked);
    if (checked) {
      const pendingIds = teamLeaves.filter(leave => leave.status === 'pending').map(leave => leave.id);
      setSelectedLeaves(pendingIds);
    } else {
      setSelectedLeaves([]);
    }
  };

  const handleBulkAction = (action) => {
    setBulkAction(action);
    setBulkComments('');
    setBulkDialogOpen(true);
  };

  const handleSubmitBulkAction = async () => {
    try {
      setLoading(true);
      setError('');

      // Process each selected leave
      const promises = selectedLeaves.map(leaveId =>
        leaveService.updateLeaveStatus(leaveId, bulkAction, bulkComments)
      );

      await Promise.all(promises);

      setSuccess(`${selectedLeaves.length} leave request(s) ${bulkAction} successfully`);
      setBulkDialogOpen(false);
      setSelectedLeaves([]);
      setSelectAll(false);

      // Refresh data
      setPage(1);
      fetchTeamLeaves();
      fetchLeaveCalendar();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${bulkAction} leave requests`);
    } finally {
      setLoading(false);
    }
  };

  // Advanced features handlers
  const handleExport = async (format) => {
    try {
      setExportLoading(true);

      // Create export data with all current filters
      const exportData = teamLeaves.map(leave => ({
        Employee: `${leave.employee_first_name} ${leave.employee_last_name}`,
        Department: leave.department,
        'Leave Type': getLeaveTypeLabel(leave.leave_type),
        'Start Date': formatDate(leave.start_date),
        'End Date': formatDate(leave.end_date),
        'Total Days': leave.total_days,
        Status: leave.status,
        'Applied On': formatDate(leave.applied_at),
        Reason: leave.reason,
        'Manager Comments': leave.manager_comments || ''
      }));

      if (format === 'excel') {
        // Simple Excel export using CSV format
        const csvContent = [
          Object.keys(exportData[0]).join(','),
          ...exportData.map(row => Object.values(row).map(val => `"${val}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `team-leaves-${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
      }

      setSuccess(`Leave data exported successfully as ${format.toUpperCase()}`);
    } catch (err) {
      setError(`Failed to export data as ${format}`);
    } finally {
      setExportLoading(false);
    }
  };

  const handleAdvancedFilter = () => {
    setFilterDialogOpen(true);
  };

  const applyFilters = () => {
    // In a real implementation, this would update the API call with filters
    setFilterDialogOpen(false);
    setPage(1);
    fetchTeamLeaves();
  };

  const clearFilters = () => {
    setFilters({
      department: '',
      employee: '',
      leaveType: '',
      dateFrom: null,
      dateTo: null
    });
  };

  const detectConflicts = (leave) => {
    // Check if multiple team members are on leave during the same period
    const conflictingLeaves = teamAvailability.filter(otherLeave =>
      otherLeave.id !== leave.id &&
      otherLeave.start_date <= leave.end_date &&
      otherLeave.end_date >= leave.start_date
    );
    return conflictingLeaves.length > 2; // Flag if more than 2 people on leave simultaneously
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      pending: { icon: <PendingIcon />, color: 'warning', label: 'Pending' },
      approved: { icon: <ApproveIcon />, color: 'success', label: 'Approved' },
      rejected: { icon: <RejectIcon />, color: 'error', label: 'Rejected' },
      cancelled: { icon: <RejectIcon />, color: 'default', label: 'Cancelled' },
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

  const getLeaveTypeLabel = (type) => {
    const labels = {
      sick_leave: 'Sick Leave',
      casual_leave: 'Casual Leave',
      earned_leave: 'Earned Leave',
      maternity_leave: 'Maternity Leave',
      paternity_leave: 'Paternity Leave',
      emergency_leave: 'Emergency Leave',
      unpaid_leave: 'Unpaid Leave',
    };
    return labels[type] || type;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatDateRange = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start.getMonth() === end.getMonth() && start.getFullYear() === end.getFullYear()) {
      return `${start.getDate()}-${end.getDate()} ${start.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`;
    }
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  };

  const pendingCount = teamLeaves.filter(leave => leave.status === 'pending').length;

  // Check user role
  if (user?.role !== 'manager' && user?.role !== 'admin') {
    return (
      <Alert severity="error">
        Access denied. Manager or Admin role required to view team leave requests.
      </Alert>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
            Team Leave Management
          </Typography>
          <Badge badgeContent={pendingCount} color="error">
            <TeamIcon fontSize="large" />
          </Badge>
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
            <Tab label="Leave Requests" />
            <Tab label="Team Calendar" />
          </Tabs>
        </Paper>

        {/* Tab Content */}
        {activeTab === 0 && (
          <Box>
            {/* Filters */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6">
                  Filter Leave Requests
                </Typography>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Button
                    variant="outlined"
                    startIcon={<FilterIcon />}
                    onClick={handleAdvancedFilter}
                  >
                    Advanced Filters
                  </Button>
                  <Button
                    variant="outlined"
                    startIcon={<ExportIcon />}
                    onClick={() => handleExport('excel')}
                    disabled={exportLoading || teamLeaves.length === 0}
                  >
                    {exportLoading ? <CircularProgress size={20} /> : 'Export Excel'}
                  </Button>
                </Box>
              </Box>
              <Grid container spacing={3} alignItems="center">
                <Grid item xs={12} sm={6} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>Status</InputLabel>
                    <Select
                      value={statusFilter}
                      label="Status"
                      onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setPage(1);
                      }}
                    >
                      <MenuItem value="all">All Status</MenuItem>
                      <MenuItem value="pending">
                        Pending {pendingCount > 0 && `(${pendingCount})`}
                      </MenuItem>
                      <MenuItem value="approved">Approved</MenuItem>
                      <MenuItem value="rejected">Rejected</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6} md={4}>
                  <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={() => {
                      setPage(1);
                      fetchTeamLeaves();
                    }}
                    disabled={loading}
                  >
                    Refresh
                  </Button>
                </Grid>
              </Grid>
            </Paper>

            {/* Bulk Actions Toolbar */}
            {selectedLeaves.length > 0 && (
              <Paper sx={{ mb: 2 }}>
                <Toolbar sx={{ backgroundColor: theme.palette.primary.light, color: 'white' }}>
                  <Typography variant="h6" sx={{ flex: '1 1 100%' }}>
                    {selectedLeaves.length} selected
                  </Typography>
                  <Tooltip title="Bulk Approve">
                    <IconButton
                      onClick={() => handleBulkAction('approved')}
                      sx={{ color: 'white', mr: 1 }}
                    >
                      <BulkApproveIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Bulk Reject">
                    <IconButton
                      onClick={() => handleBulkAction('rejected')}
                      sx={{ color: 'white' }}
                    >
                      <BulkRejectIcon />
                    </IconButton>
                  </Tooltip>
                </Toolbar>
              </Paper>
            )}

            {/* Leave Requests Table */}
            <Paper>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell padding="checkbox">
                        <Checkbox
                          indeterminate={selectedLeaves.length > 0 && selectedLeaves.length < teamLeaves.filter(l => l.status === 'pending').length}
                          checked={selectAll && teamLeaves.filter(l => l.status === 'pending').length > 0}
                          onChange={(e) => handleSelectAll(e.target.checked)}
                        />
                      </TableCell>
                      <TableCell>Employee</TableCell>
                      <TableCell>Leave Type</TableCell>
                      <TableCell>Dates</TableCell>
                      <TableCell>Days</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Applied On</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {loading && teamLeaves.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                          <CircularProgress />
                        </TableCell>
                      </TableRow>
                    ) : teamLeaves.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                          <Typography variant="body1" color="text.secondary">
                            No leave requests found
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      teamLeaves.map((leave) => (
                        <TableRow key={leave.id} hover>
                          <TableCell padding="checkbox">
                            <Checkbox
                              checked={selectedLeaves.includes(leave.id)}
                              onChange={(e) => handleSelectLeave(leave.id, e.target.checked)}
                              disabled={leave.status !== 'pending'}
                            />
                          </TableCell>
                          <TableCell>
                            <Box>
                              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                                {leave.employee_first_name} {leave.employee_last_name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {leave.department}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>{getLeaveTypeLabel(leave.leave_type)}</TableCell>
                          <TableCell>
                            {formatDateRange(leave.start_date, leave.end_date)}
                          </TableCell>
                          <TableCell>{leave.total_days}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              {getStatusChip(leave.status)}
                              {leave.status === 'pending' && detectConflicts(leave) && (
                                <Tooltip title="Team availability conflict detected">
                                  <ConflictIcon color="warning" fontSize="small" />
                                </Tooltip>
                              )}
                            </Box>
                          </TableCell>
                          <TableCell>{formatDate(leave.applied_at)}</TableCell>
                          <TableCell>
                            <Tooltip title="View Details">
                              <IconButton onClick={() => handleViewLeave(leave)}>
                                <ViewIcon />
                              </IconButton>
                            </Tooltip>
                            {leave.status === 'pending' && (
                              <>
                                <Tooltip title="Approve">
                                  <IconButton
                                    onClick={() => handleApprovalAction(leave, 'approved')}
                                    color="success"
                                  >
                                    <ApproveIcon />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Reject">
                                  <IconButton
                                    onClick={() => handleApprovalAction(leave, 'rejected')}
                                    color="error"
                                  >
                                    <RejectIcon />
                                  </IconButton>
                                </Tooltip>
                              </>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              {hasMore && !loading && (
                <Box sx={{ p: 2, textAlign: 'center' }}>
                  <Button onClick={() => setPage(prev => prev + 1)}>
                    Load More
                  </Button>
                </Box>
              )}
            </Paper>
          </Box>
        )}

        {activeTab === 1 && (
          <Box>
            {/* Calendar Controls */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom>
                Team Leave Calendar
              </Typography>
              <Grid container spacing={3} alignItems="center">
                <Grid item xs={12} sm={6} md={3}>
                  <DatePicker
                    label="Start Date"
                    value={calendarStartDate}
                    onChange={setCalendarStartDate}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        variant: 'outlined'
                      }
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <DatePicker
                    label="End Date"
                    value={calendarEndDate}
                    onChange={setCalendarEndDate}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        variant: 'outlined'
                      }
                    }}
                    minDate={calendarStartDate}
                  />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Button
                    variant="outlined"
                    startIcon={<RefreshIcon />}
                    onClick={fetchLeaveCalendar}
                    fullWidth
                  >
                    Refresh Calendar
                  </Button>
                </Grid>
              </Grid>
            </Paper>

            {/* Calendar View */}
            <Paper sx={{ p: 3 }}>
              {leaveCalendar.length === 0 ? (
                <Typography variant="body1" color="text.secondary" align="center" sx={{ py: 4 }}>
                  No approved leaves found for the selected period
                </Typography>
              ) : (
                <Grid container spacing={2}>
                  {leaveCalendar.map((leave) => (
                    <Grid item xs={12} sm={6} md={4} key={leave.id}>
                      <Card variant="outlined">
                        <CardContent>
                          <Typography variant="h6" component="div">
                            {leave.first_name} {leave.last_name}
                          </Typography>
                          <Typography color="text.secondary" gutterBottom>
                            {leave.department}
                          </Typography>
                          <Chip
                            label={getLeaveTypeLabel(leave.leave_type)}
                            size="small"
                            sx={{ mb: 1 }}
                          />
                          <Typography variant="body2">
                            {formatDateRange(leave.start_date, leave.end_date)}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {leave.total_days} days
                          </Typography>
                        </CardContent>
                      </Card>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Paper>
          </Box>
        )}

        {/* Approval Dialog */}
        <Dialog
          open={approvalDialogOpen}
          onClose={() => setApprovalDialogOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 4,
            }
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
              {approvalAction === 'approved' ? 'Approve' : 'Reject'} Leave Request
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
            {selectedLeave && (
              <Box sx={{ mb: 3 }}>
                <Typography variant="body1" gutterBottom>
                  <strong>Employee:</strong> {selectedLeave.employee_first_name} {selectedLeave.employee_last_name}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>Leave Type:</strong> {getLeaveTypeLabel(selectedLeave.leave_type)}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>Dates:</strong> {formatDateRange(selectedLeave.start_date, selectedLeave.end_date)}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>Total Days:</strong> {selectedLeave.total_days}
                </Typography>
                <Typography variant="body1" gutterBottom>
                  <strong>Reason:</strong> {selectedLeave.reason}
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

        {/* View Leave Dialog */}
        <Dialog
          open={viewDialogOpen}
          onClose={() => setViewDialogOpen(false)}
          maxWidth="md"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 4,
            }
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
              Leave Request Details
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
            {selectedLeave && (
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Employee</Typography>
                  <Typography variant="body1">
                    {selectedLeave.employee_first_name} {selectedLeave.employee_last_name}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Department</Typography>
                  <Typography variant="body1">{selectedLeave.department}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Leave Type</Typography>
                  <Typography variant="body1">{getLeaveTypeLabel(selectedLeave.leave_type)}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Status</Typography>
                  <Box sx={{ mt: 1 }}>{getStatusChip(selectedLeave.status)}</Box>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Start Date</Typography>
                  <Typography variant="body1">{formatDate(selectedLeave.start_date)}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">End Date</Typography>
                  <Typography variant="body1">{formatDate(selectedLeave.end_date)}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Total Days</Typography>
                  <Typography variant="body1">{selectedLeave.total_days}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="body2" color="text.secondary">Applied On</Typography>
                  <Typography variant="body1">{formatDate(selectedLeave.applied_at)}</Typography>
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">Reason</Typography>
                  <Typography variant="body1">{selectedLeave.reason}</Typography>
                </Grid>
                {selectedLeave.manager_comments && (
                  <Grid item xs={12}>
                    <Typography variant="body2" color="text.secondary">Manager Comments</Typography>
                    <Typography variant="body1">{selectedLeave.manager_comments}</Typography>
                  </Grid>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>

        {/* Bulk Action Dialog */}
        <Dialog
          open={bulkDialogOpen}
          onClose={() => setBulkDialogOpen(false)}
          maxWidth="sm"
          fullWidth
          PaperProps={{
            sx: {
              borderRadius: 4,
            }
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
              Bulk {bulkAction === 'approved' ? 'Approve' : 'Reject'} Leave Requests
            </Typography>
            <IconButton
              onClick={() => setBulkDialogOpen(false)}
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
            <Typography variant="body1" sx={{ mb: 3 }}>
              Are you sure you want to {bulkAction === 'approved' ? 'approve' : 'reject'} {selectedLeaves.length} leave request(s)?
            </Typography>
            <TextField
              label="Comments (Optional)"
              multiline
              rows={4}
              fullWidth
              value={bulkComments}
              onChange={(e) => setBulkComments(e.target.value)}
              placeholder={`Add ${bulkAction === 'approved' ? 'approval' : 'rejection'} comments for all selected requests...`}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setBulkDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleSubmitBulkAction}
              variant="contained"
              color={bulkAction === 'approved' ? 'success' : 'error'}
              disabled={loading}
            >
              {loading ? <CircularProgress size={20} /> : `${bulkAction === 'approved' ? 'Approve' : 'Reject'} ${selectedLeaves.length} Request(s)`}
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
            sx: {
              borderRadius: 4,
            }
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
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth sx={{ minWidth: '100%' }}>
                  <InputLabel>Department</InputLabel>
                  <Select
                    value={filters.department}
                    label="Department"
                    onChange={(e) => setFilters({ ...filters, department: e.target.value })}
                    displayEmpty
                    sx={{
                      '& .MuiSelect-select': {
                        minWidth: '100%',
                      },
                    }}
                  >
                    <MenuItem value="" disabled>
                      Select Department
                    </MenuItem>
                    <MenuItem value="Engineering">Engineering</MenuItem>
                    <MenuItem value="Human Resources">Human Resources</MenuItem>
                    <MenuItem value="Marketing">Marketing</MenuItem>
                    <MenuItem value="Sales">Sales</MenuItem>
                    <MenuItem value="Finance">Finance</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth sx={{ minWidth: '100%' }}>
                  <InputLabel>Leave Type</InputLabel>
                  <Select
                    value={filters.leaveType}
                    label="Leave Type"
                    onChange={(e) => setFilters({ ...filters, leaveType: e.target.value })}
                    displayEmpty
                    sx={{
                      '& .MuiSelect-select': {
                        minWidth: '100%',
                      },
                    }}
                  >
                    <MenuItem value="" disabled>
                      Select Leave Type
                    </MenuItem>
                    <MenuItem value="sick_leave">Sick Leave</MenuItem>
                    <MenuItem value="casual_leave">Casual Leave</MenuItem>
                    <MenuItem value="earned_leave">Earned Leave</MenuItem>
                    <MenuItem value="maternity_leave">Maternity Leave</MenuItem>
                    <MenuItem value="paternity_leave">Paternity Leave</MenuItem>
                    <MenuItem value="emergency_leave">Emergency Leave</MenuItem>
                    <MenuItem value="unpaid_leave">Unpaid Leave</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <DatePicker
                  label="Date From"
                  value={filters.dateFrom}
                  onChange={(date) => setFilters({ ...filters, dateFrom: date })}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      variant: 'outlined'
                    }
                  }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <DatePicker
                  label="Date To"
                  value={filters.dateTo}
                  onChange={(date) => setFilters({ ...filters, dateTo: date })}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      variant: 'outlined'
                    }
                  }}
                  minDate={filters.dateFrom || undefined}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Employee Name"
                  fullWidth
                  value={filters.employee}
                  onChange={(e) => setFilters({ ...filters, employee: e.target.value })}
                  placeholder="Search by employee name..."
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={clearFilters} color="inherit">
              Clear Filters
            </Button>
            <Button onClick={() => setFilterDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={applyFilters} variant="contained">
              Apply Filters
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default ManagerLeaves;