import { useCallback, useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import { useTheme } from '@mui/material/styles';
import { useListRef } from 'react-window';
import { browser } from '#imports';
import { getInspectedHost, loadExistingCalls, startCapture } from '@/shared/capture';
import { loadSettings } from '@/shared/storage';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { settingsHydrated } from '@/store/settingsSlice';
import DetailTabs from './features/inspector/components/DetailTabs';
import RequestList from './features/inspector/components/RequestList';
import Toolbar from './features/inspector/components/Toolbar';
import { useInspectorKeyboard } from './features/inspector/hooks/useInspectorKeyboard';
import { usePanelLayout } from './features/inspector/hooks/usePanelLayout';
import {
  callAdded,
  callsLoaded,
  captureFailed,
  captureStarted,
  inspectedHostSet,
  selectDetailOpen,
  selectSelectedId,
} from './features/inspector/store';

export default function App() {
  const theme = useTheme();
  const dispatch = useAppDispatch();

  const detailOpen = useAppSelector(selectDetailOpen);
  const selectedId = useAppSelector(selectSelectedId);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const bodyContainerRef = useRef<HTMLDivElement | null>(null);
  const listRef = useListRef(null);

  const { isSplitMode, splitRatio, dragging, startResize, adjustSplitBy } =
    usePanelLayout(bodyContainerRef);

  useInspectorKeyboard({ searchInputRef, listRef, isSplitMode });

  const loadHistory = useCallback(async () => {
    dispatch(captureStarted());
    try {
      const [calls, host] = await Promise.all([loadExistingCalls(), getInspectedHost()]);
      dispatch(inspectedHostSet(host));
      dispatch(callsLoaded(calls));
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Could not read DevTools network history. Reopen DevTools and reload the page.';
      dispatch(captureFailed(message));
    }
  }, [dispatch]);

  useEffect(() => {
    let active = true;

    loadSettings()
      .then((saved) => active && dispatch(settingsHydrated(saved)))
      .catch((error) => console.error('[API Copy] Could not load settings', error));

    const stop = startCapture((call) => dispatch(callAdded(call)));
    void loadHistory();

    const onNavigated = () => {
      void getInspectedHost().then((host) => active && dispatch(inspectedHostSet(host)));
    };

    try {
      browser.devtools.network.onNavigated.addListener(onNavigated);
    } catch {
      // Ignore outside DevTools context.
    }

    return () => {
      active = false;
      stop();
      try {
        browser.devtools.network.onNavigated.removeListener(onNavigated);
      } catch {
        // Ignore outside DevTools context.
      }
    };
  }, [dispatch, loadHistory]);

  const showPushDetail = !isSplitMode && detailOpen && Boolean(selectedId);

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: theme.tokens.colors.canvas,
        color: theme.tokens.colors.ink,
        userSelect: dragging ? 'none' : 'auto',
      }}
    >
      {!showPushDetail && <Toolbar searchInputRef={searchInputRef} />}

      <Box
        ref={bodyContainerRef}
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {showPushDetail ? (
          <DetailTabs isSplitMode={false} />
        ) : (
          <>
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                height: isSplitMode ? `${Math.round(splitRatio * 100)}%` : '100%',
              }}
            >
              <RequestList
                listRef={listRef}
                isSplitMode={isSplitMode}
                onRetryCapture={loadHistory}
              />
            </Box>

            {isSplitMode && (
              <>
                <Box
                  role="separator"
                  tabIndex={0}
                  aria-orientation="horizontal"
                  aria-label="Resize request list and detail view"
                  onPointerDown={startResize}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      adjustSplitBy(-0.04);
                    } else if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      adjustSplitBy(0.04);
                    }
                  }}
                  sx={{
                    height: 6,
                    flexShrink: 0,
                    cursor: 'row-resize',
                    bgcolor: dragging ? theme.tokens.colors.accent : theme.tokens.colors.surface,
                    borderTop: `1px solid ${theme.tokens.colors.hairline}`,
                    borderBottom: `1px solid ${theme.tokens.colors.hairline}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    '&:hover': {
                      bgcolor: theme.tokens.colors.selectedBg,
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 28,
                      height: 2,
                      borderRadius: `${theme.tokens.radii.xs}px`,
                      bgcolor: theme.tokens.colors.inkMuted,
                      opacity: 0.5,
                    }}
                  />
                </Box>
                <DetailTabs isSplitMode />
              </>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
