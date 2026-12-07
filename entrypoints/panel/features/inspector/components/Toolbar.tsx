import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import CloseIcon from '@mui/icons-material/Close';
import DeleteSweepOutlinedIcon from '@mui/icons-material/DeleteSweepOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LockOpenOutlinedIcon from '@mui/icons-material/LockOpenOutlined';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { apiOnlySet, includeHeadersSet, redactSet, selectSettings } from '@/store/settingsSlice';
import {
  allDomainsRestored,
  callsCleared,
  domainRestored,
  failedOnlySet,
  methodToggled,
  methodsCleared,
  querySet,
  selectAvailableMethods,
  selectFilters,
  selectHiddenDomains,
  selectInspectedHost,
  statusGroupToggled,
  statusGroupsCleared,
  thisSiteOnlySet,
} from '../store';
import type { StatusGroup } from '../types';

interface ToolbarProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

const STATUS_GROUP_OPTIONS: { value: StatusGroup; label: string }[] = [
  { value: '2xx', label: '2xx Success' },
  { value: '3xx', label: '3xx Redirect' },
  { value: '4xx', label: '4xx Client error' },
  { value: '5xx', label: '5xx Server error' },
  { value: 'err', label: 'Network error' },
];

export default function Toolbar({ searchInputRef }: ToolbarProps) {
  const theme = useTheme();
  const dispatch = useAppDispatch();

  const filters = useAppSelector(selectFilters);
  const availableMethods = useAppSelector(selectAvailableMethods);
  const hiddenDomains = useAppSelector(selectHiddenDomains);
  const inspectedHost = useAppSelector(selectInspectedHost);
  const { apiOnly, includeHeaders, redact } = useAppSelector(selectSettings);

  const [methodAnchor, setMethodAnchor] = useState<HTMLElement | null>(null);
  const [statusAnchor, setStatusAnchor] = useState<HTMLElement | null>(null);
  const [hiddenAnchor, setHiddenAnchor] = useState<HTMLElement | null>(null);

  const methodLabel =
    filters.methods.length === 0
      ? 'Method'
      : filters.methods.length === 1
        ? filters.methods[0]
        : `Method (${filters.methods.length})`;

  const statusLabel =
    filters.statusGroups.length === 0
      ? 'Status'
      : filters.statusGroups.length === 1
        ? (filters.statusGroups[0]?.toUpperCase() ?? 'Status')
        : `Status (${filters.statusGroups.length})`;

  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1.5,
        px: 3,
        py: 2,
        bgcolor: theme.tokens.colors.surface,
        borderBottom: `1px solid ${theme.tokens.colors.hairline}`,
      }}
    >
      {/* Row 1: Search input + Clear */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <TextField
          inputRef={searchInputRef}
          fullWidth
          size="small"
          placeholder="Filter by URL, method, or status"
          value={filters.query}
          onChange={(e) => dispatch(querySet(e.target.value))}
          slotProps={{
            htmlInput: {
              'aria-label': 'Filter requests',
            },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 16, color: theme.tokens.colors.inkMuted }} />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  {filters.query ? (
                    <IconButton
                      size="small"
                      aria-label="Clear filter"
                      onClick={() => dispatch(querySet(''))}
                    >
                      <CloseIcon sx={{ fontSize: 14 }} />
                    </IconButton>
                  ) : (
                    <Box
                      component="kbd"
                      aria-hidden="true"
                      sx={{
                        px: 1,
                        py: 0.25,
                        fontSize: 11,
                        fontFamily: theme.tokens.fonts.mono,
                        color: theme.tokens.colors.inkMuted,
                        border: `1px solid ${theme.tokens.colors.hairline}`,
                        borderRadius: `${theme.tokens.radii.xs}px`,
                        lineHeight: 1.2,
                      }}
                    >
                      /
                    </Box>
                  )}
                </InputAdornment>
              ),
              sx: {
                bgcolor: theme.tokens.colors.canvas,
                borderRadius: `${theme.tokens.radii.sm}px`,
                fontSize: 12,
                height: 30,
              },
            },
          }}
        />

        <Tooltip title="Clear captured requests">
          <Button
            color="inherit"
            startIcon={<DeleteSweepOutlinedIcon fontSize="small" />}
            onClick={() => dispatch(callsCleared())}
            sx={{ color: theme.tokens.colors.inkMuted, flexShrink: 0 }}
          >
            Clear
          </Button>
        </Tooltip>
      </Box>

      {/* Row 2: Filter chips */}
      <Box
        role="group"
        aria-label="Request filters"
        sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}
      >
        <Chip
          label={methodLabel}
          deleteIcon={<ArrowDropDownIcon />}
          onDelete={(e) => setMethodAnchor(e.currentTarget as HTMLElement)}
          onClick={(e) => setMethodAnchor(e.currentTarget)}
          variant={filters.methods.length > 0 ? 'filled' : 'outlined'}
          color={filters.methods.length > 0 ? 'primary' : 'default'}
          aria-haspopup="menu"
          aria-expanded={Boolean(methodAnchor)}
        />

        <Chip
          label={statusLabel}
          deleteIcon={<ArrowDropDownIcon />}
          onDelete={(e) => setStatusAnchor(e.currentTarget as HTMLElement)}
          onClick={(e) => setStatusAnchor(e.currentTarget)}
          variant={filters.statusGroups.length > 0 ? 'filled' : 'outlined'}
          color={filters.statusGroups.length > 0 ? 'primary' : 'default'}
          aria-haspopup="menu"
          aria-expanded={Boolean(statusAnchor)}
        />

        <Chip
          label="XHR/Fetch"
          clickable
          aria-pressed={apiOnly}
          variant={apiOnly ? 'filled' : 'outlined'}
          color={apiOnly ? 'primary' : 'default'}
          onClick={() => dispatch(apiOnlySet(!apiOnly))}
        />

        <Chip
          label="Failed only"
          clickable
          aria-pressed={filters.failedOnly}
          variant={filters.failedOnly ? 'filled' : 'outlined'}
          color={filters.failedOnly ? 'error' : 'default'}
          onClick={() => dispatch(failedOnlySet(!filters.failedOnly))}
        />

        <Tooltip
          title={
            inspectedHost
              ? `Show only calls to ${inspectedHost}`
              : 'Inspected site host unavailable'
          }
        >
          <span>
            <Chip
              label="This site only"
              clickable={Boolean(inspectedHost)}
              disabled={!inspectedHost}
              aria-pressed={filters.thisSiteOnly}
              variant={filters.thisSiteOnly ? 'filled' : 'outlined'}
              color={filters.thisSiteOnly ? 'primary' : 'default'}
              onClick={() => dispatch(thisSiteOnlySet(!filters.thisSiteOnly))}
            />
          </span>
        </Tooltip>

        {hiddenDomains.length > 0 && (
          <Chip
            icon={<VisibilityOffOutlinedIcon sx={{ fontSize: 14 }} />}
            label={`Hidden (${hiddenDomains.length})`}
            onClick={(e) => setHiddenAnchor(e.currentTarget)}
            variant="outlined"
            aria-haspopup="menu"
            aria-expanded={Boolean(hiddenAnchor)}
          />
        )}
      </Box>

      {/* Row 3: Report options + Mask indicator + Copy split button */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          pt: 1,
          borderTop: `1px solid ${theme.tokens.colors.hairline}`,
        }}
      >
        <Box
          role="group"
          aria-label="Report options"
          sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            Report options:
          </Typography>

          <Box
            component="label"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              cursor: 'pointer',
              userSelect: 'none',
            }}
          >
            <Switch
              size="small"
              checked={includeHeaders}
              onChange={(e) => dispatch(includeHeadersSet(e.target.checked))}
              slotProps={{ input: { 'aria-label': 'Include headers' } }}
            />
            <Typography variant="caption">Include headers</Typography>
          </Box>

          <Box
            component="label"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
              cursor: 'pointer',
              userSelect: 'none',
            }}
          >
            <Switch
              size="small"
              checked={redact}
              onChange={(e) => dispatch(redactSet(e.target.checked))}
              slotProps={{ input: { 'aria-label': 'Mask secrets' } }}
            />
            <Typography variant="caption">Mask secrets</Typography>
          </Box>

          <Box
            aria-live="polite"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              px: 1.5,
              py: 0.25,
              borderRadius: `${theme.tokens.radii.xs}px`,
              bgcolor: redact ? theme.tokens.colors.selectedBg : 'transparent',
              border: `1px solid ${redact ? theme.tokens.colors.accent : theme.tokens.colors.warning}`,
              color: redact ? theme.tokens.colors.accent : theme.tokens.colors.warning,
            }}
          >
            {redact ? (
              <LockOutlinedIcon sx={{ fontSize: 12 }} />
            ) : (
              <LockOpenOutlinedIcon sx={{ fontSize: 12 }} />
            )}
            <Typography variant="caption" sx={{ fontWeight: 500, color: 'inherit' }}>
              {redact ? 'Secrets masked' : 'Masking off'}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Method menu */}
      <Menu
        anchorEl={methodAnchor}
        open={Boolean(methodAnchor)}
        onClose={() => setMethodAnchor(null)}
      >
        {availableMethods.map((method) => (
          <MenuItem key={method} dense onClick={() => dispatch(methodToggled(method))}>
            <Checkbox size="small" checked={filters.methods.includes(method)} sx={{ p: 0.5, mr: 1 }} />
            <ListItemText
              primary={method}
              slotProps={{ primary: { sx: { fontFamily: theme.tokens.fonts.mono, fontSize: 12 } } }}
            />
          </MenuItem>
        ))}
        {filters.methods.length > 0 && [
          <Divider key="div" />,
          <MenuItem
            key="clear"
            dense
            onClick={() => {
              dispatch(methodsCleared());
              setMethodAnchor(null);
            }}
          >
            <ListItemText primary="Clear method filter" />
          </MenuItem>,
        ]}
      </Menu>

      {/* Status group menu */}
      <Menu
        anchorEl={statusAnchor}
        open={Boolean(statusAnchor)}
        onClose={() => setStatusAnchor(null)}
      >
        {STATUS_GROUP_OPTIONS.map((opt) => (
          <MenuItem key={opt.value} dense onClick={() => dispatch(statusGroupToggled(opt.value))}>
            <Checkbox
              size="small"
              checked={filters.statusGroups.includes(opt.value)}
              sx={{ p: 0.5, mr: 1 }}
            />
            <ListItemText primary={opt.label} />
          </MenuItem>
        ))}
        {filters.statusGroups.length > 0 && [
          <Divider key="div" />,
          <MenuItem
            key="clear"
            dense
            onClick={() => {
              dispatch(statusGroupsCleared());
              setStatusAnchor(null);
            }}
          >
            <ListItemText primary="Clear status filter" />
          </MenuItem>,
        ]}
      </Menu>

      {/* Hidden domains menu */}
      <Menu
        anchorEl={hiddenAnchor}
        open={Boolean(hiddenAnchor)}
        onClose={() => setHiddenAnchor(null)}
      >
        {hiddenDomains.map((domain) => (
          <MenuItem
            key={domain}
            dense
            onClick={() => {
              dispatch(domainRestored(domain));
              if (hiddenDomains.length <= 1) setHiddenAnchor(null);
            }}
          >
            <ListItemText primary={`Show ${domain}`} />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          dense
          onClick={() => {
            dispatch(allDomainsRestored());
            setHiddenAnchor(null);
          }}
        >
          <ListItemText primary="Show all domains" />
        </MenuItem>
      </Menu>
    </Box>
  );
}
