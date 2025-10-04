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
  Tabs,
  Tab,
  Collapse,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  DatePicker,
  LocalizationProvider,
} from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  GetApp as DownloadIcon,
  PictureAsPdf as PdfIcon,
  TableChart as ExcelIcon,
  Refresh as RefreshIcon,
  TrendingUp as TrendingUpIcon,
  CalendarToday as CalendarIcon,
  AccessTime as TimeIcon,
  CheckCircle as PresentIcon,
  Cancel as AbsentIcon,
  Schedule as PartialIcon,
  Group as TeamIcon,
  ExpandMore as ExpandMoreIcon,
  ExpandLess as ExpandLessIcon,
  Person as PersonIcon,
} from '@mui/icons-material';
import { reportsService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const TeamAttendanceReports = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [teamStats, setTeamStats] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [error, setError] = useState('');
  const [tabValue, setTabValue] = useState(0);

  // Filter states
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date;
  });
  const [endDate, setEndDate] = useState(new Date());
  const [status, setStatus] = useState('all');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('all');

  // Export loading states
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Expanded member details
  const [expandedMember, setExpandedMember] = useState(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (departments.length > 0 && teamMembers.length > 0) {
      fetchReport();
    }
  }, [departments, teamMembers]);

  const fetchInitialData = async () => {
    try {
      const [deptResponse, teamResponse] = await Promise.all([
        reportsService.getDepartments(),
        reportsService.getTeamMembers()
      ]);

      setDepartments(deptResponse.data.departments || []);
      setTeamMembers(teamResponse.data.teamMembers || []);
    } catch (err) {
      setError('Failed to load initial data');
    }
  };

  const fetchReport = async () => {
    try {
      setLoading(true);
      setError('');

      const formattedStartDate = startDate.toISOString().split('T')[0];
      const formattedEndDate = endDate.toISOString().split('T')[0];

      const filters = {
        status,
        employeeId: employeeId || undefined,
        department: department !== 'all' ? department : undefined
      };

      const response = await reportsService.getTeamAttendanceReport(
        formattedStartDate,
        formattedEndDate,
        filters
      );

      setReportData(response.data.reportData);
      setTeamStats(response.data.teamStats);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch team attendance report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      setExportingPdf(true);
      const params = {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        reportType: 'team',
        status,
        employeeId: employeeId || undefined,
        department: department !== 'all' ? department : undefined
      };

      const response = await reportsService.exportAttendanceReportPDF(params);

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `team-attendance-report-${params.startDate}-to-${params.endDate}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export PDF report');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExportingExcel(true);
      const params = {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        reportType: 'team',
        status,
        employeeId: employeeId || undefined,
        department: department !== 'all' ? department : undefined
      };

      const response = await reportsService.exportAttendanceReportExcel(params);

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `team-attendance-report-${params.startDate}-to-${params.endDate}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export Excel report');
    } finally {
      setExportingExcel(false);
    }
  };

  const getStatusChip = (status) => {
    const statusConfig = {
      present: { icon: <PresentIcon />, color: 'success', label: 'Present' },
      absent: { icon: <AbsentIcon />, color: 'error', label: 'Absent' },
      partial: { icon: <PartialIcon />, color: 'warning', label: 'Partial' },
      late: { icon: <TimeIcon />, color: 'info', label: 'Late' },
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

  const formatTime = (timeString) => {
    if (!timeString) return '-';
    return new Date(timeString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getAttendancePercentageColor = (percentage) => {
    const percent = parseFloat(percentage);
    if (percent >= 90) return 'success';
    if (percent >= 75) return 'warning';
    return 'error';
  };

  const groupedReportData = reportData.reduce((acc, record) => {
    const key = `${record.first_name} ${record.last_name}`;
    if (!acc[key]) {
      acc[key] = [];
    }
    acc[key].push(record);
    return acc;
  }, {});

  // Check if user has manager/admin role
  if (user?.role !== 'manager' && user?.role !== 'admin') {
    return (
      <Alert severity="error">
        Access denied. Manager or Admin role required to view team reports.
      </Alert>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box>
        {/* Header */}
        <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold' }}>
          Team Attendance Reports
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          View and analyze your team's attendance records
        </Typography>

        {/* Filters */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Filter Options
          </Typography>
          <Grid container spacing={3} alignItems="center">
            <Grid item xs={12} sm={6} md={2}>
              <DatePicker
                label="Start Date"
                value={startDate}
                onChange={setStartDate}
                renderInput={(params) => <TextField {...params} fullWidth />}
                maxDate={endDate}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <DatePicker
                label="End Date"
                value={endDate}
                onChange={setEndDate}
                renderInput={(params) => <TextField {...params} fullWidth />}
                minDate={startDate}
                maxDate={new Date()}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth>
                <InputLabel>Employee</InputLabel>
                <Select
                  value={employeeId}
                  label="Employee"
                  onChange={(e) => setEmployeeId(e.target.value)}
                >
                  <MenuItem value="">All Employees</MenuItem>
                  {teamMembers.map((member) => (
                    <MenuItem key={member.id} value={member.id}>
                      {member.first_name} {member.last_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth>
                <InputLabel>Department</InputLabel>
                <Select
                  value={department}
                  label="Department"
                  onChange={(e) => setDepartment(e.target.value)}
                >
                  <MenuItem value="all">All Departments</MenuItem>
                  {departments.map((dept) => (
                    <MenuItem key={dept} value={dept}>
                      {dept}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={status}
                  label="Status"
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <MenuItem value="all">All Status</MenuItem>
                  <MenuItem value="present">Present</MenuItem>
                  <MenuItem value="absent">Absent</MenuItem>
                  <MenuItem value="partial">Partial</MenuItem>
                  <MenuItem value="late">Late</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <Button
                variant="contained"
                onClick={fetchReport}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={16} /> : <RefreshIcon />}
                fullWidth
              >
                {loading ? 'Loading...' : 'Generate'}
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Tabs for different views */}
        <Paper sx={{ mb: 3 }}>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
            <Tab label="Team Summary" />
            <Tab label="Detailed Records" />
          </Tabs>
        </Paper>

        {/* Export Actions */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
            <Typography variant="h6">Export Options:</Typography>
            <Button
              variant="outlined"
              startIcon={exportingPdf ? <CircularProgress size={16} /> : <PdfIcon />}
              onClick={handleExportPDF}
              disabled={exportingPdf || !reportData.length}
              color="error"
            >
              {exportingPdf ? 'Exporting...' : 'Export PDF'}
            </Button>
            <Button
              variant="outlined"
              startIcon={exportingExcel ? <CircularProgress size={16} /> : <ExcelIcon />}
              onClick={handleExportExcel}
              disabled={exportingExcel || !reportData.length}
              color="success"
            >
              {exportingExcel ? 'Exporting...' : 'Export Excel'}
            </Button>
          </Box>
        </Paper>

        {/* Tab Content */}
        {tabValue === 0 && (
          <Box>
            {/* Team Summary Stats */}
            {teamStats.length > 0 && (
              <Grid container spacing={3} sx={{ mb: 3 }}>
                {teamStats.map((member) => (
                  <Grid item xs={12} sm={6} md={4} key={member.user_id}>
                    <Card>
                      <CardContent>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                          <PersonIcon color="primary" />
                          <Box>
                            <Typography variant="h6" component="div">
                              {member.first_name} {member.last_name}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {member.designation} • {member.department}
                            </Typography>
                          </Box>
                        </Box>

                        <Grid container spacing={2}>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="text.secondary">Present Days</Typography>
                            <Typography variant="h6">{member.present_days}</Typography>
                          </Grid>
                          <Grid item xs={6}>
                            <Typography variant="body2" color="text.secondary">Total Hours</Typography>
                            <Typography variant="h6">{member.total_hours_worked}h</Typography>
                          </Grid>
                          <Grid item xs={12}>
                            <Typography variant="body2" color="text.secondary">Attendance Rate</Typography>
                            <Chip
                              label={`${member.attendance_percentage}%`}
                              color={getAttendancePercentageColor(member.attendance_percentage)}
                              size="small"
                            />
                          </Grid>
                        </Grid>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        )}

        {tabValue === 1 && (
          <Box>
            {/* Detailed Records by Employee */}
            {Object.keys(groupedReportData).length > 0 ? (
              Object.entries(groupedReportData).map(([employeeName, records]) => (
                <Accordion key={employeeName} sx={{ mb: 2 }}>
                  <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%' }}>
                      <PersonIcon color="primary" />
                      <Typography variant="h6">{employeeName}</Typography>
                      <Chip label={`${records.length} records`} size="small" />
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Date</TableCell>
                            <TableCell>Check In</TableCell>
                            <TableCell>Check Out</TableCell>
                            <TableCell>Total Hours</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Notes</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {records.map((record) => (
                            <TableRow key={record.id} hover>
                              <TableCell>{formatDate(record.date)}</TableCell>
                              <TableCell>{formatTime(record.check_in_time)}</TableCell>
                              <TableCell>{formatTime(record.check_out_time)}</TableCell>
                              <TableCell>{record.total_hours || '0.00'}h</TableCell>
                              <TableCell>{getStatusChip(record.status)}</TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {record.notes || '-'}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </AccordionDetails>
                </Accordion>
              ))
            ) : (
              <Paper sx={{ p: 4, textAlign: 'center' }}>
                <Typography variant="body1" color="text.secondary">
                  {loading ? 'Loading team attendance data...' : 'No attendance records found for the selected filters'}
                </Typography>
                {loading && <CircularProgress sx={{ mt: 2 }} />}
              </Paper>
            )}
          </Box>
        )}

        {/* Overall Team Statistics */}
        {teamStats.length > 0 && (
          <Paper sx={{ p: 3, mt: 3 }}>
            <Typography variant="h6" gutterBottom>
              Overall Team Statistics
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="text.secondary">Team Size</Typography>
                <Typography variant="h6">{teamStats.length} members</Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="text.secondary">Avg Attendance Rate</Typography>
                <Typography variant="h6">
                  {(teamStats.reduce((sum, member) => sum + parseFloat(member.attendance_percentage), 0) / teamStats.length).toFixed(1)}%
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="text.secondary">Total Team Hours</Typography>
                <Typography variant="h6">
                  {teamStats.reduce((sum, member) => sum + parseFloat(member.total_hours_worked), 0).toFixed(1)}h
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Typography variant="body2" color="text.secondary">Avg Hours per Member</Typography>
                <Typography variant="h6">
                  {(teamStats.reduce((sum, member) => sum + parseFloat(member.total_hours_worked), 0) / teamStats.length).toFixed(1)}h
                </Typography>
              </Grid>
            </Grid>
          </Paper>
        )}
      </Box>
    </LocalizationProvider>
  );
};

export default TeamAttendanceReports;