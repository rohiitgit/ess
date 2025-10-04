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
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import {
  DatePicker,
  LocalizationProvider,
} from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Add as AddIcon,
  CalendarToday as CalendarIcon,
  CheckCircle as ApprovedIcon,
  Cancel as RejectedIcon,
  Schedule as PendingIcon,
  Block as CancelledIcon,
  Refresh as RefreshIcon,
  Visibility as ViewIcon,
  Edit as EditIcon,
  Delete as CancelIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import { leaveService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const Leaves = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [leaves, setLeaves] = useState([]);
  const [stats, setStats] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Dialog states
  const [applyDialogOpen, setApplyDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    leaveType: '',
    startDate: null,
    endDate: null,
    reason: '',
  });

  // Pagination
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    fetchLeaves();
    fetchStats();
  }, [page]);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await leaveService.getMyLeaves(page, 20);

      if (page === 1) {
        setLeaves(response.data.leaves);
      } else {
        setLeaves(prev => [...prev, ...response.data.leaves]);
      }

      setHasMore(response.data.leaves.length === 20);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch leave requests');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await leaveService.getLeaveStats();
      setStats(response.data.stats);
    } catch (err) {
      console.error('Failed to fetch leave stats:', err);
    }
  };

  const handleApplyLeave = async () => {
    try {
      setLoading(true);
      setError('');

      // Validate form
      if (!formData.leaveType || !formData.startDate || !formData.endDate || !formData.reason.trim()) {
        setError('Please fill in all required fields');
        setLoading(false);
        return;
      }

      if (formData.reason.trim().length < 10) {
        setError('Reason must be at least 10 characters long');
        setLoading(false);
        return;
      }

      if (formData.reason.trim().length > 500) {
        setError('Reason must not exceed 500 characters');
        setLoading(false);
        return;
      }

      if (formData.startDate > formData.endDate) {
        setError('End date must be after start date');
        setLoading(false);
        return;
      }

      const leaveData = {
        leaveType: formData.leaveType,
        startDate: formData.startDate.toISOString().split('T')[0],
        endDate: formData.endDate.toISOString().split('T')[0],
        reason: formData.reason.trim(),
      };

      console.log('Sending leave data:', leaveData);
      await leaveService.applyLeave(leaveData);
      setSuccess('Leave request submitted successfully');
      setApplyDialogOpen(false);

      // Reset form
      setFormData({
        leaveType: '',
        startDate: null,
        endDate: null,
        reason: '',
      });

      // Refresh data
      setPage(1);
      fetchLeaves();
      fetchStats();
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to submit leave request';
      const validationErrors = err.response?.data?.errors;
      if (validationErrors && Array.isArray(validationErrors)) {
        const errorDetails = validationErrors.map(e => e.message).join(', ');
        setError(`${errorMsg}: ${errorDetails}`);
      } else {
        setError(errorMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancelLeave = async (id) => {
    try {
      setLoading(true);
      await leaveService.cancelLeave(id);
      setSuccess('Leave request cancelled successfully');
      fetchLeaves();
      fetchStats();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel leave request');
    } finally {
      setLoading(false);
    }
  };

  const handleViewLeave = async (leave) => {
    setSelectedLeave(leave);
    setViewDialogOpen(true);
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      pending: { icon: <PendingIcon />, color: 'warning', label: 'Pending' },
      approved: { icon: <ApprovedIcon />, color: 'success', label: 'Approved' },
      rejected: { icon: <RejectedIcon />, color: 'error', label: 'Rejected' },
      cancelled: { icon: <CancelledIcon />, color: 'default', label: 'Cancelled' },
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

  const calculateTotalDays = () => {
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);
      const totalDays = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
      return totalDays > 0 ? totalDays : 0;
    }
    return 0;
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* Header */}
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' }, mb: { xs: 2, sm: 3 }, gap: { xs: 2, sm: 0 } }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold', fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' } }}>
            Leave Management
          </Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setApplyDialogOpen(true)}
            sx={{ width: { xs: '100%', sm: 'auto' } }}
          >
            Apply for Leave
          </Button>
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

        {/* Leave Statistics */}
        {stats.length > 0 && (
          <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 2, sm: 3 } }}>
            {stats.map((stat) => (
              <Grid item xs={12} sm={6} md={3} key={stat.leave_type}>
                <Card>
                  <CardContent sx={{ p: { xs: 2, sm: 2.5, md: 3 } }}>
                    <Typography variant="h6" component="div" sx={{ mb: 1, fontSize: { xs: '1.125rem', sm: '1.25rem' } }}>
                      {getLeaveTypeLabel(stat.leave_type)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Approved: {stat.approved_days} days
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Pending: {stat.pending_days} days
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Total Requests: {stat.total_requests}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Leave Requests Table */}
        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Leave Type</TableCell>
                  <TableCell>Start Date</TableCell>
                  <TableCell>End Date</TableCell>
                  <TableCell>Days</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Applied On</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && leaves.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <CircularProgress />
                    </TableCell>
                  </TableRow>
                ) : leaves.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body1" color="text.secondary">
                        No leave requests found
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  leaves.map((leave) => (
                    <TableRow key={leave.id} hover>
                      <TableCell>{getLeaveTypeLabel(leave.leave_type)}</TableCell>
                      <TableCell>{formatDate(leave.start_date)}</TableCell>
                      <TableCell>{formatDate(leave.end_date)}</TableCell>
                      <TableCell>{leave.total_days}</TableCell>
                      <TableCell>{getStatusChip(leave.status)}</TableCell>
                      <TableCell>{formatDate(leave.applied_at)}</TableCell>
                      <TableCell>
                        <Tooltip title="View Details">
                          <IconButton onClick={() => handleViewLeave(leave)}>
                            <ViewIcon />
                          </IconButton>
                        </Tooltip>
                        {leave.status === 'pending' && (
                          <Tooltip title="Cancel Request">
                            <IconButton
                              onClick={() => handleCancelLeave(leave.id)}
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

          {hasMore && !loading && (
            <Box sx={{ p: 2, textAlign: 'center' }}>
              <Button onClick={() => setPage(prev => prev + 1)}>
                Load More
              </Button>
            </Box>
          )}
        </Paper>

        {/* Apply Leave Dialog */}
        <Dialog
          open={applyDialogOpen}
          onClose={() => setApplyDialogOpen(false)}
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
              Apply for Leave
            </Typography>
            <IconButton
              onClick={() => setApplyDialogOpen(false)}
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
          <DialogContent sx={{ pt: { xs: 2, sm: 3 } }}>
            <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mt: 1 }}>
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth sx={{ minWidth: '100%' }}>
                  <InputLabel>Leave Type</InputLabel>
                  <Select
                    value={formData.leaveType}
                    label="Leave Type"
                    onChange={(e) => setFormData({ ...formData, leaveType: e.target.value })}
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
                <Typography variant="body1" sx={{ mt: 2 }}>
                  Total Days: {calculateTotalDays()}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <DatePicker
                  label="Start Date"
                  value={formData.startDate}
                  onChange={(date) => setFormData({ ...formData, startDate: date })}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      variant: 'outlined'
                    }
                  }}
                  minDate={new Date()}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <DatePicker
                  label="End Date"
                  value={formData.endDate}
                  onChange={(date) => setFormData({ ...formData, endDate: date })}
                  slotProps={{
                    textField: {
                      fullWidth: true,
                      variant: 'outlined'
                    }
                  }}
                  minDate={formData.startDate || new Date()}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  label="Reason"
                  multiline
                  rows={4}
                  fullWidth
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Please provide reason for leave (minimum 10 characters)..."
                  helperText={`${formData.reason.length}/500 characters (minimum 10 required)`}
                  error={formData.reason.length > 0 && formData.reason.trim().length < 10}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions sx={{ p: { xs: 2, sm: 3 }, gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
            <Button
              onClick={() => setApplyDialogOpen(false)}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleApplyLeave}
              variant="contained"
              disabled={loading}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              {loading ? <CircularProgress size={20} /> : 'Submit Request'}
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
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                },
              }}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ pt: { xs: 2, sm: 3 } }}>
            {selectedLeave && (
              <Grid container spacing={{ xs: 2, sm: 2 }} sx={{ mt: 1 }}>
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
                {selectedLeave.manager_first_name && (
                  <Grid item xs={12}>
                    <Typography variant="body2" color="text.secondary">Manager</Typography>
                    <Typography variant="body1">
                      {selectedLeave.manager_first_name} {selectedLeave.manager_last_name}
                    </Typography>
                  </Grid>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions sx={{ p: { xs: 2, sm: 3 } }}>
            <Button
              onClick={() => setViewDialogOpen(false)}
              sx={{ width: { xs: '100%', sm: 'auto' } }}
            >
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default Leaves;