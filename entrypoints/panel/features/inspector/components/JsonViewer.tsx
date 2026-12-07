import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useTheme } from '@mui/material/styles';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SearchIcon from '@mui/icons-material/Search';
import { copyText } from '@/shared/clipboard';
import { formatJsonNode, getJsonType, jsonSubtreeMatches, tryParseJson } from '../utils/jsonTree';

interface JsonViewerProps {
  raw: string | null;
  emptyLabel: string;
}

interface JsonNodeProps {
  keyLabel: string | null;
  value: unknown;
  depth: number;
  path: string;
  searchNeedle: string;
  collapsedPaths: Set<string>;
  onToggleCollapse: (path: string) => void;
  copiedPath: string | null;
  onCopyNode: (path: string, value: unknown) => void;
  isLast: boolean;
}

function JsonNode({
  keyLabel,
  value,
  depth,
  path,
  searchNeedle,
  collapsedPaths,
  onToggleCollapse,
  copiedPath,
  onCopyNode,
  isLast,
}: JsonNodeProps) {
  const theme = useTheme();
  const type = getJsonType(value);
  const isBranch = type === 'object' || type === 'array';
  const isCollapsed = collapsedPaths.has(path) && !searchNeedle;

  if (searchNeedle && !jsonSubtreeMatches(keyLabel, value, searchNeedle)) {
    return null;
  }

  const entries: [string, unknown][] = isBranch
    ? Array.isArray(value)
      ? value.map((item, idx) => [String(idx), item])
      : Object.entries(value as Record<string, unknown>)
    : [];

  const openBracket = type === 'array' ? '[' : '{';
  const closeBracket = type === 'array' ? ']' : '}';
  const trailingComma = isLast ? '' : ',';
  const isCopied = copiedPath === path;

  const valueColor =
    type === 'string'
      ? theme.tokens.colors.success
      : type === 'number'
        ? theme.tokens.colors.accent
        : type === 'boolean'
          ? theme.tokens.colors.warning
          : theme.tokens.colors.inkMuted;

  const keyHighlight =
    searchNeedle && keyLabel && keyLabel.toLowerCase().includes(searchNeedle);
  const primitiveText =
    type === 'string' ? `"${String(value)}"` : value === null ? 'null' : String(value);
  const valueHighlight =
    !isBranch && searchNeedle && primitiveText.toLowerCase().includes(searchNeedle);

  return (
    <Box role="treeitem" aria-expanded={isBranch ? !isCollapsed : undefined}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 0.75,
          pl: `${depth * 14}px`,
          pr: 1,
          py: 0.25,
          borderRadius: `${theme.tokens.radii.xs}px`,
          '&:hover': { bgcolor: theme.tokens.colors.hoverBg },
          '&:hover .node-copy, &:focus-within .node-copy': { opacity: 1 },
        }}
      >
        {isBranch ? (
          <IconButton
            size="small"
            aria-label={isCollapsed ? `Expand ${keyLabel ?? 'node'}` : `Collapse ${keyLabel ?? 'node'}`}
            onClick={() => onToggleCollapse(path)}
            sx={{ p: 0.125, mt: 0.125, color: theme.tokens.colors.inkMuted }}
          >
            {isCollapsed ? (
              <ExpandMoreIcon sx={{ fontSize: 14, transform: 'rotate(-90deg)' }} />
            ) : (
              <ExpandMoreIcon sx={{ fontSize: 14 }} />
            )}
          </IconButton>
        ) : (
          <Box sx={{ width: 16, flexShrink: 0 }} />
        )}

        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            fontFamily: theme.tokens.fonts.mono,
            fontSize: 12,
            lineHeight: 1.5,
            whiteSpace: 'pre-wrap',
            overflowWrap: 'anywhere',
          }}
        >
          {keyLabel !== null && (
            <>
              <Box
                component="span"
                sx={{
                  color: theme.tokens.colors.ink,
                  fontWeight: 500,
                  bgcolor: keyHighlight ? theme.tokens.colors.selectedBg : 'transparent',
                  borderRadius: `${theme.tokens.radii.xs}px`,
                }}
              >
                {Array.isArray(value) || /^\d+$/.test(keyLabel) && path.endsWith(`[${keyLabel}]`)
                  ? keyLabel
                  : `"${keyLabel}"`}
              </Box>
              <Box component="span" sx={{ color: theme.tokens.colors.inkMuted }}>
                {': '}
              </Box>
            </>
          )}

          {isBranch ? (
            entries.length === 0 ? (
              <Box component="span" sx={{ color: theme.tokens.colors.inkMuted }}>
                {openBracket}
                {closeBracket}
                {trailingComma}
              </Box>
            ) : isCollapsed ? (
              <Box
                component="button"
                type="button"
                onClick={() => onToggleCollapse(path)}
                sx={{
                  border: 0,
                  p: 0,
                  background: 'transparent',
                  fontFamily: 'inherit',
                  fontSize: 'inherit',
                  color: theme.tokens.colors.inkMuted,
                  cursor: 'pointer',
                }}
              >
                {openBracket}… {entries.length} {entries.length === 1 ? 'item' : 'items'}
                {closeBracket}
                {trailingComma}
              </Box>
            ) : (
              <Box component="span" sx={{ color: theme.tokens.colors.inkMuted }}>
                {openBracket}
              </Box>
            )
          ) : (
            <Box
              component="span"
              sx={{
                color: valueColor,
                bgcolor: valueHighlight ? theme.tokens.colors.selectedBg : 'transparent',
                borderRadius: `${theme.tokens.radii.xs}px`,
              }}
            >
              {primitiveText}
              <Box component="span" sx={{ color: theme.tokens.colors.inkMuted }}>
                {trailingComma}
              </Box>
            </Box>
          )}
        </Box>

        <Tooltip title={isCopied ? 'Copied' : 'Copy value'}>
          <IconButton
            size="small"
            className="node-copy"
            aria-label={`Copy ${keyLabel ?? 'root'} value`}
            onClick={() => onCopyNode(path, value)}
            sx={{
              opacity: isCopied ? 1 : 0,
              p: 0.25,
              borderRadius: `${theme.tokens.radii.sm}px`,
              color: isCopied ? theme.tokens.colors.success : theme.tokens.colors.inkMuted,
            }}
          >
            {isCopied ? <CheckIcon sx={{ fontSize: 13 }} /> : <ContentCopyIcon sx={{ fontSize: 13 }} />}
          </IconButton>
        </Tooltip>
      </Box>

      {isBranch && !isCollapsed && entries.length > 0 && (
        <Box role="group">
          {entries.map(([childKey, childVal], idx) => {
            const childPath = Array.isArray(value) ? `${path}[${childKey}]` : `${path}.${childKey}`;
            return (
              <JsonNode
                key={childPath}
                keyLabel={childKey}
                value={childVal}
                depth={depth + 1}
                path={childPath}
                searchNeedle={searchNeedle}
                collapsedPaths={collapsedPaths}
                onToggleCollapse={onToggleCollapse}
                copiedPath={copiedPath}
                onCopyNode={onCopyNode}
                isLast={idx === entries.length - 1}
              />
            );
          })}
          <Box
            sx={{
              pl: `${depth * 14 + 22}px`,
              fontFamily: theme.tokens.fonts.mono,
              fontSize: 12,
              lineHeight: 1.5,
              color: theme.tokens.colors.inkMuted,
            }}
          >
            {closeBracket}
            {trailingComma}
          </Box>
        </Box>
      )}
    </Box>
  );
}

