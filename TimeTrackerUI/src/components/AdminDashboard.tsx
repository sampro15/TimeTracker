import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Card,
  Grid,
  Chip,
  TablePagination,
} from '@mui/material';
import { format } from 'date-fns';
import { getAllTimeLogs } from '../services/api';
import { useSelector } from 'react-redux';
import { RootState } from '../store';

interface TimeLog {
  id: number;
  userId: number;
  userEmail: string;
  userName: string;
  startUtc: string;
  endUtc: string | null;
  durationMinutes: number | null;
}

const AdminDashboard: React.FC = () => {
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const user = useSelector((state: RootState) => state.auth.user);

  useEffect(() => {
    const fetchTimeLogs = async () => {
      try {
        const logs = await getAllTimeLogs();
        setTimeLogs(logs);
      } catch (error) {
        console.error('Failed to fetch time logs:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTimeLogs();
  }, []);

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Admin Info Card */}
      <Card sx={{ mb: 4, p: 3, bgcolor: 'primary.light', color: 'white' }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item>
            <Typography variant="h6">Admin Dashboard</Typography>
          </Grid>
          <Grid item>
            <Chip 
              label={`Logged in as: ${user?.fullName}`}
              sx={{ bgcolor: 'primary.dark', color: 'white' }}
            />
          </Grid>
        </Grid>
      </Card>

      <Typography variant="h4" component="h1" gutterBottom>
        Time Logs Overview
      </Typography>

      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              <TableCell sx={{ fontWeight: 'bold' }}>User</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Start Time</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>End Time</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Duration</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {timeLogs
              .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
              .map((log) => (
                <TableRow 
                  key={log.id}
                  sx={{ '&:hover': { bgcolor: 'grey.50' } }}
                >
                  <TableCell>
                    <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                      {log.userName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {log.userEmail}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">
                      {format(new Date(log.startUtc), 'PPp')}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {log.endUtc ? (
                      <Typography variant="body2">
                        {format(new Date(log.endUtc), 'PPp')}
                      </Typography>
                    ) : (
                      <Chip 
                        label="Active Session" 
                        color="primary" 
                        size="small"
                      />
                    )}
                  </TableCell>
                  <TableCell>
                    {log.durationMinutes ? (
                      <Typography variant="body2">
                        {Math.floor(log.durationMinutes / 60)}h {log.durationMinutes % 60}m
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        In Progress
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={log.endUtc ? "Completed" : "Active"} 
                      color={log.endUtc ? "success" : "warning"}
                      size="small"
                    />
                  </TableCell>
                </TableRow>
            ))}
          </TableBody>
        </Table>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={timeLogs.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />
      </TableContainer>

      {/* Summary Cards */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Total Sessions</Typography>
            <Typography variant="h4">{timeLogs.length}</Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Active Sessions</Typography>
            <Typography variant="h4">
              {timeLogs.filter(log => !log.endUtc).length}
            </Typography>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>Total Users</Typography>
            <Typography variant="h4">
              {new Set(timeLogs.map(log => log.userId)).size}
            </Typography>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default AdminDashboard;