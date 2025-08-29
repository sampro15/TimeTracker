import React, { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Container,
  Typography,
  Button,
  Paper,
  Grid,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Card,
  Chip,
} from '@mui/material';
import { format } from 'date-fns';
import { clockIn, clockOut, getMyTimeLogs, getAllTimeLogs } from '../services/api';
import { RootState } from '../store';

interface TimeLog {
  id: number;
  userId?: number;
  userEmail?: string;
  userName?: string;
  startUtc: string;
  endUtc: string | null;
  durationMinutes: number | null;
}

const Dashboard: React.FC = () => {
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [clockingInOut, setClockingInOut] = useState(false);
  const user = useSelector((state: RootState) => state.auth.user);
  const isAdmin = user?.role === 'Admin';

  const fetchTimeLogs = async () => {
    try {
      // If admin, fetch all logs, otherwise fetch only personal logs
      const logs = isAdmin ? await getAllTimeLogs() : await getMyTimeLogs();
      setTimeLogs(logs);
    } catch (error) {
      console.error('Failed to fetch time logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeLogs();
  }, [isAdmin]); // Refetch when admin status changes

  const handleClockIn = async () => {
    setClockingInOut(true);
    try {
      await clockIn();
      await fetchTimeLogs();
    } catch (error) {
      console.error('Failed to clock in:', error);
    } finally {
      setClockingInOut(false);
    }
  };

  const handleClockOut = async () => {
    setClockingInOut(true);
    try {
      await clockOut();
      await fetchTimeLogs();
    } catch (error) {
      console.error('Failed to clock out:', error);
    } finally {
      setClockingInOut(false);
    }
  };

  const hasOpenShift = timeLogs.some(log => 
    (!isAdmin && !log.endUtc) || 
    (isAdmin && log.userId === user?.id && !log.endUtc)
  );

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* User Info Card */}
      <Card sx={{ mb: 4, p: 3, bgcolor: isAdmin ? 'secondary.light' : 'primary.light', color: 'white' }}>
        <Grid container spacing={2} alignItems="center" justifyContent="space-between">
          <Grid item>
            <Typography variant="h6">
              {isAdmin ? 'Admin Dashboard' : 'Time Tracking Dashboard'}
            </Typography>
            <Typography variant="subtitle1">
              Welcome, {user?.fullName}
            </Typography>
          </Grid>
          <Grid item>
            <Button
              variant="contained"
              color={hasOpenShift ? 'error' : 'success'}
              size="large"
              onClick={hasOpenShift ? handleClockOut : handleClockIn}
              disabled={clockingInOut}
              sx={{ 
                bgcolor: hasOpenShift ? 'error.dark' : 'success.dark',
                '&:hover': {
                  bgcolor: hasOpenShift ? 'error.main' : 'success.main',
                }
              }}
            >
              {clockingInOut ? (
                <CircularProgress size={24} color="inherit" />
              ) : (
                hasOpenShift ? 'Clock Out' : 'Clock In'
              )}
            </Button>
          </Grid>
        </Grid>
      </Card>

      <Typography variant="h5" component="h2" gutterBottom>
        {isAdmin ? 'All Time Logs' : 'Your Time Logs'}
      </Typography>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow sx={{ bgcolor: 'grey.100' }}>
              {isAdmin && <TableCell sx={{ fontWeight: 'bold' }}>User</TableCell>}
              <TableCell sx={{ fontWeight: 'bold' }}>Start Time</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>End Time</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Duration</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {timeLogs.map((log) => (
              <TableRow 
                key={log.id}
                sx={{ 
                  '&:hover': { bgcolor: 'grey.50' },
                  bgcolor: log.userId === user?.id && !log.endUtc ? 'success.50' : 'inherit'
                }}
              >
                {isAdmin && (
                  <TableCell>
                    <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                      {log.userName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {log.userEmail}
                    </Typography>
                  </TableCell>
                )}
                <TableCell>
                  {format(new Date(log.startUtc), 'PPp')}
                </TableCell>
                <TableCell>
                  {log.endUtc ? (
                    format(new Date(log.endUtc), 'PPp')
                  ) : (
                    <Chip 
                      label="Active Session" 
                      color="success" 
                      size="small"
                    />
                  )}
                </TableCell>
                <TableCell>
                  {log.durationMinutes ? (
                    `${Math.floor(log.durationMinutes / 60)}h ${log.durationMinutes % 60}m`
                  ) : (
                    'In Progress'
                  )}
                </TableCell>
                <TableCell>
                  <Chip 
                    label={log.endUtc ? "Completed" : "Active"} 
                    color={log.endUtc ? "default" : "success"}
                    size="small"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mt: 4 }}>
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
            <Typography variant="h6" gutterBottom>
              {isAdmin ? 'Total Hours (All Users)' : 'Total Hours'}
            </Typography>
            <Typography variant="h4">
              {(() => {
                const totalMinutes = timeLogs.reduce((acc, log) => 
                  acc + (log.durationMinutes || 0), 0);
                const hours = Math.floor(totalMinutes / 60);
                const minutes = totalMinutes % 60;
                return `${hours}h ${minutes}m`;
              })()}
            </Typography>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default Dashboard;