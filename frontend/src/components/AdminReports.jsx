import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Paper,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  useTheme,
  alpha,
  Divider,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  Assessment as ReportIcon,
  GetApp as ExportIcon,
  Refresh as RefreshIcon,
  PieChart as PieChartIcon,
  BarChart as BarChartIcon,
  Analytics as AnalyticsIcon,
  Assignment as TemplateIcon,
  Group as UsersIcon,
  Schedule as TimeIcon,
  CheckCircle as ApprovedIcon,
  Cancel as RejectedIcon,
  Pending as PendingIcon,
  Description as DocumentIcon,
} from '@mui/icons-material';
import { hrDocumentService, reportsService } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const AdminReports = () => {
  const { user } = useAuth();
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reportData, setReportData] = useState(null);
  const [templateUsage, setTemplateUsage] = useState([]);
  const [departmentStats, setDepartmentStats] = useState([]);
  const [timeRangeStats, setTimeRangeStats] = useState([]);

  // Filter states
  const [filters, setFilters] = useState({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 3)).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reportType: 'overview',
    groupBy: 'month'
  });

  const reportTypes = [
    { value: 'overview', label: 'System Overview' },
    { value: 'template_usage', label: 'Template Usage Analysis' },
    { value: 'department_analysis', label: 'Department Analysis' },
    { value: 'time_trends', label: 'Time Trends' },
    { value: 'approval_metrics', label: 'Approval Metrics' }
  ];

  useEffect(() => {
    if (user?.role === 'admin') {
      fetchReportData();
    }
  }, [user, filters]);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch HR document statistics
      const statsResponse = await hrDocumentService.getHRRequestStats();
      setReportData(statsResponse.data.stats);

      // Generate mock data for template usage (in real app, this would come from API)
      const mockTemplateUsage = [
        { template_name: 'Joining Letter', template_type: 'joining_letter', usage_count: 45, success_rate: 95 },
        { template_name: 'Experience Certificate', template_type: 'experience_certificate', usage_count: 32, success_rate: 98 },
        { template_name: 'Relieving Letter', template_type: 'relieving_letter', usage_count: 28, success_rate: 92 },
        { template_name: 'Address Verification', template_type: 'address_verification', usage_count: 18, success_rate: 88 },
        { template_name: 'Employment Verification', template_type: 'employment_verification', usage_count: 15, success_rate: 94 }
      ];
      setTemplateUsage(mockTemplateUsage);

      // Generate mock department statistics
      const mockDepartmentStats = [
        { department: 'Engineering', total_requests: 65, pending: 8, approved: 52, rejected: 5 },
        { department: 'Marketing', total_requests: 28, pending: 3, approved: 22, rejected: 3 },
        { department: 'Sales', total_requests: 42, pending: 6, approved: 33, rejected: 3 },
        { department: 'HR', total_requests: 15, pending: 1, approved: 13, rejected: 1 },
        { department: 'Finance', total_requests: 22, pending: 2, approved: 18, rejected: 2 }
      ];
      setDepartmentStats(mockDepartmentStats);

      // Generate mock time trends
      const mockTimeStats = [
        { period: '2024-01', requests: 45, approvals: 38, rejections: 7 },
        { period: '2024-02', requests: 52, approvals: 46, rejections: 6 },
        { period: '2024-03', requests: 38, approvals: 32, rejections: 6 },
        { period: '2024-04', requests: 61, approvals: 54, rejections: 7 }
      ];
      setTimeRangeStats(mockTimeStats);

    } catch (err) {
      setError('Failed to fetch report data');
    } finally {
      setLoading(false);
    }
  };

  const handleExportReport = (format) => {
    const timestamp = new Date().toISOString().split('T')[0];
    let content, fileName, mimeType;

    if (format === 'csv') {
      const headers = ['Metric', 'Value', 'Percentage'];
      const rows = [
        ['Total Requests', reportData?.total_requests || 0, '100%'],
        ['Pending Requests', reportData?.pending || 0, `${((reportData?.pending || 0) / (reportData?.total_requests || 1) * 100).toFixed(1)}%`],
        ['Approved Requests', reportData?.approved || 0, `${((reportData?.approved || 0) / (reportData?.total_requests || 1) * 100).toFixed(1)}%`],
        ['Rejected Requests', reportData?.rejected || 0, `${((reportData?.rejected || 0) / (reportData?.total_requests || 1) * 100).toFixed(1)}%`],
        ['Generated Documents', reportData?.generated || 0, `${((reportData?.generated || 0) / (reportData?.total_requests || 1) * 100).toFixed(1)}%`]
      ];

      content = [headers, ...rows].map(row => row.join(',')).join('\n');
      fileName = `hr_admin_report_${timestamp}.csv`;
      mimeType = 'text/csv';
    } else {
      // JSON format
      content = JSON.stringify({
        generated_at: new Date().toISOString(),
        report_type: filters.reportType,
        filters: filters,
        system_stats: reportData,
        template_usage: templateUsage,
        department_stats: departmentStats,
        time_trends: timeRangeStats
      }, null, 2);
      fileName = `hr_admin_report_${timestamp}.json`;
      mimeType = 'application/json';
    }

    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat().format(num || 0);
  };

  const calculatePercentage = (part, total) => {
    return total > 0 ? ((part / total) * 100).toFixed(1) : '0.0';
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: theme.palette.warning.main,
      approved: theme.palette.success.main,
      rejected: theme.palette.error.main,
      generated: theme.palette.info.main
    };
    return colors[status] || theme.palette.grey[500];
  };

  if (user?.role !== 'admin') {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography variant="h5" color="error">
          Access Denied
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 2 }}>
          This page is only accessible to administrators.
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
          Admin Reports & Analytics
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={fetchReportData}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={() => handleExportReport('csv')}
            disabled={!reportData}
          >
            Export CSV
          </Button>
          <Button
            variant="outlined"
            startIcon={<ExportIcon />}
            onClick={() => handleExportReport('json')}
            disabled={!reportData}
          >
            Export JSON
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Filter Controls */}
      <Paper sx={{ p: 3, mb: 4 }}>
        <Typography variant="h6" gutterBottom>
          Report Filters
        </Typography>
        <Grid container spacing={3}>
          <Grid xs={12} sm={6} md={3}>
            <TextField
              label="Start Date"
              type="date"
              fullWidth
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid xs={12} sm={6} md={3}>
            <TextField
              label="End Date"
              type="date"
              fullWidth
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Report Type</InputLabel>
              <Select
                value={filters.reportType}
                label="Report Type"
                onChange={(e) => setFilters({ ...filters, reportType: e.target.value })}
              >
                {reportTypes.map((type) => (
                  <MenuItem key={type.value} value={type.value}>
                    {type.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid xs={12} sm={6} md={3}>
            <FormControl fullWidth>
              <InputLabel>Group By</InputLabel>
              <Select
                value={filters.groupBy}
                label="Group By"
                onChange={(e) => setFilters({ ...filters, groupBy: e.target.value })}
              >
                <MenuItem value="day">Daily</MenuItem>
                <MenuItem value="week">Weekly</MenuItem>
                <MenuItem value="month">Monthly</MenuItem>
                <MenuItem value="quarter">Quarterly</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* System Overview Cards */}
          {reportData && (
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <DocumentIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {formatNumber(reportData.total_requests)}
                    </Typography>
                    <Typography variant="body1">Total Requests</Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <PendingIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {formatNumber(reportData.pending)}
                    </Typography>
                    <Typography variant="body1">Pending Requests</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                      {calculatePercentage(reportData.pending, reportData.total_requests)}% of total
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <ApprovedIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {formatNumber(reportData.approved)}
                    </Typography>
                    <Typography variant="body1">Approved Requests</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                      {calculatePercentage(reportData.approved, reportData.total_requests)}% approval rate
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', color: 'white' }}>
                  <CardContent sx={{ textAlign: 'center', p: 3 }}>
                    <RejectedIcon sx={{ fontSize: 40, mb: 1 }} />
                    <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
                      {formatNumber(reportData.rejected)}
                    </Typography>
                    <Typography variant="body1">Rejected Requests</Typography>
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                      {calculatePercentage(reportData.rejected, reportData.total_requests)}% rejection rate
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}

          {/* Template Usage Analysis */}
          {(filters.reportType === 'overview' || filters.reportType === 'template_usage') && (
            <Card sx={{ mb: 4 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TemplateIcon /> Template Usage Analysis
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Template Name</TableCell>
                        <TableCell>Type</TableCell>
                        <TableCell align="center">Usage Count</TableCell>
                        <TableCell align="center">Success Rate</TableCell>
                        <TableCell align="center">Performance</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {templateUsage.map((template, index) => (
                        <TableRow key={index} hover>
                          <TableCell sx={{ fontWeight: 'medium' }}>
                            {template.template_name}
                          </TableCell>
                          <TableCell>
                            <Chip label={template.template_type.replace('_', ' ')} size="small" variant="outlined" />
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                              {template.usage_count}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Typography
                              variant="body1"
                              sx={{
                                fontWeight: 'bold',
                                color: template.success_rate >= 95 ? theme.palette.success.main :
                                       template.success_rate >= 90 ? theme.palette.warning.main :
                                       theme.palette.error.main
                              }}
                            >
                              {template.success_rate}%
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Box
                                sx={{
                                  width: 60,
                                  height: 8,
                                  borderRadius: 4,
                                  bgcolor: alpha(theme.palette.primary.main, 0.2),
                                  overflow: 'hidden'
                                }}
                              >
                                <Box
                                  sx={{
                                    width: `${template.success_rate}%`,
                                    height: '100%',
                                    bgcolor: template.success_rate >= 95 ? theme.palette.success.main :
                                             template.success_rate >= 90 ? theme.palette.warning.main :
                                             theme.palette.error.main,
                                    transition: 'width 0.3s ease'
                                  }}
                                />
                              </Box>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          )}

          {/* Department Analysis */}
          {(filters.reportType === 'overview' || filters.reportType === 'department_analysis') && (
            <Card sx={{ mb: 4 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <UsersIcon /> Department Analysis
                </Typography>
                <Grid container spacing={3}>
                  {departmentStats.map((dept, index) => (
                    <Grid xs={12} sm={6} md={4} key={index}>
                      <Paper sx={{ p: 3, border: `1px solid ${alpha(theme.palette.primary.main, 0.1)}` }}>
                        <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                          {dept.department}
                        </Typography>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="body2" color="text.secondary">Total:</Typography>
                          <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                            {dept.total_requests}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="body2" color="text.secondary">Pending:</Typography>
                          <Typography variant="body1" sx={{ color: theme.palette.warning.main, fontWeight: 'bold' }}>
                            {dept.pending}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                          <Typography variant="body2" color="text.secondary">Approved:</Typography>
                          <Typography variant="body1" sx={{ color: theme.palette.success.main, fontWeight: 'bold' }}>
                            {dept.approved}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography variant="body2" color="text.secondary">Rejected:</Typography>
                          <Typography variant="body1" sx={{ color: theme.palette.error.main, fontWeight: 'bold' }}>
                            {dept.rejected}
                          </Typography>
                        </Box>
                        <Divider sx={{ my: 2 }} />
                        <Typography variant="body2" color="text.secondary" align="center">
                          Approval Rate: {calculatePercentage(dept.approved, dept.total_requests)}%
                        </Typography>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>
          )}

          {/* Time Trends */}
          {(filters.reportType === 'overview' || filters.reportType === 'time_trends') && (
            <Card>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <TimeIcon /> Time Trends Analysis
                </Typography>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Period</TableCell>
                        <TableCell align="center">Total Requests</TableCell>
                        <TableCell align="center">Approvals</TableCell>
                        <TableCell align="center">Rejections</TableCell>
                        <TableCell align="center">Approval Rate</TableCell>
                        <TableCell align="center">Trend</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {timeRangeStats.map((period, index) => (
                        <TableRow key={index} hover>
                          <TableCell sx={{ fontWeight: 'medium' }}>
                            {period.period}
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                              {period.requests}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="body1" sx={{ color: theme.palette.success.main, fontWeight: 'bold' }}>
                              {period.approvals}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="body1" sx={{ color: theme.palette.error.main, fontWeight: 'bold' }}>
                              {period.rejections}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                              {calculatePercentage(period.approvals, period.requests)}%
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <TrendingUpIcon
                              sx={{
                                color: index > 0 && period.requests > timeRangeStats[index - 1].requests
                                  ? theme.palette.success.main
                                  : theme.palette.grey[500]
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </Box>
  );
};

export default AdminReports;