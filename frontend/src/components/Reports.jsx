import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Paper,
  Grid,
  Tabs,
  Tab,
  Alert,
} from '@mui/material';
import {
  Person as PersonIcon,
  Group as TeamIcon,
  TrendingUp as TrendingUpIcon,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import AttendanceReports from './AttendanceReports';
import TeamAttendanceReports from './TeamAttendanceReports';

const Reports = () => {
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);

  // Check if user has manager/admin role for team reports
  const canViewTeamReports = user?.role === 'manager' || user?.role === 'admin';

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const reportTypes = [
    {
      title: 'My Attendance Reports',
      description: 'View and export your personal attendance records',
      icon: <PersonIcon />,
      color: 'primary',
      available: true,
    },
    {
      title: 'Team Attendance Reports',
      description: 'Analyze your team\'s attendance patterns and performance',
      icon: <TeamIcon />,
      color: 'secondary',
      available: canViewTeamReports,
    },
  ];

  return (
    <Box>
      {/* Header */}
      <Typography variant="h4" gutterBottom sx={{ fontWeight: 'bold' }}>
        Attendance Reports
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Generate detailed attendance reports with filtering and export options
      </Typography>

      {/* Report Type Overview Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        {reportTypes.map((reportType, index) => (
          <Grid item xs={12} sm={6} key={index}>
            <Card
              sx={{
                height: '100%',
                opacity: reportType.available ? 1 : 0.6,
                cursor: reportType.available ? 'pointer' : 'default',
                transition: 'transform 0.2s',
                '&:hover': reportType.available ? { transform: 'translateY(-2px)' } : {},
              }}
              onClick={() => reportType.available && setTabValue(index)}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                  <Box sx={{ color: `${reportType.color}.main` }}>
                    {reportType.icon}
                  </Box>
                  <Typography variant="h6" component="div">
                    {reportType.title}
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">
                  {reportType.description}
                </Typography>
                {!reportType.available && (
                  <Alert severity="info" sx={{ mt: 2 }}>
                    Manager or Admin role required
                  </Alert>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Tabs for different report types */}
      <Paper sx={{ mb: 3 }}>
        <Tabs
          value={tabValue}
          onChange={handleTabChange}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab
            label="My Reports"
            icon={<PersonIcon />}
            iconPosition="start"
          />
          <Tab
            label="Team Reports"
            icon={<TeamIcon />}
            iconPosition="start"
            disabled={!canViewTeamReports}
          />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      <Box>
        {tabValue === 0 && <AttendanceReports />}
        {tabValue === 1 && canViewTeamReports && <TeamAttendanceReports />}
      </Box>

      {/* Features Overview */}
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h6" gutterBottom>
          Report Features
        </Typography>
        <Grid container spacing={3}>
          <Grid item xs={12} sm={6} md={4}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <TrendingUpIcon color="primary" />
              <Box>
                <Typography variant="subtitle2">Advanced Filtering</Typography>
                <Typography variant="body2" color="text.secondary">
                  Filter by date range, status, employee, and department
                </Typography>
              </Box>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <TrendingUpIcon color="primary" />
              <Box>
                <Typography variant="subtitle2">Export Options</Typography>
                <Typography variant="body2" color="text.secondary">
                  Download reports in PDF or Excel format
                </Typography>
              </Box>
            </Box>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <TrendingUpIcon color="primary" />
              <Box>
                <Typography variant="subtitle2">Statistical Analysis</Typography>
                <Typography variant="body2" color="text.secondary">
                  Detailed statistics and attendance percentage calculations
                </Typography>
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

export default Reports;