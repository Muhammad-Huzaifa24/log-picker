import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Snackbar from '@mui/material/Snackbar';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { copyText } from '@/shared/clipboard';
import {
  formatMarkdownReport,
  formatRequest,
  formatRequestHtml,
  formatResponse,
  formatResponseHtml,
  formatSlackReport,
  formatSlackReportHtml,
  formatStatusCode,
  formatUrl,
  formatUrlHtml,
  urlOf,
} from '@/shared/format';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectSettings } from '@/store/settingsSlice';
import {
  activeTabSet,
  detailClosed,
  selectActiveTab,
  selectSelectedCall,
} from '../store';
import type { DetailTabId } from '../types';
import { isFailedStatus } from '../utils/formatMetrics';

interface DetailTabsProps {
  isSplitMode: boolean;
}

interface CopyActionButton {
  id: DetailTabId;
  label: string;
  isDefault?: boolean;
}

const COPY_BUTTONS: CopyActionButton[] = [
  { id: 'slack', label: 'Copy for Slack' },
  { id: 'markdown', label: 'Copy as Markdown', isDefault: true },
  { id: 'url', label: 'URL' },
  { id: 'request', label: 'Request' },
  { id: 'response', label: 'Response' },
];

export default function DetailTabs({ isSplitMode }: DetailTabsProps) {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const call = useAppSelector(selectSelectedCall);
  const activeTab = useAppSelector(selectActiveTab);
  const { includeHeaders, redact } = useAppSelector(selectSettings);
  const [toast, setToast] = useState<string | null>(null);

  const outputs = useMemo<Record<DetailTabId, string> | null>(() => {
    if (!call) return null;
    const opts = { includeHeaders, redact };
    return {
      slack: formatSlackReport(call, opts),
      markdown: formatMarkdownReport(call, opts),
      url: formatUrl(call, opts),
      request: formatRequest(call, opts),
      response: formatResponse(call, opts),
    };
  }, [call, includeHeaders, redact]);

  if (!call || !outputs) {
    return (
      <Box
        sx={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 4,
          bgcolor: theme.tokens.colors.canvas,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          Select a request from the list to inspect its details.
        </Typography>
      </Box>
    );
  }

  const effectiveTab: DetailTabId =
    (activeTab === 'request' && !outputs.request) ||
    (activeTab === 'response' && !outputs.response)
      ? 'markdown'
      : activeTab;

  const failed = isFailedStatus(call.status);
  const statusCode = formatStatusCode(call.status);

  const handleCopyClick = async (btn: CopyActionButton) => {
    const text = outputs[btn.id];
    if (!text) return;
    dispatch(activeTabSet(btn.id));
    const opts = { includeHeaders, redact };
    const html =
      btn.id === 'slack'
        ? formatSlackReportHtml(call, opts)
        : btn.id === 'url'
          ? formatUrlHtml(call, opts)
          : btn.id === 'request'
            ? formatRequestHtml(call, opts)
            : btn.id === 'response'
              ? formatResponseHtml(call, opts)
              : undefined;
    const ok = await copyText(text, html);
    setToast(
      ok
        ? `Copied! (${btn.label})`
        : 'Copy failed. Select text in the detail view and press Ctrl+C.',
    );
  };

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: theme.tokens.colors.canvas,
      }}
    >
      {/* Detail header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          px: 3,
          py: 1.5,
          bgcolor: theme.tokens.colors.surface,
          borderBottom: `1px solid ${theme.tokens.colors.hairline}`,
        }}
      >
        {!isSplitMode && (
          <Button
            size="small"
            color="inherit"
            startIcon={<ArrowBackIcon fontSize="small" />}
            onClick={() => dispatch(detailClosed())}
            sx={{ flexShrink: 0 }}
          >
            Back
          </Button>
        )}

        <Typography
          sx={{
            fontFamily: theme.tokens.fonts.mono,
            fontSize: 11,
            fontWeight: 600,
            px: 1.25,
            py: 0.25,
            borderRadius: `${theme.tokens.radii.xs}px`,
            bgcolor: theme.tokens.colors.canvas,
            border: `1px solid ${theme.tokens.colors.hairline}`,
            flexShrink: 0,
          }}
        >
          {call.method}
        </Typography>

        <Typography
          noWrap
          title={urlOf(call, { redact })}
          sx={{
            flex: 1,
            minWidth: 0,
            fontFamily: theme.tokens.fonts.mono,
            fontSize: 12,
            color: theme.tokens.colors.ink,
          }}
        >
          {call.pathname}
        </Typography>

        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.5,
            flexShrink: 0,
            color: failed ? theme.tokens.colors.danger : theme.tokens.colors.success,
          }}
        >
          {failed && <ErrorOutlineOutlinedIcon sx={{ fontSize: 14 }} />}
          <Typography
            sx={{
              fontFamily: theme.tokens.fonts.mono,
              fontSize: 11.5,
              fontWeight: 600,
              color: 'inherit',
            }}
          >
            {statusCode}
          </Typography>
        </Box>
      </Box>

      {/* Copy-on-click action buttons */}
      <Box
        role="group"
        aria-label="Copy actions"
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1,
          px: 3,
          py: 1.5,
          bgcolor: theme.tokens.colors.surface,
          borderBottom: `1px solid ${theme.tokens.colors.hairline}`,
        }}
      >
        {COPY_BUTTONS.map((btn) => {
          const disabled = !outputs[btn.id];
          const isSelected = effectiveTab === btn.id;
          return (
            <Button
              key={btn.id}
              size="small"
              variant={isSelected ? 'contained' : 'outlined'}
              color={isSelected ? 'primary' : 'inherit'}
              disabled={disabled}
              aria-pressed={isSelected}
              startIcon={<ContentCopyIcon sx={{ fontSize: 13 }} />}
              onClick={() => void handleCopyClick(btn)}
              sx={{
                borderColor: isSelected ? undefined : theme.tokens.colors.hairline,
                bgcolor: isSelected ? undefined : theme.tokens.colors.canvas,
              }}
            >
              <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
                <span>{btn.label}</span>
                {btn.isDefault && (
                  <Box
                    component="span"
                    sx={{
                      fontSize: 10,
                      fontWeight: 500,
                      px: 0.75,
                      py: 0.125,
                      borderRadius: `${theme.tokens.radii.xs}px`,
                      bgcolor: isSelected ? 'transparent' : theme.tokens.colors.selectedBg,
                      border: isSelected ? '1px solid currentColor' : 'none',
                      color: isSelected ? 'inherit' : theme.tokens.colors.accent,
                      lineHeight: 1.25,
                    }}
                  >
                    Default
                  </Box>
                )}
              </Box>
            </Button>
          );
        })}
      </Box>

      {/* Preview of the selected copy output */}
      <Box
        role="region"
        aria-label={`${COPY_BUTTONS.find((b) => b.id === effectiveTab)?.label ?? 'Report'} preview`}
        sx={{ flex: 1, minHeight: 0, overflow: 'auto', p: 3 }}
      >
        <Box
          component="pre"
          sx={{
            m: 0,
            fontFamily: theme.tokens.fonts.mono,
            fontSize: 12,
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
            color: theme.tokens.colors.ink,
          }}
        >
          {outputs[effectiveTab]}
        </Box>
      </Box>

      <Snackbar
        open={toast !== null}
        autoHideDuration={1800}
        onClose={() => setToast(null)}
        message={
          <Typography component="span" variant="body2" color="inherit">
            {toast}
          </Typography>
        }
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  );
}
