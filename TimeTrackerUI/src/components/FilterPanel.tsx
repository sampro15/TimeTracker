import { useDispatch, useSelector } from 'react-redux';
import { Box, TextField, MenuItem, Button } from '@mui/material';
import { setFormDestination, setFormStatus, applyFilters, clearFilters } from '../store/slices/filtersSlice';
import type { RootState } from '../store';

const FilterPanel = () => {
  const dispatch = useDispatch();
  const { formDestination, formStatus } = useSelector((state: RootState) => state.filters);

  const handleSearch = () => {
    dispatch(applyFilters());
  };

  const handleClearFilters = () => {
    dispatch(clearFilters());
  };

  return (
    <Box display="flex" flexWrap="wrap" gap={2} mb={4}>
      <TextField
        label="Destination"
        value={formDestination}
        onChange={(e) => dispatch(setFormDestination(e.target.value))}
        placeholder="Enter destination..."
      />
      <TextField
        select
        label="Status"
        value={formStatus}
        onChange={(e) => dispatch(setFormStatus(e.target.value))}
        sx={{ minWidth: 150 }}
      >
        <MenuItem value="">All</MenuItem>
        <MenuItem value="Scheduled">Scheduled</MenuItem>
        <MenuItem value="Boarding">Boarding</MenuItem>
        <MenuItem value="Departed">Departed</MenuItem>
        <MenuItem value="Landed">Landed</MenuItem>
      </TextField>
      <Button variant="contained" color="primary" onClick={handleSearch}>
        Search
      </Button>
      <Button variant="outlined" onClick={handleClearFilters}>
        Clear Filters
      </Button>
    </Box>
  );
};

export default FilterPanel;