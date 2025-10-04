import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  Box,
  useTheme
} from '@mui/material';
import { Edit as EditIcon, Close as CloseIcon } from '@mui/icons-material';
import { userService } from '../services/api';

const UserManagement = () => {
  const theme = useTheme();
  const [users, setUsers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedManager, setSelectedManager] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await userService.getAllUsers();
      setUsers(response.data.users);

      // Filter managers and admins for the dropdown
      const managerList = response.data.users.filter(
        user => user.role === 'manager' || user.role === 'admin'
      );
      setManagers(managerList);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClick = (user) => {
    setSelectedUser(user);
    setSelectedManager(user.manager_id || '');
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedUser(null);
    setSelectedManager('');
  };

  const handleUpdateManager = async () => {
    try {
      await userService.updateUserManager(selectedUser.id, selectedManager || null);

      setSuccess(`Manager updated successfully for ${selectedUser.first_name} ${selectedUser.last_name}`);
      setError('');
      handleCloseDialog();
      fetchUsers();

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update manager');
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin':
        return 'error';
      case 'manager':
        return 'primary';
      case 'employee':
        return 'success';
      default:
        return 'default';
    }
  };

  const getManagerName = (managerId) => {
    if (!managerId) return 'Not assigned';
    const manager = users.find(u => u.id === managerId);
    return manager ? `${manager.first_name} ${manager.last_name}` : 'Unknown';
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" gutterBottom>
        User Management
      </Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        Manage users and assign managers to employees
      </Typography>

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

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Department</TableCell>
              <TableCell>Designation</TableCell>
              <TableCell>Manager</TableCell>
              <TableCell align="center">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>
                  {user.first_name} {user.last_name}
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  <Chip
                    label={user.role}
                    color={getRoleColor(user.role)}
                    size="small"
                  />
                </TableCell>
                <TableCell>{user.department || 'N/A'}</TableCell>
                <TableCell>{user.designation || 'N/A'}</TableCell>
                <TableCell>
                  {user.role === 'employee' ? (
                    user.manager_id ? (
                      getManagerName(user.manager_id)
                    ) : (
                      <Chip label="Not assigned" size="small" color="warning" />
                    )
                  ) : (
                    '-'
                  )}
                </TableCell>
                <TableCell align="center">
                  {user.role === 'employee' && (
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleEditClick(user)}
                    >
                      <EditIcon />
                    </IconButton>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Edit Manager Dialog */}
      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4
          }
        }}
      >
        <DialogTitle
          sx={{
            background: theme.palette.gradient.primary,
            color: 'white',
            borderRadius: '16px 16px 0 0',
            pr: 6
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            Assign Manager to {selectedUser?.first_name} {selectedUser?.last_name}
          </Typography>
          <IconButton
            onClick={handleCloseDialog}
            sx={{
              position: 'absolute',
              right: 8,
              top: 8,
              color: 'white',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.1)'
              }
            }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <FormControl fullWidth sx={{ mt: 2, minWidth: '100%' }}>
            <InputLabel>Manager</InputLabel>
            <Select
              value={selectedManager}
              label="Manager"
              onChange={(e) => setSelectedManager(e.target.value)}
              displayEmpty
              sx={{
                '& .MuiSelect-select': {
                  minWidth: '100%',
                },
              }}
            >
              <MenuItem value="" disabled>
                Select Manager
              </MenuItem>
              {managers.map((manager) => (
                <MenuItem key={manager.id} value={manager.id}>
                  {manager.first_name} {manager.last_name} ({manager.role})
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleUpdateManager} variant="contained" color="primary">
            Update
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default UserManagement;
