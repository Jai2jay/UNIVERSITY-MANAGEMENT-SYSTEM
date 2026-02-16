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
import studentService from '../../api/studentService';
import authService from '../../api/authService';

const ProfileField = ({ label, value }) => (
  <Box sx={{ mb: 2 }}>
    <Typography variant="caption" color="text.secondary" gutterBottom>
      {label}
    </Typography>
    <Typography variant="body1">{value || '—'}</Typography>
  </Box>
);

const StudentProfilePage = () => {
  const { user } = useAuth();
  const [studentData, setStudentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit mode
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState({ phone_number: '' });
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
        const data = await studentService.getStudentById(user.profile_id);
        setStudentData(data);
        setEditData({ phone_number: data.phone_number || '' });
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
      setEditData({ phone_number: studentData?.phone_number || '' });
    }
    setEditMode(!editMode);
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const updated = await studentService.patchStudent(user.profile_id, {
        phone_number: editData.phone_number,
      });
      setStudentData((prev) => ({ ...prev, ...updated }));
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
                  src={studentData?.profile_picture}
                  sx={{ width: 120, height: 120, mx: 'auto', mb: 2, bgcolor: '#1976d2' }}
                >
                  <PersonIcon sx={{ fontSize: 60 }} />
                </Avatar>
                <Typography variant="h5" fontWeight="bold">
                  {studentData?.first_name} {studentData?.last_name}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {studentData?.email}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Student ID: {studentData?.student_id}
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
              <CardContent>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="First Name" value={studentData?.first_name} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Last Name" value={studentData?.last_name} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Email" value={studentData?.email} />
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
                      <ProfileField label="Phone Number" value={studentData?.phone_number} />
                    )}
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Date of Birth" value={studentData?.date_of_birth} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField label="Gender" value={studentData?.gender} />
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <ProfileField
                      label="Department"
                      value={studentData?.department_name || studentData?.department}
                    />
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <ProfileField label="Year" value={studentData?.year} />
                  </Grid>
                  <Grid item xs={12} sm={3}>
                    <ProfileField label="Section" value={studentData?.section} />
                  </Grid>
                </Grid>

                {editMode && (
                  <Box display="flex" justifyContent="flex-end" mt={2}>
                    <Button
                      variant="contained"
                      startIcon={<SaveIcon />}
                      onClick={handleSaveProfile}
                      disabled={saving}
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </Box>
                )}
              </CardContent>
            </Card>

            {/* Change Password Card */}
            <Card sx={{ mt: 3 }}>
              <CardHeader title="Change Password" />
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
                                onClick={() =>
                                  setShowPasswords((prev) => ({ ...prev, old: !prev.old }))
                                }
                                edge="end"
                                size="small"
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
                                onClick={() =>
                                  setShowPasswords((prev) => ({ ...prev, new: !prev.new }))
                                }
                                edge="end"
                                size="small"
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
                                onClick={() =>
                                  setShowPasswords((prev) => ({
                                    ...prev,
                                    confirm: !prev.confirm,
                                  }))
                                }
                                edge="end"
                                size="small"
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
                        color="primary"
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

export default StudentProfilePage;
