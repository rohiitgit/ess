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
  Grid,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  useTheme,
  alpha,
  Slide,
  Grow,
  Zoom,
  LinearProgress,
} from '@mui/material';
import {
  AccessTime,
  CheckCircle,
  Cancel,
  Schedule,
  TrendingUp,
  History,
  Edit as EditIcon,
  Save as SaveIcon,
  Close as CloseIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { attendanceService } from '../services/api';

const Attendance = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [todayAttendance, setTodayAttendance] = useState(null);
  const [canCheckIn, setCanCheckIn] = useState(false);
  const [canCheckOut, setCanCheckOut] = useState(false);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [stats, setStats] = useState(null);

  const [notesDialog, setNotesDialog] = useState({ open: false, attendance: null, notes: '' });

  useEffect(() => {
    fetchAttendanceData();
  }, []);

  const fetchAttendanceData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchTodayAttendance(),
        fetchAttendanceHistory(),
        fetchAttendanceStats()
      ]);
    } catch (err) {
      setError('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const fetchTodayAttendance = async () => {
    try {
      const response = await attendanceService.getTodayAttendance();
      setTodayAttendance(response.data.attendance);
      setCanCheckIn(response.data.canCheckIn);
      setCanCheckOut(response.data.canCheckOut);
    } catch (err) {
      throw err;
    }
  };

  const fetchAttendanceHistory = async () => {
    try {
      const response = await attendanceService.getMyAttendance();
      setAttendanceHistory(response.data.attendance);
    } catch (err) {
      throw err;
    }
  };

  const fetchAttendanceStats = async () => {
    try {
      const response = await attendanceService.getAttendanceStats();
      setStats(response.data.stats);
    } catch (err) {
      throw err;
    }
  };

  const handleCheckIn = async () => {
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await attendanceService.checkIn();
      setSuccess(response.data.message);
      await fetchTodayAttendance();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check in');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await attendanceService.checkOut();
      setSuccess(response.data.message);
      await fetchTodayAttendance();
      await fetchAttendanceStats(); // Refresh stats after checkout
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to check out');
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditNotes = (attendance) => {
    setNotesDialog({
      open: true,
      attendance,
      notes: attendance.notes || ''
    });
  };

  const handleSaveNotes = async () => {
    try {
      await attendanceService.updateAttendanceNotes(notesDialog.attendance.id, notesDialog.notes);
      setSuccess('Notes updated successfully');
      setNotesDialog({ open: false, attendance: null, notes: '' });
      await fetchAttendanceHistory();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update notes');
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return new Date(timeString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'present': return 'success';
      case 'absent': return 'error';
      case 'partial': return 'warning';
      case 'late': return 'info';
      default: return 'default';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'present': return <CheckCircle />;
      case 'absent': return <Cancel />;
      case 'partial': return <Schedule />;
      case 'late': return <AccessTime />;
      default: return <Schedule />;
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 2, sm: 3, md: 4 } }}>
      <Slide direction="down" in={!loading} timeout={800}>
        <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 2, sm: 3, md: 4 }, fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3rem' } }}>
          Attendance Management 📊
        </Typography>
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

      {/* Today's Attendance Card */}
      <Grow in={!loading} timeout={1000}>
        <Card
          sx={{
            mb: { xs: 2, sm: 3, md: 4 },
            background: theme.palette.gradient.primary,
            color: 'white',
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
            },
          }}
        >
          <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 }, position: 'relative', zIndex: 1 }}>
            <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 2, sm: 3 }, fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' } }}>
              Today's Attendance ⏰
            </Typography>

            <Grid container spacing={{ xs: 2, sm: 3, md: 4 }} alignItems="center">
              <Grid xs={12} md={7}>
                {todayAttendance ? (
                  <Grid container spacing={{ xs: 2, sm: 3 }}>
                    <Grid xs={4}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="caption" sx={{ opacity: 0.8 }} display="block">
                          Check-in
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                          {formatTime(todayAttendance.check_in_time)}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid xs={4}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="caption" sx={{ opacity: 0.8 }} display="block">
                          Check-out
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                          {formatTime(todayAttendance.check_out_time)}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid xs={4}>
                      <Box sx={{ textAlign: 'center' }}>
                        <Typography variant="caption" sx={{ opacity: 0.8 }} display="block">
                          Total Hours
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                          {todayAttendance.total_hours || '0'}h
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid xs={12}>
                      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                        <Chip
                          icon={getStatusIcon(todayAttendance.status)}
                          label={todayAttendance.status?.toUpperCase()}
                          sx={{
                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                            color: 'white',
                            fontWeight: 'bold',
                            fontSize: '0.875rem',
                          }}
                          size="medium"
                        />
                      </Box>
                    </Grid>
                  </Grid>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="h6" sx={{ opacity: 0.9, fontStyle: 'italic' }}>
                      No attendance record for today
                    </Typography>
                  </Box>
                )}
              </Grid>

              <Grid xs={12} md={5}>
                <Box display="flex" flexDirection="column" gap={2}>
                  {canCheckIn && (
                    <Button
                      variant="contained"
                      startIcon={actionLoading ? <CircularProgress size={20} color="inherit" /> : <CheckCircle />}
                      onClick={handleCheckIn}
                      disabled={actionLoading}
                      size="large"
                      sx={{
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        backdropFilter: 'blur(10px)',
                        color: 'white',
                        borderRadius: 3,
                        py: 1.5,
                        fontWeight: 'bold',
                        textTransform: 'none',
                        '&:hover': {
                          backgroundColor: 'rgba(255, 255, 255, 0.3)',
                        },
                      }}
                      fullWidth
                    >
                      {actionLoading ? 'Checking In...' : 'Check In'}
                    </Button>
                  )}

                  {canCheckOut && (
                    <Button
                      variant="contained"
                      startIcon={actionLoading ? <CircularProgress size={20} color="inherit" /> : <Schedule />}
                      onClick={handleCheckOut}
                      disabled={actionLoading}
                      size="large"
                      sx={{
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        backdropFilter: 'blur(10px)',
                        color: 'white',
                        borderRadius: 3,
                        py: 1.5,
                        fontWeight: 'bold',
                        textTransform: 'none',
                        '&:hover': {
                          backgroundColor: 'rgba(255, 255, 255, 0.3)',
                        },
                      }}
                      fullWidth
                    >
                      {actionLoading ? 'Checking Out...' : 'Check Out'}
                    </Button>
                  )}
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grow>

      {/* Attendance Statistics */}
      {stats && (
        <Slide direction="up" in={!loading} timeout={1200}>
          <Box sx={{ mb: { xs: 2, sm: 3, md: 4 } }}>
            <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 2, sm: 3 }, fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' } }}>
              Monthly Statistics 📈
            </Typography>

            <Grid container spacing={{ xs: 2, sm: 3 }}>
              <Grid xs={6} md={3}>
                <Zoom in={!loading} timeout={1400} style={{ transitionDelay: '100ms' }}>
                  <Card
                    sx={{
                      background: theme.palette.gradient.info,
                      color: 'white',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        transform: 'translateY(-8px) scale(1.02)',
                        transition: 'all 0.3s ease',
                      },
                    }}
                  >
                    <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                      <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 1, fontSize: { xs: '2rem', sm: '3rem', md: '3.75rem' } }}>
                        {stats.total_days}
                      </Typography>
                      <Typography variant="h6" sx={{ opacity: 0.9, fontSize: { xs: '0.875rem', sm: '1.25rem' } }}>
                        Total Days
                      </Typography>
                    </CardContent>
                  </Card>
                </Zoom>
              </Grid>

              <Grid xs={6} md={3}>
                <Zoom in={!loading} timeout={1400} style={{ transitionDelay: '200ms' }}>
                  <Card
                    sx={{
                      background: theme.palette.gradient.success,
                      color: 'white',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        transform: 'translateY(-8px) scale(1.02)',
                        transition: 'all 0.3s ease',
                      },
                    }}
                  >
                    <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                      <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 1, fontSize: { xs: '2rem', sm: '3rem', md: '3.75rem' } }}>
                        {stats.present_days}
                      </Typography>
                      <Typography variant="h6" sx={{ opacity: 0.9, fontSize: { xs: '0.875rem', sm: '1.25rem' } }}>
                        Present Days
                      </Typography>
                    </CardContent>
                  </Card>
                </Zoom>
              </Grid>

              <Grid xs={6} md={3}>
                <Zoom in={!loading} timeout={1400} style={{ transitionDelay: '300ms' }}>
                  <Card
                    sx={{
                      background: theme.palette.gradient.secondary,
                      color: 'white',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        transform: 'translateY(-8px) scale(1.02)',
                        transition: 'all 0.3s ease',
                      },
                    }}
                  >
                    <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 }, position: 'relative' }}>
                      <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 1, fontSize: { xs: '2rem', sm: '3rem', md: '3.75rem' } }}>
                        {stats.attendance_percentage}%
                      </Typography>
                      <Typography variant="h6" sx={{ opacity: 0.9, mb: 2, fontSize: { xs: '0.875rem', sm: '1.25rem' } }}>
                        Attendance Rate
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={stats.attendance_percentage}
                        sx={{
                          backgroundColor: 'rgba(255, 255, 255, 0.3)',
                          '& .MuiLinearProgress-bar': {
                            backgroundColor: 'white',
                          },
                        }}
                      />
                    </CardContent>
                  </Card>
                </Zoom>
              </Grid>

              <Grid xs={6} md={3}>
                <Zoom in={!loading} timeout={1400} style={{ transitionDelay: '400ms' }}>
                  <Card
                    sx={{
                      background: theme.palette.gradient.warning,
                      color: 'white',
                      position: 'relative',
                      overflow: 'hidden',
                      '&:hover': {
                        transform: 'translateY(-8px) scale(1.02)',
                        transition: 'all 0.3s ease',
                      },
                    }}
                  >
                    <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                      <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 1, fontSize: { xs: '2rem', sm: '3rem', md: '3.75rem' } }}>
                        {stats.average_hours}h
                      </Typography>
                      <Typography variant="h6" sx={{ opacity: 0.9, fontSize: { xs: '0.875rem', sm: '1.25rem' } }}>
                        Avg. Hours/Day
                      </Typography>
                    </CardContent>
                  </Card>
                </Zoom>
              </Grid>
            </Grid>
          </Box>
        </Slide>
      )}

      {/* Attendance History */}
      <Grow in={!loading} timeout={1600}>
        <Card sx={{ overflow: 'hidden' }}>
          <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
            <Box display="flex" flexDirection={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} mb={{ xs: 2, sm: 3, md: 4 }} gap={{ xs: 2, sm: 0 }}>
              <Typography variant="h4" sx={{ fontWeight: 'bold', fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' } }}>
                Recent Attendance History 📋
              </Typography>
              <Button
                startIcon={<History />}
                onClick={() => window.location.reload()}
                variant="outlined"
                sx={{
                  borderRadius: 3,
                  textTransform: 'none',
                  fontWeight: 'bold',
                  width: { xs: '100%', sm: 'auto' },
                }}
              >
                Refresh
              </Button>
            </Box>

            <TableContainer
              sx={{
                borderRadius: 3,
                '& .MuiTableHead-root': {
                  background: theme.palette.gradient.primary,
                },
                '& .MuiTableHead-root .MuiTableCell-root': {
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '1rem',
                },
                '& .MuiTableRow-root:nth-of-type(even)': {
                  backgroundColor: alpha(theme.palette.primary.main, 0.05),
                },
                '& .MuiTableRow-root:hover': {
                  backgroundColor: alpha(theme.palette.primary.main, 0.08),
                  transform: 'scale(1.002)',
                  transition: 'all 0.2s ease',
                },
              }}
            >
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Check In</TableCell>
                    <TableCell>Check Out</TableCell>
                    <TableCell>Total Hours</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Notes</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {attendanceHistory.map((record, index) => (
                    <Zoom in={!loading} timeout={1800 + index * 100} style={{ transitionDelay: `${index * 50}ms` }} key={record.id}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 'medium' }}>{formatDate(record.date)}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <CheckCircle sx={{ color: theme.palette.success.main, fontSize: 16 }} />
                            {formatTime(record.check_in_time)}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Schedule sx={{ color: theme.palette.warning.main, fontSize: 16 }} />
                            {formatTime(record.check_out_time)}
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 'bold' }}>{record.total_hours || '0'} hrs</TableCell>
                        <TableCell>
                          <Chip
                            icon={getStatusIcon(record.status)}
                            label={record.status?.toUpperCase()}
                            color={getStatusColor(record.status)}
                            size="small"
                            sx={{
                              borderRadius: 2,
                              fontWeight: 'bold',
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          {record.notes ? (
                            <Typography variant="body2" noWrap sx={{ maxWidth: 150, fontStyle: 'italic' }}>
                              {record.notes}
                            </Typography>
                          ) : (
                            <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                              No notes
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <IconButton
                            size="small"
                            onClick={() => handleEditNotes(record)}
                            title="Edit Notes"
                            sx={{
                              backgroundColor: alpha(theme.palette.primary.main, 0.1),
                              color: theme.palette.primary.main,
                              '&:hover': {
                                backgroundColor: alpha(theme.palette.primary.main, 0.2),
                                transform: 'scale(1.1)',
                              },
                            }}
                          >
                            <EditIcon />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    </Zoom>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {attendanceHistory.length === 0 && (
              <Box textAlign="center" py={8}>
                <AccessTime sx={{ fontSize: 64, color: theme.palette.grey[400], mb: 2 }} />
                <Typography variant="h6" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                  No attendance records found
                </Typography>
              </Box>
            )}
          </CardContent>
        </Card>
      </Grow>

      {/* Notes Dialog */}
      <Dialog
        open={notesDialog.open}
        onClose={() => setNotesDialog({ ...notesDialog, open: false })}
        maxWidth="sm"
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
            Edit Attendance Notes
          </Typography>
          <IconButton
            onClick={() => setNotesDialog({ ...notesDialog, open: false })}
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
          <Typography variant="body1" color="text.secondary" gutterBottom sx={{ mb: { xs: 2, sm: 3 } }}>
            Date: <strong>{notesDialog.attendance && formatDate(notesDialog.attendance.date)}</strong>
          </Typography>

          <TextField
            fullWidth
            label="Notes"
            multiline
            rows={4}
            value={notesDialog.notes}
            onChange={(e) => setNotesDialog({ ...notesDialog, notes: e.target.value })}
            placeholder="Add notes about this attendance record..."
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
              },
            }}
          />
        </DialogContent>

        <DialogActions sx={{ p: { xs: 2, sm: 3 }, gap: 2, flexDirection: { xs: 'column', sm: 'row' } }}>
          <Button
            onClick={() => setNotesDialog({ ...notesDialog, open: false })}
            variant="outlined"
            sx={{
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 'bold',
              width: { xs: '100%', sm: 'auto' },
            }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSaveNotes}
            variant="contained"
            startIcon={<SaveIcon />}
            disabled={!notesDialog.notes.trim()}
            sx={{
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 'bold',
              background: theme.palette.gradient.primary,
              width: { xs: '100%', sm: 'auto' },
              '&:hover': {
                background: theme.palette.gradient.primary,
                filter: 'brightness(1.1)',
              },
            }}
          >
            Save Notes
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Attendance;