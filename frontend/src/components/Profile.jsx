import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Avatar,
  Alert,
  CircularProgress,
  Divider,
  Card,
  CardContent,
  IconButton,
  Grid,
} from '@mui/material';
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  PhotoCamera as PhotoCameraIcon
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { profileService } from '../services/api';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    department: '',
    designation: ''
  });

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        department: user.department || '',
        designation: user.designation || ''
      });
    }
  }, [user]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await profileService.updateProfile(formData);
      updateUser(response.data);
      setSuccess('Profile updated successfully!');
      setIsEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (user) {
      setFormData({
        firstName: user.first_name || '',
        lastName: user.last_name || '',
        department: user.department || '',
        designation: user.designation || ''
      });
    }
    setIsEditing(false);
    setError('');
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a valid image file (JPG, JPEG, or PNG)');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5242880) {
      setError('File size must be less than 5MB');
      return;
    }

    setUploadingPhoto(true);
    setError('');

    try {
      const response = await profileService.uploadProfilePhoto(file);
      updateUser(response.data.user);
      setSuccess('Profile photo updated successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload profile photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const getAvatarSrc = () => {
    if (user?.profile_photo_path) {
      return `${import.meta.env.VITE_API_BASE_URL.replace('/api/v1', '')}${user.profile_photo_path}`;
    }
    return null;
  };

  if (!user) {
    return (
      <Container maxWidth="md">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="md">
      <Typography variant="h4" component="h1" gutterBottom sx={{ fontSize: { xs: '1.5rem', sm: '2rem', md: '2.125rem' } }}>
        My Profile
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      )}

      <Grid container spacing={{ xs: 2, sm: 3 }}>
        {/* Profile Photo Section */}
        <Grid xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Box position="relative" display="inline-block">
                <Avatar
                  src={getAvatarSrc()}
                  sx={{ width: 120, height: 120, mb: 2, mx: 'auto' }}
                >
                  {user.first_name?.[0]}{user.last_name?.[0]}
                </Avatar>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="profile-photo-upload"
                  type="file"
                  onChange={handlePhotoUpload}
                />
                <label htmlFor="profile-photo-upload">
                  <IconButton
                    color="primary"
                    component="span"
                    disabled={uploadingPhoto}
                    sx={{
                      position: 'absolute',
                      bottom: 16,
                      right: -8,
                      backgroundColor: 'white',
                      boxShadow: 1,
                      '&:hover': { backgroundColor: 'grey.100' }
                    }}
                  >
                    {uploadingPhoto ? <CircularProgress size={20} /> : <PhotoCameraIcon />}
                  </IconButton>
                </label>
              </Box>
              <Typography variant="h6">
                {user.first_name} {user.last_name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user.role?.toUpperCase()}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Profile Information Section */}
        <Grid xs={12} md={8}>
          <Paper sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
            <Box display="flex" flexDirection={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} mb={{ xs: 2, sm: 3 }} gap={{ xs: 2, sm: 0 }}>
              <Typography variant="h6" sx={{ fontSize: { xs: '1.125rem', sm: '1.25rem' } }}>
                Profile Information
              </Typography>
              {!isEditing ? (
                <Button
                  variant="outlined"
                  startIcon={<EditIcon />}
                  onClick={() => setIsEditing(true)}
                  sx={{ width: { xs: '100%', sm: 'auto' } }}
                >
                  Edit Profile
                </Button>
              ) : (
                <Box display="flex" flexDirection={{ xs: 'column', sm: 'row' }} gap={1} width={{ xs: '100%', sm: 'auto' }}>
                  <Button
                    variant="outlined"
                    startIcon={<CancelIcon />}
                    onClick={handleCancel}
                    disabled={loading}
                    sx={{ width: { xs: '100%', sm: 'auto' } }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<SaveIcon />}
                    onClick={handleSave}
                    disabled={loading}
                    sx={{ width: { xs: '100%', sm: 'auto' } }}
                  >
                    {loading ? <CircularProgress size={20} /> : 'Save'}
                  </Button>
                </Box>
              )}
            </Box>

            <Divider sx={{ mb: { xs: 2, sm: 3 } }} />

            <Grid container spacing={{ xs: 2, sm: 3 }}>
              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="First Name"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  disabled={!isEditing || loading}
                  variant={isEditing ? "outlined" : "standard"}
                  InputProps={{
                    readOnly: !isEditing,
                  }}
                />
              </Grid>

              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Last Name"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  disabled={!isEditing || loading}
                  variant={isEditing ? "outlined" : "standard"}
                  InputProps={{
                    readOnly: !isEditing,
                  }}
                />
              </Grid>

              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Email"
                  value={user.email}
                  disabled
                  variant="standard"
                  InputProps={{ readOnly: true }}
                />
              </Grid>

              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Employee ID"
                  value={user.id}
                  disabled
                  variant="standard"
                  InputProps={{ readOnly: true }}
                />
              </Grid>

              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Department"
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  disabled={!isEditing || loading}
                  variant={isEditing ? "outlined" : "standard"}
                  InputProps={{
                    readOnly: !isEditing,
                  }}
                />
              </Grid>

              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Designation"
                  name="designation"
                  value={formData.designation}
                  onChange={handleInputChange}
                  disabled={!isEditing || loading}
                  variant={isEditing ? "outlined" : "standard"}
                  InputProps={{
                    readOnly: !isEditing,
                  }}
                />
              </Grid>

              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Date Joined"
                  value={user.date_joined ? new Date(user.date_joined).toLocaleDateString() : 'N/A'}
                  disabled
                  variant="standard"
                  InputProps={{ readOnly: true }}
                />
              </Grid>

              <Grid xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Status"
                  value={user.is_active ? 'Active' : 'Inactive'}
                  disabled
                  variant="standard"
                  InputProps={{ readOnly: true }}
                />
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Profile;