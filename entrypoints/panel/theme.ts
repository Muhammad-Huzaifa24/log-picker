import { alpha, createTheme } from '@mui/material/styles';
import { browser } from '#imports';

export type ColorMode = 'light' | 'dark';

export interface InspectorTokens {
  colors: {
    canvas: string;
    surface: string;
    ink: string;
    inkMuted: string;
    accent: string;
    danger: string;
    success: string;
    warning: string;
    hairline: string;
    selectedBg: string;
    hoverBg: string;
  };
  fonts: {
    ui: string;
    mono: string;
  };
  radii: {
    none: number;
    xs: number;
    sm: number;
    md: number;
  };
  spacingUnit: number;
}

declare module '@mui/material/styles' {
  interface Theme {
    tokens: InspectorTokens;
  }
  interface ThemeOptions {
    tokens?: InspectorTokens;
  }
}

const FONT_UI = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const FONT_MONO =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';

export const PALETTE_HEX = {
  light: {
    canvas: '#FFFFFF',
    surface: '#F4F5F7',
    ink: '#17191C',
    inkMuted: '#5A616E',
    accent: '#1958C7',
    danger: '#C62828',
    success: '#1E7E34',
    warning: '#9A5B00',
  },
  dark: {
    canvas: '#1B1C1E',
    surface: '#24262A',
    ink: '#E8EAED',
    inkMuted: '#9CA3AF',
    accent: '#7CACF8',
    danger: '#F28B82',
    success: '#81C995',
    warning: '#FCD34D',
  },
} as const;

/** DevTools reports its active theme: 'dark' or 'default' (light). */
export function getDevtoolsMode(): ColorMode {
  try {
    return browser.devtools.panels.themeName === 'dark' ? 'dark' : 'light';
  } catch {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
}

export function createPanelTheme(mode: ColorMode) {
  const p = PALETTE_HEX[mode];
  const tokens: InspectorTokens = {
    colors: {
      ...p,
      hairline: alpha(p.ink, mode === 'dark' ? 0.12 : 0.1),
      selectedBg: alpha(p.accent, mode === 'dark' ? 0.16 : 0.1),
      hoverBg: alpha(p.ink, mode === 'dark' ? 0.05 : 0.04),
    },
    fonts: {
      ui: FONT_UI,
      mono: FONT_MONO,
    },
    radii: {
      none: 0,
      xs: 3,
      sm: 6,
      md: 8,
    },
    spacingUnit: 4,
  };

  return createTheme({
    tokens,
    spacing: tokens.spacingUnit,
    palette: {
      mode,
      primary: { main: p.accent },
      error: { main: p.danger },
      success: { main: p.success },
      warning: { main: p.warning },
      text: {
        primary: p.ink,
        secondary: p.inkMuted,
      },
      background: {
        default: p.canvas,
        paper: p.surface,
      },
      divider: tokens.colors.hairline,
    },
    shape: { borderRadius: tokens.radii.sm },
    typography: {
      fontFamily: FONT_UI,
      fontSize: 12,
      h6: { fontSize: 13, fontWeight: 600, lineHeight: 1.35 },
      body1: { fontSize: 12.5, fontWeight: 400, lineHeight: 1.45 },
      body2: { fontSize: 12, fontWeight: 400, lineHeight: 1.4 },
      subtitle2: { fontSize: 12, fontWeight: 500, lineHeight: 1.3 },
      caption: { fontSize: 11, fontWeight: 400, lineHeight: 1.3 },
      button: { textTransform: 'none', fontSize: 12, fontWeight: 500 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          '*, *::before, *::after': {
            boxSizing: 'border-box',
          },
          body: {
            backgroundColor: p.canvas,
            color: p.ink,
            margin: 0,
            overflow: 'hidden',
          },
          '*:focus-visible': {
            outline: `2px solid ${p.accent}`,
            outlineOffset: '1px',
          },
          '@media (prefers-reduced-motion: reduce)': {
            '*, *::before, *::after': {
              animationDuration: '0.01ms !important',
              animationIterationCount: '1 !important',
              transitionDuration: '0.01ms !important',
              scrollBehavior: 'auto !important',
            },
          },
        },
      },
      MuiButton: {
        defaultProps: { size: 'small', disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: tokens.radii.sm,
            minHeight: 28,
            padding: '4px 10px',
          },
        },
      },
      MuiIconButton: {
        defaultProps: { size: 'small' },
        styleOverrides: {
          root: {
            borderRadius: tokens.radii.sm,
          },
        },
      },
      MuiChip: {
        defaultProps: { size: 'small' },
        styleOverrides: {
          root: {
            borderRadius: tokens.radii.sm,
            height: 24,
            fontSize: 11.5,
            fontWeight: 500,
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: tokens.radii.md,
            border: `1px solid ${tokens.colors.hairline}`,
            boxShadow: 'none',
          },
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: {
            borderRadius: tokens.radii.md,
            border: `1px solid ${tokens.colors.hairline}`,
            boxShadow: 'none',
          },
        },
      },
      MuiSnackbarContent: {
        styleOverrides: {
          root: {
            borderRadius: tokens.radii.md,
            fontSize: 12,
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            minHeight: 34,
            minWidth: 0,
            padding: '6px 12px',
            fontSize: 12,
            fontWeight: 500,
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          root: {
            minHeight: 34,
          },
        },
      },
    },
  });
}
