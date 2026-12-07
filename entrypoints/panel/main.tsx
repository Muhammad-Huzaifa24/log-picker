import { StrictMode, useEffect, useMemo, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { browser } from '#imports';
import { store } from '@/store';
import App from './App';
import { createPanelTheme, getDevtoolsMode } from './theme';

function Root() {
  const [mode, setMode] = useState(getDevtoolsMode);
  const theme = useMemo(() => createPanelTheme(mode), [mode]);

  // Follow DevTools when the user switches between light and dark.
  useEffect(() => {
    try {
      browser.devtools.panels.setThemeChangeHandler((name) =>
        setMode(name === 'dark' ? 'dark' : 'light'),
      );
    } catch {
      // Not supported in this browser: keep the initial theme.
    }
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <Root />
    </Provider>
  </StrictMode>,
);