function collectBranchPaths(value: unknown, path: string, acc: string[]) {
  if (!value || typeof value !== 'object') return;
  acc.push(path);
  if (Array.isArray(value)) {
    value.forEach((item, idx) => collectBranchPaths(item, `${path}[${idx}]`, acc));
  } else {
    Object.entries(value).forEach(([k, v]) => collectBranchPaths(v, `${path}.${k}`, acc));
  }
}

export default function JsonViewer({ raw, emptyLabel }: JsonViewerProps) {
  const theme = useTheme();
  const [search, setSearch] = useState('');
  const [collapsedPaths, setCollapsedPaths] = useState<Set<string>>(() => new Set());
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const parsed = useMemo(() => tryParseJson(raw), [raw]);
  const needle = search.trim().toLowerCase();

  const toggleCollapse = (path: string) => {
    setCollapsedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleCopyNode = async (path: string, value: unknown) => {
    const ok = await copyText(formatJsonNode(value));
    if (ok) {
      setCopiedPath(path);
      window.setTimeout(() => setCopiedPath((cur) => (cur === path ? null : cur)), 1400);
    }
  };

  const handleCollapseAll = () => {
    if (!parsed.ok) return;
    const all: string[] = [];
    collectBranchPaths(parsed.data, '$', all);
    // Keep root '$' open so children summary is visible
    setCollapsedPaths(new Set(all.filter((p) => p !== '$')));
  };

  if (!raw) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="body2" color="text.secondary">
          {emptyLabel}
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      {/* In-body search & expand/collapse bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 3,
          py: 1.5,
          borderBottom: `1px solid ${theme.tokens.colors.hairline}`,
          bgcolor: theme.tokens.colors.surface,
        }}
      >
        <TextField
          size="small"
          fullWidth
          placeholder="Search in body"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            htmlInput: { 'aria-label': 'Search in body' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 15, color: theme.tokens.colors.inkMuted }} />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton size="small" aria-label="Clear body search" onClick={() => setSearch('')}>
                    <CloseIcon sx={{ fontSize: 13 }} />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
              sx: {
                height: 26,
                fontSize: 12,
                bgcolor: theme.tokens.colors.canvas,
              },
            },
          }}
        />

        {parsed.ok && (
          <>
            <Tooltip title="Expand all nodes">
              <Button
                size="small"
                color="inherit"
                startIcon={<ExpandMoreIcon sx={{ fontSize: 14 }} />}
                onClick={() => setCollapsedPaths(new Set())}
                sx={{ flexShrink: 0, color: theme.tokens.colors.inkMuted }}
              >
                Expand
              </Button>
            </Tooltip>
            <Tooltip title="Collapse nested nodes">
              <Button
                size="small"
                color="inherit"
                startIcon={<ExpandLessIcon sx={{ fontSize: 14 }} />}
                onClick={handleCollapseAll}
                sx={{ flexShrink: 0, color: theme.tokens.colors.inkMuted }}
              >
                Collapse
              </Button>
            </Tooltip>
          </>
        )}
      </Box>

      {/* Body content — never shows raw markdown fences */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 2,
          bgcolor: theme.tokens.colors.canvas,
        }}
      >
        {parsed.ok ? (
          <Box role="tree" aria-label="JSON body">
            <JsonNode
              keyLabel={null}
              value={parsed.data}
              depth={0}
              path="$"
              searchNeedle={needle}
              collapsedPaths={collapsedPaths}
              onToggleCollapse={toggleCollapse}
              copiedPath={copiedPath}
              onCopyNode={handleCopyNode}
              isLast
            />
          </Box>
        ) : (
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
            {raw}
          </Box>
        )}
      </Box>
    </Box>
  );
}

