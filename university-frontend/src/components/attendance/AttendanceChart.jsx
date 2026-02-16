import React, { useMemo } from 'react';
import { Box, Paper, Typography, Grid, useTheme } from '@mui/material';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const STATUS_COLORS = {
  Present: '#4caf50',
  Absent: '#f44336',
  Late: '#ff9800',
  Excused: '#2196f3',
};

const AttendanceChart = ({ data = [] }) => {
  const theme = useTheme();

  const pieData = useMemo(() => {
    const counts = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    data.forEach((record) => {
      if (counts.hasOwnProperty(record.status)) {
        counts[record.status]++;
      }
    });
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [data]);

  const barData = useMemo(() => {
    const courseMap = {};
    data.forEach((record) => {
      if (!courseMap[record.course_name]) {
        courseMap[record.course_name] = { total: 0, present: 0 };
      }
      courseMap[record.course_name].total++;
      if (record.status === 'Present' || record.status === 'Late') {
        courseMap[record.course_name].present++;
      }
    });
    return Object.entries(courseMap).map(([course, { total, present }]) => ({
      course,
      percentage: total > 0 ? Number(((present / total) * 100).toFixed(1)) : 0,
    }));
  }, [data]);

  if (!data.length) {
    return (
      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="text.secondary">No attendance data available for charts.</Typography>
      </Paper>
    );
  }

  return (
    <Grid container spacing={3}>
      {/* Pie Chart */}
      <Grid item xs={12} md={5}>
        <Paper sx={{ p: 2, height: '100%' }}>
          <Typography variant="h6" gutterBottom fontWeight={600}>
            Overall Distribution
          </Typography>
          <Box sx={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={STATUS_COLORS[entry.name] || theme.palette.grey[400]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value} records`, name]}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </Box>
        </Paper>
      </Grid>

      {/* Bar Chart */}
      <Grid item xs={12} md={7}>
        <Paper sx={{ p: 2, height: '100%' }}>
          <Typography variant="h6" gutterBottom fontWeight={600}>
            Course-wise Attendance
          </Typography>
          <Box sx={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={barData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="course"
                  tick={{ fontSize: 12 }}
                  interval={0}
                  angle={-30}
                  textAnchor="end"
                  height={80}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 12 }}
                  label={{
                    value: 'Attendance %',
                    angle: -90,
                    position: 'insideLeft',
                    style: { fontSize: 12 },
                  }}
                />
                <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} />
                <Legend />
                <Bar
                  dataKey="percentage"
                  name="Attendance %"
                  radius={[4, 4, 0, 0]}
                >
                  {barData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.percentage >= 75
                          ? '#4caf50'
                          : entry.percentage >= 65
                          ? '#ff9800'
                          : '#f44336'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Paper>
      </Grid>
    </Grid>
  );
};

export default AttendanceChart;
