import { memo, useState, type ReactElement } from 'react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import type { RowComponentProps } from 'react-window';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { callSelected, domainHidden, selectSelectedId } from '../store';
import type { GroupedCall } from '../types';
import { formatBytes, formatDuration, isFailedStatus } from '../utils/formatMetrics';
import { middleTruncate } from '../utils/middleTruncate';

export interface RequestRowData {
  items: GroupedCall[];
  isSplitMode: boolean;
}

export const REQUEST_ROW_HEIGHT = 54;

const RequestRow = memo(function RequestRow({
  index,
  style,
  ariaAttributes,
  items,
  isSplitMode,
}: RowComponentProps<RequestRowData>) {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const group = items[index];
  const call = group?.call;
  const selected = useAppSelector((state) => (call ? selectSelectedId(state) === call.id : false));
  const [menuPosition, setMenuPosition] = useState<{ left: number; top: number } | null>(null);

  if (!call) return null;

  const failed = isFailedStatus(call.status);
  const statusCode = call.status === 0 ? 'ERR' : String(call.status);
  const statusLabel = call.status === 0 ? 'Network error' : call.statusText || '';
  const statusTone = failed
    ? theme.tokens.colors.danger
    : call.status >= 300
      ? theme.tokens.colors.warning
      : theme.tokens.colors.success;

  const handleSelect = () => {
    dispatch(callSelected({ id: call.id, openDetail: !isSplitMode }));
  };

  const openContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuPosition({ left: e.clientX, top: e.clientY });
  };

  return (
    <Box
      {...ariaAttributes}
      style={style}
      onContextMenu={openContextMenu}
      sx={{
        display: 'flex',
        alignItems: 'stretch',
        borderBottom: `1px solid ${theme.tokens.colors.hairline}`,
        borderLeft: `3px solid ${failed ? theme.tokens.colors.danger : 'transparent'}`,
        bgcolor: selected ? theme.tokens.colors.selectedBg : theme.tokens.colors.canvas,
        borderRadius: `${theme.tokens.radii.none}px`,
        '&:hover': {
          bgcolor: selected ? theme.tokens.colors.selectedBg : theme.tokens.colors.hoverBg,
        },
        '&:hover .row-actions, &:focus-within .row-actions': {
          opacity: 1,
        },
      }}
    >
      <Box
        component="button"
        type="button"
        onClick={handleSelect}
        aria-current={selected ? 'true' : undefined}
        sx={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 0.75,
          px: 2.5,
          py: 1.5,
          border: 0,
          background: 'transparent',
          color: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
          fontFamily: 'inherit',
        }}
      >
        {/* Top line: Method, middle-truncated path, status code + text (+ error icon) */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Typography
            component="span"
            sx={{
              fontFamily: theme.tokens.fonts.mono,
              fontSize: 11,
              fontWeight: 500,
              fontVariantNumeric: 'tabular-nums',
              px: 1.25,
              py: 0.25,
              borderRadius: `${theme.tokens.radii.xs}px`,
              bgcolor: theme.tokens.colors.surface,
              color: theme.tokens.colors.ink,
              flexShrink: 0,
            }}
          >
            {call.method}
          </Typography>

          <Typography
            component="span"
            title={call.url}
            sx={{
              flex: 1,
              minWidth: 0,
              fontFamily: theme.tokens.fonts.mono,
              fontSize: 12,
              color: theme.tokens.colors.ink,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {middleTruncate(call.pathname, 44)}
          </Typography>

          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              flexShrink: 0,
              color: statusTone,
            }}
          >
            {failed && (
              <ErrorOutlineOutlinedIcon
                aria-label="Failed request"
                sx={{ fontSize: 14, color: theme.tokens.colors.danger }}
              />
            )}
            <Typography
              component="span"
              sx={{
                fontFamily: theme.tokens.fonts.mono,
                fontSize: 11,
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
                color: 'inherit',
              }}
            >
              {statusCode}
              {statusLabel ? ` ${statusLabel}` : ''}
            </Typography>
          </Box>
        </Box>

        {/* Bottom line: Muted host, duration, size, repeat badge */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
          <Typography
            component="span"
            noWrap
            sx={{
              flex: 1,
              minWidth: 0,
              fontSize: 11.5,
              color: theme.tokens.colors.inkMuted,
            }}
          >
            {call.host || 'unknown host'}
          </Typography>

          <Typography
            component="span"
            sx={{
              fontFamily: theme.tokens.fonts.mono,
              fontSize: 11,
              fontVariantNumeric: 'tabular-nums',
              color: theme.tokens.colors.inkMuted,
              flexShrink: 0,
            }}
          >
            {formatDuration(call.durationMs)} · {formatBytes(call.sizeBytes)}
          </Typography>

          {group.count > 1 && (
            <Typography
              component="span"
              aria-label={`${group.count} identical requests`}
              sx={{
                fontFamily: theme.tokens.fonts.mono,
                fontSize: 10.5,
                fontWeight: 500,
                px: 1,
                py: 0.125,
                borderRadius: `${theme.tokens.radii.xs}px`,
                bgcolor: theme.tokens.colors.surface,
                border: `1px solid ${theme.tokens.colors.hairline}`,
                color: theme.tokens.colors.inkMuted,
                flexShrink: 0,
              }}
            >
              ×{group.count}
            </Typography>
          )}
        </Box>
      </Box>

      {call.host && (
        <Box
          className="row-actions"
          sx={{
            display: 'flex',
            alignItems: 'center',
            pr: 1,
            opacity: menuPosition ? 1 : 0,
            transition: 'opacity 120ms ease',
          }}
        >
          <Tooltip title="Row actions">
            <IconButton
              size="small"
              aria-label={`Actions for ${call.host}`}
              onClick={openContextMenu}
              sx={{ color: theme.tokens.colors.inkMuted }}
            >
              <MoreVertIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <Menu
        open={menuPosition !== null}
        onClose={() => setMenuPosition(null)}
        anchorReference="anchorPosition"
        anchorPosition={menuPosition ?? undefined}
      >
        <MenuItem
          dense
          disabled={!call.host}
          onClick={() => {
            if (call.host) dispatch(domainHidden(call.host));
            setMenuPosition(null);
          }}
        >
          <ListItemIcon>
            <VisibilityOffOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Hide this domain" secondary={call.host || undefined} />
        </MenuItem>
      </Menu>
    </Box>
  );
});

export default RequestRow as (props: RowComponentProps<RequestRowData>) => ReactElement | null;
