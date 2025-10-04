import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Paper,
  Chip,
  CircularProgress,
  Alert,
  CardActions,
  Grid,
  useTheme,
  alpha,
  Zoom,
  Grow,
  Slide,
} from '@mui/material';
import {
  Person as PersonIcon,
  Description as DocumentIcon,
  Notifications as NotificationIcon,
  TrendingUp as TrendingUpIcon,
  AccessTime as AttendanceIcon,
  CheckCircle as CheckInIcon,
  Schedule as CheckOutIcon,
  EventNote as LeaveIcon,
  Assignment as HRDocIcon,
  AdminPanelSettings as AdminIcon,
  Assessment as TemplateIcon,
  BarChart as AnalyticsIcon,
  Group as UsersIcon,
  Security as SecurityIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { attendanceService, leaveService, hrDocumentService } from '../services/api';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    documents: 0,
    pendingTasks: 0,
    notifications: 0,
  });
  const [animatedStats, setAnimatedStats] = useState({
    documents: 0,
    pendingTasks: 0,
    notifications: 0,
  });

  const [todayAttendance, setTodayAttendance] = useState(null);
  const [canCheckIn, setCanCheckIn] = useState(false);
  const [canCheckOut, setCanCheckOut] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  // Leave management state
  const [leaveStats, setLeaveStats] = useState(null);
  const [pendingLeaves, setPendingLeaves] = useState(0);

  // Manager-specific state
  const [teamPendingLeaves, setTeamPendingLeaves] = useState([]);
  const [teamLeaveStats, setTeamLeaveStats] = useState(null);
  const [teamAvailability, setTeamAvailability] = useState([]);

  // Admin-specific state
  const [adminStats, setAdminStats] = useState(null);
  const [hrDocumentStats, setHrDocumentStats] = useState(null);
  const [systemMetrics, setSystemMetrics] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStats({
        documents: 3,
        pendingTasks: 1,
        notifications: 2,
      });
      setLoading(false);
    }, 1000);

    fetchTodayAttendance();
    fetchLeaveData();

    // Fetch admin data if user is admin
    if (user?.role === 'admin') {
      fetchAdminDashboardData();
    }

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loading) {
      const animateNumber = (key, targetValue) => {
        let current = 0;
        const increment = targetValue / 30;
        const timer = setInterval(() => {
          current += increment;
          if (current >= targetValue) {
            current = targetValue;
            clearInterval(timer);
          }
          setAnimatedStats(prev => ({ ...prev, [key]: Math.floor(current) }));
        }, 50);
      };

      Object.entries(stats).forEach(([key, value]) => {
        animateNumber(key, value);
      });
    }
  }, [stats, loading]);

  const fetchTodayAttendance = async () => {
    try {
      const response = await attendanceService.getTodayAttendance();
      setTodayAttendance(response.data.attendance);
      setCanCheckIn(response.data.canCheckIn);
      setCanCheckOut(response.data.canCheckOut);
    } catch (err) {
      // Silently fail for dashboard
    }
  };

  const fetchLeaveData = async () => {
    try {
      // Fetch leave statistics
      const statsResponse = await leaveService.getLeaveStats();
      setLeaveStats(statsResponse.data.stats);

      // Count pending leaves for this year
      const pendingCount = statsResponse.data.stats.reduce((total, stat) => total + (stat.pending_days || 0), 0);
      setPendingLeaves(pendingCount);

      // If user is manager/admin, fetch comprehensive team data
      if (user?.role === 'manager' || user?.role === 'admin') {
        // Fetch pending team leave requests
        const teamPendingResponse = await leaveService.getTeamLeaves('pending', 1, 20);
        setTeamPendingLeaves(teamPendingResponse.data.leaves || []);

        // Fetch team leave calendar for current month to check availability
        const now = new Date();
        const startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        const endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

        const calendarResponse = await leaveService.getTeamLeaveCalendar(startDate, endDate);
        setTeamAvailability(calendarResponse.data.calendar || []);

        // Generate team leave statistics
        const teamStats = {
          totalPending: teamPendingResponse.data.leaves?.length || 0,
          totalOnLeave: calendarResponse.data.calendar?.filter(leave => {
            const today = new Date().toISOString().split('T')[0];
            return leave.start_date <= today && leave.end_date >= today;
          }).length || 0,
          urgentRequests: teamPendingResponse.data.leaves?.filter(leave => {
            const applyDate = new Date(leave.applied_at);
            const daysSinceApplied = Math.floor((new Date() - applyDate) / (1000 * 60 * 60 * 24));
            return daysSinceApplied >= 3; // Urgent if pending for 3+ days
          }).length || 0
        };
        setTeamLeaveStats(teamStats);
      }
    } catch (err) {
      // Silently fail for dashboard
    }
  };

  const fetchAdminDashboardData = async () => {
    try {
      // Fetch HR document statistics
      const hrStatsResponse = await hrDocumentService.getHRRequestStats();
      setHrDocumentStats(hrStatsResponse.data.stats);

      // Generate system metrics (these would come from a dedicated admin API in a real system)
      const systemData = {
        totalUsers: 150, // This would come from an admin API
        activeTemplates: 5,
        totalRequests: hrStatsResponse.data.stats?.total_requests || 0,
        systemUptime: '99.9%',
        avgResponseTime: '1.2s'
      };
      setSystemMetrics(systemData);

      // Generate admin-specific statistics
      const adminData = {
        pendingApprovals: hrStatsResponse.data.stats?.pending || 0,
        documentsGenerated: hrStatsResponse.data.stats?.generated || 0,
        rejectedRequests: hrStatsResponse.data.stats?.rejected || 0,
        approvalRate: hrStatsResponse.data.stats?.total_requests > 0
          ? Math.round(((hrStatsResponse.data.stats?.approved || 0) / hrStatsResponse.data.stats?.total_requests) * 100)
          : 0
      };
      setAdminStats(adminData);
    } catch (err) {
      console.error('Failed to fetch admin dashboard data:', err);
    }
  };

  const handleQuickCheckIn = async () => {
    setAttendanceLoading(true);
    try {
      await attendanceService.checkIn();
      await fetchTodayAttendance();
    } catch (err) {
      // Handle error silently or show notification
    } finally {
      setAttendanceLoading(false);
    }
  };

  const handleQuickCheckOut = async () => {
    setAttendanceLoading(true);
    try {
      await attendanceService.checkOut();
      await fetchTodayAttendance();
    } catch (err) {
      // Handle error silently or show notification
    } finally {
      setAttendanceLoading(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
        <CircularProgress />
      </Box>
    );
  }


  const statCards = [
    {
      title: 'Documents',
      value: animatedStats.documents,
      icon: <DocumentIcon />,
      color: theme.palette.info.main,
      gradient: theme.palette.gradient.info,
      bgColor: alpha(theme.palette.info.main, 0.1),
    },
    {
      title: 'Pending Tasks',
      value: animatedStats.pendingTasks,
      icon: <TrendingUpIcon />,
      color: theme.palette.warning.main,
      gradient: theme.palette.gradient.warning,
      bgColor: alpha(theme.palette.warning.main, 0.1),
    },
    {
      title: 'Notifications',
      value: animatedStats.notifications,
      icon: <NotificationIcon />,
      color: theme.palette.success.main,
      gradient: theme.palette.gradient.success,
      bgColor: alpha(theme.palette.success.main, 0.1),
    },
  ];

  return (
    <Box>
      {/* Welcome Section */}
      <Slide direction="down" in={!loading} timeout={800}>
        <Paper
          sx={{
            p: { xs: 2, sm: 3, md: 4 },
            mb: { xs: 2, sm: 3, md: 4 },
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: { xs: 2, sm: 3, md: 4 },
            position: 'relative',
            overflow: 'hidden',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'url("data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.1"%3E%3Ccircle cx="30" cy="30" r="4"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
              opacity: 0.3,
            }
          }}
        >
          <Box sx={{ position: 'relative', zIndex: 1 }}>
            <Typography variant="h3" gutterBottom sx={{ fontWeight: 'bold', mb: 1, fontSize: { xs: '1.75rem', sm: '2.5rem', md: '3rem' } }}>
              Welcome back, {user?.first_name}! 👋
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 }, flexWrap: 'wrap' }}>
              <Typography variant="h6" sx={{ opacity: 0.9, fontSize: { xs: '0.9rem', sm: '1rem', md: '1.25rem' } }}>
                {user?.designation} • {user?.department}
              </Typography>
              <Chip
                label={user?.role?.toUpperCase()}
                size="medium"
                sx={{
                  backgroundColor: 'rgba(255,255,255,0.25)',
                  color: 'white',
                  fontWeight: 'bold',
                  backdropFilter: 'blur(10px)',
                }}
              />
            </Box>
          </Box>
        </Paper>
      </Slide>

      {/* Quick Attendance Actions */}
      <Grow in={!loading} timeout={1000}>
        <Card sx={{ mb: { xs: 2, sm: 3, md: 4 }, overflow: 'visible' }}>
          <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
            <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 2, sm: 3 }, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
              Today's Attendance
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 2, sm: 3 }, flexWrap: 'wrap' }}>
              {todayAttendance ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 4, mr: 'auto', flexWrap: 'wrap' }}>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Check-in
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: theme.palette.success.main }}>
                      {todayAttendance.check_in_time ? new Date(todayAttendance.check_in_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Check-out
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: theme.palette.warning.main }}>
                      {todayAttendance.check_out_time ? new Date(todayAttendance.check_out_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Total Hours
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: theme.palette.primary.main }}>
                      {todayAttendance.total_hours || '0'}h
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Typography variant="body1" color="text.secondary" sx={{ mr: 'auto', fontStyle: 'italic' }}>
                  No attendance record for today
                </Typography>
              )}

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                {canCheckIn && (
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={attendanceLoading ? <CircularProgress size={20} color="inherit" /> : <CheckInIcon />}
                    onClick={handleQuickCheckIn}
                    disabled={attendanceLoading}
                    size="large"
                    sx={{
                      borderRadius: 3,
                      px: 3,
                      py: 1.5,
                      textTransform: 'none',
                      fontWeight: 'bold',
                    }}
                  >
                    Check In
                  </Button>
                )}

                {canCheckOut && (
                  <Button
                    variant="contained"
                    color="warning"
                    startIcon={attendanceLoading ? <CircularProgress size={20} color="inherit" /> : <CheckOutIcon />}
                    onClick={handleQuickCheckOut}
                    disabled={attendanceLoading}
                    size="large"
                    sx={{
                      borderRadius: 3,
                      px: 3,
                      py: 1.5,
                      textTransform: 'none',
                      fontWeight: 'bold',
                    }}
                  >
                    Check Out
                  </Button>
                )}

                <Button
                  variant="outlined"
                  startIcon={<AttendanceIcon />}
                  onClick={() => navigate('/attendance')}
                  size="large"
                  sx={{
                    borderRadius: 3,
                    px: 3,
                    py: 1.5,
                    textTransform: 'none',
                    fontWeight: 'bold',
                  }}
                >
                  View Details
                </Button>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Grow>

      {/* Leave Summary */}
      {leaveStats && leaveStats.length > 0 && (
        <Grow in={!loading} timeout={1100}>
          <Card sx={{ mb: { xs: 2, sm: 3, md: 4 }, overflow: 'visible' }}>
            <CardContent sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: { xs: 2, sm: 3 }, flexWrap: 'wrap', gap: 2 }}>
                <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 0, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
                  Leave Summary ({new Date().getFullYear()})
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<LeaveIcon />}
                  onClick={() => navigate('/leaves')}
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    fontWeight: 'bold',
                    width: { xs: '100%', sm: 'auto' },
                  }}
                >
                  Apply Leave
                </Button>
              </Box>

              <Grid container spacing={{ xs: 2, sm: 3 }}>
                {leaveStats.map((stat, index) => (
                  <Grid item xs={12} sm={6} md={3} key={stat.leave_type}>
                    <Card
                      sx={{
                        height: '100%',
                        border: `2px solid ${theme.palette.divider}`,
                        '&:hover': {
                          borderColor: theme.palette.primary.main,
                          transform: 'translateY(-2px)',
                          transition: 'all 0.3s ease',
                        }
                      }}
                    >
                      <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2, textTransform: 'capitalize' }}>
                          {stat.leave_type.replace('_', ' ')}
                        </Typography>
                        <Box sx={{ display: 'flex', justifyContent: 'space-around', mb: 2 }}>
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 'bold', color: theme.palette.success.main }}>
                              {stat.approved_days || 0}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Approved
                            </Typography>
                          </Box>
                          <Box>
                            <Typography variant="h6" sx={{ fontWeight: 'bold', color: theme.palette.warning.main }}>
                              {stat.pending_days || 0}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              Pending
                            </Typography>
                          </Box>
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                          Total Requests: {stat.total_requests || 0}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>

              {pendingLeaves > 0 && (
                <Alert
                  severity="info"
                  sx={{ mt: 3 }}
                  action={
                    <Button
                      color="inherit"
                      size="small"
                      onClick={() => navigate('/leaves')}
                      sx={{ textTransform: 'none' }}
                    >
                      View Details
                    </Button>
                  }
                >
                  You have {pendingLeaves} day(s) of leave requests pending approval.
                </Alert>
              )}
            </CardContent>
          </Card>
        </Grow>
      )}

      {/* Manager Team Leave Dashboard */}
      {(user?.role === 'manager' || user?.role === 'admin') && teamLeaveStats && (
        <Grow in={!loading} timeout={1200}>
          <Box sx={{ mb: { xs: 2, sm: 3, md: 4 } }}>
            <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: { xs: 2, sm: 3 }, fontSize: { xs: '1.25rem', sm: '1.5rem' } }}>
              Team Leave Management
            </Typography>

            {/* Manager Quick Stats */}
            <Grid container spacing={{ xs: 2, sm: 3 }} sx={{ mb: { xs: 2, sm: 3, md: 4 } }}>
              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {teamLeaveStats.totalPending}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Pending Approvals
                    </Typography>
                    {teamLeaveStats.urgentRequests > 0 && (
                      <Chip
                        label={`${teamLeaveStats.urgentRequests} Urgent`}
                        size="small"
                        sx={{
                          mt: 1,
                          backgroundColor: 'rgba(255,255,255,0.2)',
                          color: 'white'
                        }}
                      />
                    )}
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #4ecdc4 0%, #44a08d 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {teamLeaveStats.totalOnLeave}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Currently on Leave
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #45b7d1 0%, #096dd9 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {teamAvailability.length}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Total Team Size
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: { xs: 2, sm: 3 } }}>
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {Math.round(((teamAvailability.length - teamLeaveStats.totalOnLeave) / Math.max(teamAvailability.length, 1)) * 100)}%
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Team Available
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Pending Approvals List */}
            {teamPendingLeaves.length > 0 && (
              <Card sx={{ mb: { xs: 2, sm: 3 } }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: { xs: 2, sm: 3 }, flexWrap: 'wrap', gap: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', fontSize: { xs: '1rem', sm: '1.25rem' } }}>
                      Recent Leave Requests Awaiting Approval
                    </Typography>
                    <Button
                      variant="contained"
                      onClick={() => navigate('/manager/leaves')}
                      sx={{ textTransform: 'none', width: { xs: '100%', sm: 'auto' } }}
                    >
                      View All
                    </Button>
                  </Box>

                  <Grid container spacing={{ xs: 1.5, sm: 2 }}>
                    {teamPendingLeaves.slice(0, 6).map((leave, index) => (
                      <Grid item xs={12} md={6} key={leave.id}>
                        <Paper
                          sx={{
                            p: 2,
                            border: '1px solid',
                            borderColor: theme.palette.divider,
                            '&:hover': {
                              borderColor: theme.palette.primary.main,
                              transform: 'translateY(-2px)',
                              transition: 'all 0.3s ease'
                            }
                          }}
                        >
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                            <Box>
                              <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                                {leave.employee_first_name} {leave.employee_last_name}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {leave.department}
                              </Typography>
                            </Box>
                            {(() => {
                              const applyDate = new Date(leave.applied_at);
                              const daysSinceApplied = Math.floor((new Date() - applyDate) / (1000 * 60 * 60 * 24));
                              return daysSinceApplied >= 3 ? (
                                <Chip
                                  label="Urgent"
                                  color="error"
                                  size="small"
                                />
                              ) : null;
                            })()}
                          </Box>
                          <Typography variant="body2" sx={{ mb: 1 }}>
                            {leave.leave_type.replace('_', ' ')} • {leave.total_days} day(s)
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {new Date(leave.start_date).toLocaleDateString()} - {new Date(leave.end_date).toLocaleDateString()}
                          </Typography>
                        </Paper>
                      </Grid>
                    ))}
                  </Grid>
                </CardContent>
              </Card>
            )}
          </Box>
        </Grow>
      )}

      {/* Admin System Overview */}
      {user?.role === 'admin' && adminStats && (
        <Grow in={!loading} timeout={1300}>
          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold', mb: 3 }}>
              System Administration Overview
            </Typography>

            {/* Admin System Stats */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <AdminIcon sx={{ fontSize: 40, mb: 2, opacity: 0.9 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {systemMetrics?.totalUsers || 0}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Total Users
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <TemplateIcon sx={{ fontSize: 40, mb: 2, opacity: 0.9 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {systemMetrics?.activeTemplates || 0}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Active Templates
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <AnalyticsIcon sx={{ fontSize: 40, mb: 2, opacity: 0.9 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {adminStats.approvalRate}%
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Approval Rate
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{
                  background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
                  color: 'white',
                  '&:hover': { transform: 'translateY(-4px)', transition: 'all 0.3s ease' }
                }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <SecurityIcon sx={{ fontSize: 40, mb: 2, opacity: 0.9 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {systemMetrics?.systemUptime || '99%'}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      System Uptime
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* HR Document Management Overview */}
            {hrDocumentStats && (
              <Card sx={{ mb: 3 }}>
                <CardContent sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      HR Document System Analytics
                    </Typography>
                    <Button
                      variant="contained"
                      onClick={() => navigate('/admin/reports')}
                      sx={{ textTransform: 'none' }}
                    >
                      View Reports
                    </Button>
                  </Box>

                  <Grid container spacing={3}>
                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 3, textAlign: 'center', bgcolor: alpha(theme.palette.warning.main, 0.1) }}>
                        <Typography variant="h4" sx={{ fontWeight: 'bold', color: theme.palette.warning.main, mb: 1 }}>
                          {adminStats.pendingApprovals}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Pending Approvals
                        </Typography>
                      </Paper>
                    </Grid>

                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 3, textAlign: 'center', bgcolor: alpha(theme.palette.success.main, 0.1) }}>
                        <Typography variant="h4" sx={{ fontWeight: 'bold', color: theme.palette.success.main, mb: 1 }}>
                          {adminStats.documentsGenerated}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Documents Generated
                        </Typography>
                      </Paper>
                    </Grid>

                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 3, textAlign: 'center', bgcolor: alpha(theme.palette.error.main, 0.1) }}>
                        <Typography variant="h4" sx={{ fontWeight: 'bold', color: theme.palette.error.main, mb: 1 }}>
                          {adminStats.rejectedRequests}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Rejected Requests
                        </Typography>
                      </Paper>
                    </Grid>

                    <Grid item xs={12} sm={6} md={3}>
                      <Paper sx={{ p: 3, textAlign: 'center', bgcolor: alpha(theme.palette.info.main, 0.1) }}>
                        <Typography variant="h4" sx={{ fontWeight: 'bold', color: theme.palette.info.main, mb: 1 }}>
                          {systemMetrics?.totalRequests || 0}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Total Requests
                        </Typography>
                      </Paper>
                    </Grid>
                  </Grid>

                  {adminStats.pendingApprovals > 0 && (
                    <Alert
                      severity="warning"
                      sx={{ mt: 3 }}
                      action={
                        <Button
                          color="inherit"
                          size="small"
                          onClick={() => navigate('/hr-documents')}
                          sx={{ textTransform: 'none' }}
                        >
                          Review Now
                        </Button>
                      }
                    >
                      You have {adminStats.pendingApprovals} HR document request(s) requiring admin attention.
                    </Alert>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Quick Admin Actions */}
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
                  Quick Admin Actions
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6} md={3}>
                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<TemplateIcon />}
                      onClick={() => navigate('/admin/templates')}
                      sx={{
                        py: 2,
                        textTransform: 'none',
                        fontWeight: 'bold',
                        borderRadius: 2
                      }}
                    >
                      Manage Templates
                    </Button>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<UsersIcon />}
                      onClick={() => navigate('/admin/users')}
                      sx={{
                        py: 2,
                        textTransform: 'none',
                        fontWeight: 'bold',
                        borderRadius: 2
                      }}
                    >
                      User Management
                    </Button>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<AnalyticsIcon />}
                      onClick={() => navigate('/admin/analytics')}
                      sx={{
                        py: 2,
                        textTransform: 'none',
                        fontWeight: 'bold',
                        borderRadius: 2
                      }}
                    >
                      System Analytics
                    </Button>
                  </Grid>
                  <Grid item xs={12} sm={6} md={3}>
                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<SecurityIcon />}
                      onClick={() => navigate('/admin/audit')}
                      sx={{
                        py: 2,
                        textTransform: 'none',
                        fontWeight: 'bold',
                        borderRadius: 2
                      }}
                    >
                      Audit Logs
                    </Button>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Box>
        </Grow>
      )}

      {/* Stats Cards */}
      <Grid container spacing={4} sx={{ mb: 5 }}>
        {statCards.map((stat, index) => (
          <Grid item xs={12} sm={6} md={4} key={index}>
            <Zoom in={!loading} timeout={1200 + index * 200} style={{ transitionDelay: `${index * 100}ms` }}>
              <Card
                sx={{
                  height: '100%',
                  background: stat.gradient,
                  position: 'relative',
                  overflow: 'hidden',
                  color: 'white',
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
                  '&:hover': {
                    transform: 'translateY(-8px) scale(1.02)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  },
                }}
              >
                <CardContent sx={{ p: 4, position: 'relative', zIndex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 3,
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        backdropFilter: 'blur(10px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {React.cloneElement(stat.icon, { sx: { fontSize: 32 } })}
                    </Box>
                    <Typography
                      variant="h2"
                      component="div"
                      sx={{
                        fontWeight: 'bold',
                        textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                      }}
                    >
                      {stat.value}
                    </Typography>
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{
                      fontWeight: 'medium',
                      opacity: 0.9,
                    }}
                  >
                    {stat.title}
                  </Typography>
                </CardContent>
              </Card>
            </Zoom>
          </Grid>
        ))}
      </Grid>

      {/* Recent Activity */}
      <Slide direction="up" in={!loading} timeout={1600}>
        <Box sx={{ mt: 6 }}>
          <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold', mb: 4 }}>
            Recent Activity
          </Typography>
          <Card
            sx={{
              background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, 0.1)} 0%, ${alpha(theme.palette.secondary.main, 0.1)} 100%)`,
              border: `1px solid ${alpha(theme.palette.primary.main, 0.2)}`,
              backdropFilter: 'blur(10px)',
            }}
          >
            <CardContent sx={{ p: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    background: theme.palette.gradient.info,
                    color: 'white',
                  }}
                >
                  <NotificationIcon />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Activity Summary
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ mb: 3 }}>
                You have <strong>{stats.pendingTasks}</strong> pending task(s) and <strong>{stats.notifications}</strong> new notification(s) waiting for your attention.
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  color="primary"
                  sx={{
                    borderRadius: 3,
                    textTransform: 'none',
                    fontWeight: 'bold',
                  }}
                >
                  View All Tasks
                </Button>
                <Button
                  variant="outlined"
                  color="primary"
                  sx={{
                    borderRadius: 3,
                    textTransform: 'none',
                    fontWeight: 'bold',
                  }}
                >
                  Check Notifications
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Box>
      </Slide>
    </Box>
  );
};

export default Dashboard;