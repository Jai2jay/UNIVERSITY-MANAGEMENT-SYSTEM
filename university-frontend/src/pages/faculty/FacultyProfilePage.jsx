import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardHeader,
  TextField,
  Button,
  Avatar,
  CircularProgress,
  Alert,
  Divider,
  IconButton,
  InputAdornment,
} from '@mui/material';
import {
  Edit as EditIcon,
  Save as SaveIcon,
  Cancel as CancelIcon,
  Visibility,
  VisibilityOff,
  Person as PersonIcon,
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import Layout from '../../components/common/Layout';
import { useAuth } from '../../context/AuthContext';
import facultyService from '../../api/facultyService';
import authService from '../../api/authService';

const ProfileField = ({ label, value }) => (
  <Box sx={{ mb: 2 }}>
    <Typography variant="caption" color="text.secondary" gutterBottom>
      {label}
    </Typography>
    <Typography variant="body1">{value || '—'}</Typography>
  </Box>
);

const FacultyProfilePage = () => {
  const { user } = useAuth();
  const [facultyData, setFacultyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit mode
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({ phone_number: '', specialization: '' });
  const [saving, setSaving] = useState(false);

  // Change password
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    new: false,
    confirm: false,
  });
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await facultyService.getFacultyById(user.profile_id);
        setFacultyData(data);
        setEditData({
          phone_number: data.phone_number || '',
          specialization: data.specialization || '',
        });
      } catch (err) {
        const message = err.response?.data?.message || 'Failed to load profile';
        setError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchProfile();
    }
  }, [user?.id]);

  const handleEditToggle = () => {
    if (editMode) {
      setEditData({
        phone_number: facultyData?.phone_number || '',
        specialization: facultyData?.specialization || '',
      });
    }
    setEditMode(!editMode);
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const updated = await facultyService.patchFaculty(user.profile_id, {
        phone_number: editData.phone_number,
        specialization: editData.specialization,
      });
      setFacultyData((prev) => ({ ...prev, ...updated }));
      setEditMode(false);
      toast.success('Profile updated successfully');
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to update profile';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const { oldPassword, newPassword, confirmPassword } = passwordData;

    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    try {
      setChangingPassword(true);
      await authService.changePassword(oldPassword, newPassword, confirmPassword);
      setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully');
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to change password';
      toast.error(message);
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          My Profile
        </Typography>

        <Grid container spacing={3}>
          {/* Profile Info Card */}
          <Grid item xs={12} md={4}>
            <Card sx={{ textAlign: 'center', py: 3 }}>
              <CardContent>
                <Avatar
                  src={facultyData?.profile_picture}
                  sx={{ width: 120, height: 120, mx: 'auto', mb: 2, bgcolor: '#1976d2' }}
                >
                  <PersonIcon sx={{ fontSize: 60 }} />
                </Avatar>
                <Typography variant="h5" fontWeight="bold">
                  {facultyData?.first_name} {facultyData?.last_name}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {facultyData?.email}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Faculty ID: {facultyData?.faculty_id}
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          {/* Details Card */}
          <Grid item xs={12} md={8}>
            <Card>
              <CardHeader
                title="Personal Information"
                action={
                  <IconButton onClick={handleEditToggle} color={editMode ? 'error' : 'primary'}>
                    {editMode ? <CancelIcon /> : <EditIcon />}
                  </IconButton>
                }
              />
              <Divider />
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="First Name" value={facultyData?.first_name} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Last Name" value={facultyData?.last_name} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Email" value={facultyData?.email} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Faculty ID" value={facultyData?.faculty_id} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    {editMode ? (
                      <TextField
                        label="Phone Number"
                        value={editData.phone_number}
                        onChange={(e) =>
                          setEditData((prev) => ({ ...prev, phone_number: e.target.value }))
                        }
                        fullWidth
                        size="small"
                      />
                    ) : (
                      <ProfileField label="Phone Number" value={facultyData?.phone_number} />
                    )}
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    {editMode ? (
                      <TextField
                        label="Specialization"
                        value={editData.specialization}
                        onChange={(e) =>
                          setEditData((prev) => ({ ...prev, specialization: e.target.value }))
                        }
                        fullWidth
                        size="small"
                      />
                    ) : (
                      <ProfileField label="Specialization" value={facultyData?.specialization} />
                    )}
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Qualification" value={facultyData?.qualification} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField
                      label="Experience"
                      value={
                        facultyData?.experience
                          ? `${facultyData.experience} year${facultyData.experience !== 1 ? 's' : ''}`
                          : null
                      }
                    />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Department" value={facultyData?.department_name} />
                  </Grid>
                </Grid>

                {editMode && (
                  <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                    <Button
                      variant="contained"
                      startIcon={<SaveIcon />}
                      onClick={handleSaveProfile}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                    <Button
                      variant="outlined"
                      startIcon={<CancelIcon />}
                      onClick={handleEditToggle}
                    >
                      Cancel
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Change Password Card */}
            <Card sx={{ mt: 3 }}>
              <CardHeader title="Change Password" />
              <Divider />
              <CardContent>
                <Box component="form" onSubmit={handleChangePassword}>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        label="Current Password"
                        type={showPasswords.old ? 'text' : 'password'}
                        value={passwordData.oldPassword}
                        onChange={(e) =>
                          setPasswordData((prev) => ({ ...prev, oldPassword: e.target.value }))
                        }
                        fullWidth
                        size="small"
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                onClick={() =>
                                  setShowPasswords((prev) => ({ ...prev, old: !prev.old }))
                                }
                              >
                                {showPasswords.old ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        label="New Password"
                        type={showPasswords.new ? 'text' : 'password'}
                        value={passwordData.newPassword}
                        onChange={(e) =>
                          setPasswordData((prev) => ({ ...prev, newPassword: e.target.value }))
                        }
                        fullWidth
                        size="small"
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                onClick={() =>
                                  setShowPasswords((prev) => ({ ...prev, new: !prev.new }))
                                }
                              >
                                {showPasswords.new ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        label="Confirm New Password"
                        type={showPasswords.confirm ? 'text' : 'password'}
                        value={passwordData.confirmPassword}
                        onChange={(e) =>
                          setPasswordData((prev) => ({
                            ...prev,
                            confirmPassword: e.target.value,
                          }))
                        }
                        fullWidth
                        size="small"
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                onClick={() =>
                                  setShowPasswords((prev) => ({
                                    ...prev,
                                    confirm: !prev.confirm,
                                  }))
                                }
                              >
                                {showPasswords.confirm ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={changingPassword}
                      >
                        {changingPassword ? 'Changing...' : 'Change Password'}
                      </Button>
                    </Grid>
                  </Grid>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Layout>
  );
};

export default FacultyProfilePage;
