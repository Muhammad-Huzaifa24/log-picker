import { useCallback, useMemo } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { List, type ListImperativeAPI } from 'react-window';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  filtersReset,
  selectErrorMessage,
  selectGroupedCalls,
  selectHasActiveFilters,
  selectInspectorStatus,
  selectTotalCallCount,
} from '../store';
import RequestRow, { REQUEST_ROW_HEIGHT, type RequestRowData } from './RequestRow';

interface RequestListProps {
  listRef: React.RefObject<ListImperativeAPI | null>;
  isSplitMode: boolean;
  onRetryCapture: () => void;
}

export default function RequestList({ listRef, isSplitMode, onRetryCapture }: RequestListProps) {
  const theme = useTheme();
  const dispatch = useAppDispatch();

  const groupedCalls = useAppSelector(selectGroupedCalls);
  const totalCount = useAppSelector(selectTotalCallCount);
  const hasActiveFilters = useAppSelector(selectHasActiveFilters);
  const status = useAppSelector(selectInspectorStatus);
  const errorMessage = useAppSelector(selectErrorMessage);

  const rowProps = useMemo<RequestRowData>(
    () => ({ items: groupedCalls, isSplitMode }),
    [groupedCalls, isSplitMode],
  );

  const rowKey = useCallback(
    (index: number, data: RequestRowData) => data.items[index]?.call.id ?? index,
    [],
  );

  if (status === 'loading' && totalCount === 0) {
    return (
      <Box
        role="status"
        aria-live="polite"
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          p: 4,
          bgcolor: theme.tokens.colors.canvas,
        }}
      >
        <CircularProgress size={20} />
        <Typography variant="body2" color="text.secondary">
          Reading DevTools network history…
        </Typography>
      </Box>
    );
  }

  if (status === 'error') {
    return (
      <Box
        role="alert"
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          gap: 2,
          p: 4,
          bgcolor: theme.tokens.colors.canvas,
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: theme.tokens.colors.danger }}>
          <ErrorOutlineOutlinedIcon fontSize="small" />
          <Typography variant="h6" color="inherit">
            Unable to capture network requests
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary">
          {errorMessage ||
            'Chrome DevTools network access failed. Reload the page or reopen DevTools and try again.'}
        </Typography>
        <Button variant="outlined" onClick={onRetryCapture}>
          Retry capture
        </Button>
      </Box>
    );
  }

  if (groupedCalls.length === 0) {
    const isFilteredEmpty = totalCount > 0 || hasActiveFilters;
    return (
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          justifyContent: 'center',
          gap: 1.5,
          p: 4,
          bgcolor: theme.tokens.colors.canvas,
        }}
      >
        <Typography variant="h6">
          {isFilteredEmpty ? 'No matching requests' : 'No requests yet. Interact with the page to start capturing'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {isFilteredEmpty
            ? 'Adjust your search or active filter chips to see captured calls.'
            : 'Requests are recorded while DevTools is open. Turn off XHR/Fetch to see static assets.'}
        </Typography>
        {isFilteredEmpty && (
          <Button variant="outlined" onClick={() => dispatch(filtersReset())} sx={{ mt: 1 }}>
            Reset filters
          </Button>
        )}
      </Box>
    );
  }

  return (
    <Box
      role="region"
      aria-label="Captured network requests"
      sx={{
        flex: 1,
        minHeight: 0,
        bgcolor: theme.tokens.colors.canvas,
      }}
    >
      <List
        listRef={listRef}
        rowCount={groupedCalls.length}
        rowHeight={REQUEST_ROW_HEIGHT}
        rowComponent={RequestRow}
        rowProps={rowProps}
        rowKey={rowKey}
        overscanCount={6}
        style={{ height: '100%', width: '100%' }}
      />
    </Box>
  );
}
