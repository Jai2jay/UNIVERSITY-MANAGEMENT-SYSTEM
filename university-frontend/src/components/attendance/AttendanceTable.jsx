import React from 'react';
import { Chip } from '@mui/material';
import DataTable from '../common/DataTable';
import { formatDate } from '../../utils/formatters';

const STATUS_COLORS = {
  Present: { bg: '#e8f5e9', color: '#2e7d32', chipColor: 'success' },
  Absent: { bg: '#ffebee', color: '#c62828', chipColor: 'error' },
  Late: { bg: '#fff3e0', color: '#e65100', chipColor: 'warning' },
  Excused: { bg: '#e3f2fd', color: '#1565c0', chipColor: 'info' },
};

const columns = [
  {
    field: 'student_name',
    headerName: 'Student Name',
    sortable: true,
  },
  {
    field: 'student_id_display',
    headerName: 'Student ID',
    sortable: true,
  },
  {
    field: 'course_name',
    headerName: 'Course',
    sortable: true,
  },
  {
    field: 'date',
    headerName: 'Date',
    sortable: true,
    render: (row) => formatDate(row.date),
  },
  {
    field: 'status',
    headerName: 'Status',
    sortable: true,
    render: (row) => {
      const statusInfo = STATUS_COLORS[row.status] || {
        chipColor: 'default',
      };
      return (
        <Chip
          label={row.status}
          size="small"
          color={statusInfo.chipColor}
          sx={{ fontWeight: 600, minWidth: 80 }}
        />
      );
    },
  },
  {
    field: 'remarks',
    headerName: 'Remarks',
    sortable: false,
  },
];

const AttendanceTable = ({ data = [] }) => {
  return (
    <DataTable
      columns={columns}
      data={data}
      title="Attendance Records"
      searchable
      searchFields={['student_name', 'student_id_display', 'course_name', 'status']}
      initialRowsPerPage={10}
    />
  );
};

export default AttendanceTable;
