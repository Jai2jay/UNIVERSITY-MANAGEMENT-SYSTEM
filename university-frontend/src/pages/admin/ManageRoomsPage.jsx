import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  TextField,
  Grid,
  MenuItem,
  FormControlLabel,
  Switch,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import { Add, Edit, Delete, Refresh } from '@mui/icons-material';
import { toast } from 'react-toastify';
import { validateForm, required } from '../../utils/validators';
import Layout from '../../components/common/Layout';
import DataTable from '../../components/common/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useAuth } from '../../context/AuthContext';
import timetableService from '../../api/timetableService';

const INITIAL_FORM = {
  room_number: '',
  room_name: '',
  building: '',
  room_type: 'Classroom',
  capacity: '',
  floor: '',
  has_projector: false,
  has_ac: false,
  is_available: true,
};

const ROOM_TYPES = ['Classroom', 'Lab', 'Seminar Hall', 'Auditorium', 'Conference Room'];

const ManageRoomsPage = () => {
  useAuth();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await timetableService.getAllRooms();
      setRooms(Array.isArray(response) ? response : response.results || []);
    } catch (err) {
      setError('Failed to load rooms.');
      toast.error('Failed to load rooms.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleSwitchChange = (name) => (e) => {
    setFormData((prev) => ({ ...prev, [name]: e.target.checked }));
  };

  const handleAdd = () => {
    setFormData(INITIAL_FORM);
    setFormErrors({});
    setAddOpen(true);
  };

  const handleEdit = (room) => {
    setSelectedRoom(room);
    setFormData({
      room_number: room.room_number || '',
      room_name: room.room_name || '',
      building: room.building || '',
      room_type: room.room_type || 'Classroom',
      capacity: room.capacity || '',
      floor: room.floor ?? '',
      has_projector: room.has_projector ?? false,
      has_ac: room.has_ac ?? false,
      is_available: room.is_available ?? true,
    });
    setFormErrors({});
    setEditOpen(true);
  };

  const handleDeleteClick = (room) => {
    setSelectedRoom(room);
    setDeleteOpen(true);
  };

  const validateRoomForm = () => {
    const rules = {
      room_number: [required],
      building: [required],
      room_type: [required],
      capacity: [required],
    };
    const errors = validateForm(formData, rules);
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddSubmit = async () => {
    if (!validateRoomForm()) return;
    try {
      setSubmitting(true);
      await timetableService.createRoom(formData);
      toast.success('Room added successfully!');
      setAddOpen(false);
      fetchRooms();
    } catch (err) {
      toast.error('Failed to add room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async () => {
    if (!selectedRoom) return;
    if (!validateRoomForm()) return;
    try {
      setSubmitting(true);
      await timetableService.updateRoom(selectedRoom.id, formData);
      toast.success('Room updated successfully!');
      setEditOpen(false);
      fetchRooms();
    } catch (err) {
      toast.error('Failed to update room.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedRoom) return;
    try {
      await timetableService.deleteRoom(selectedRoom.id);
      toast.success('Room deleted successfully!');
      setDeleteOpen(false);
      fetchRooms();
    } catch (err) {
      toast.error('Failed to delete room.');
    }
  };

  const columns = [
    { field: 'room_number', headerName: 'Room No.' },
    { field: 'room_name', headerName: 'Room Name' },
    { field: 'building', headerName: 'Building' },
    {
      field: 'room_type',
      headerName: 'Type',
      renderCell: (row) => (
        <Chip
          label={row.room_type}
          size="small"
          color={row.room_type === 'Lab' ? 'success' : row.room_type === 'Classroom' ? 'primary' : 'default'}
          variant="outlined"
        />
      ),
    },
    { field: 'capacity', headerName: 'Capacity' },
    { field: 'floor', headerName: 'Floor' },
    {
      field: 'has_projector',
      headerName: 'Projector',
      renderCell: (row) => (
        <Chip label={row.has_projector ? 'Yes' : 'No'} size="small" color={row.has_projector ? 'success' : 'default'} />
      ),
    },
    {
      field: 'has_ac',
      headerName: 'AC',
      renderCell: (row) => (
        <Chip label={row.has_ac ? 'Yes' : 'No'} size="small" color={row.has_ac ? 'info' : 'default'} />
      ),
    },
    {
      field: 'is_available',
      headerName: 'Available',
      renderCell: (row) => (
        <Chip
          label={row.is_available ? 'Available' : 'Unavailable'}
          size="small"
          color={row.is_available ? 'success' : 'error'}
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      sortable: false,
      renderCell: (row) => (
        <Box>
          <Tooltip title="Edit">
            <IconButton size="small" onClick={() => handleEdit(row)}>
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton size="small" color="error" onClick={() => handleDeleteClick(row)}>
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const renderForm = (isEdit = false) => (
    <Grid container spacing={2}>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Room Number"
          name="room_number"
          value={formData.room_number}
          onChange={handleChange}
          required
          size="small"
          disabled={isEdit}
          error={!!formErrors.room_number}
          helperText={formErrors.room_number}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Room Name"
          name="room_name"
          value={formData.room_name}
          onChange={handleChange}
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          label="Building"
          name="building"
          value={formData.building}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.building}
          helperText={formErrors.building}
        />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField
          fullWidth
          select
          label="Room Type"
          name="room_type"
          value={formData.room_type}
          onChange={handleChange}
          required
          size="small"
          error={!!formErrors.room_type}
          helperText={formErrors.room_type}
        >
          {ROOM_TYPES.map((t) => (
            <MenuItem key={t} value={t}>
              {t}
            </MenuItem>
          ))}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={4}>
        <TextField
          fullWidth
          label="Capacity"
          name="capacity"
          value={formData.capacity}
          onChange={handleChange}
          type="number"
          required
          size="small"
          inputProps={{ min: 1 }}
          error={!!formErrors.capacity}
          helperText={formErrors.capacity}
        />
      </Grid>
      <Grid item xs={12} sm={4}>
        <TextField
          fullWidth
          label="Floor"
          name="floor"
          value={formData.floor}
          onChange={handleChange}
          type="number"
          size="small"
        />
      </Grid>
      <Grid item xs={12} sm={4}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5 }}>
          <FormControlLabel
            control={<Switch checked={formData.has_projector} onChange={handleSwitchChange('has_projector')} />}
            label="Has Projector"
          />
          <FormControlLabel
            control={<Switch checked={formData.has_ac} onChange={handleSwitchChange('has_ac')} />}
            label="Has AC"
          />
          <FormControlLabel
            control={<Switch checked={formData.is_available} onChange={handleSwitchChange('is_available')} />}
            label="Available"
          />
        </Box>
      </Grid>
    </Grid>
  );

  if (loading) {
    return (
      <Layout>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h4" fontWeight={700}>
          Manage Rooms
        </Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<Refresh />} onClick={fetchRooms}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add />} onClick={handleAdd}>
            Add Room
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <DataTable
        columns={columns}
        data={rooms}
        title={`Rooms (${rooms.length})`}
        searchable
        searchFields={['room_number', 'room_name', 'building', 'room_type']}
      />

      {/* Add Room Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Room"
        maxWidth="sm"
        actions={
          <>
            <Button onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleAddSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Add Room'}
            </Button>
          </>
        }
      >
        {renderForm(false)}
      </Modal>

      {/* Edit Room Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit Room"
        maxWidth="sm"
        actions={
          <>
            <Button onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button variant="contained" onClick={handleEditSubmit} disabled={submitting}>
              {submitting ? <CircularProgress size={20} /> : 'Update Room'}
            </Button>
          </>
        }
      >
        {renderForm(true)}
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Room"
        message={`Are you sure you want to delete room "${selectedRoom?.room_number || ''}"?`}
        confirmText="Delete"
        confirmColor="error"
      />
    </Layout>
  );
};

export default ManageRoomsPage;
