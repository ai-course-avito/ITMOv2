import { createTheme } from '@mui/material/styles';
import type { IssueType } from './types';

export const ISSUE_TYPE_STYLES: Record<
  IssueType,
  { label: string; bg: string; color: string }
> = {
  bug: { label: 'bug', bg: '#fef2f2', color: '#b91c1c' },
  feature: { label: 'feature', bg: '#ecfeff', color: '#0e7490' },
  task: { label: 'task', bg: '#eff6ff', color: '#1d4ed8' },
  'needs-triage': { label: 'needs-triage', bg: '#fffbeb', color: '#b45309' },
};

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1e40af',
      dark: '#1e3a8a',
      light: '#eff6ff',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#0e7490',
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
    text: {
      primary: '#0f172a',
      secondary: '#475569',
    },
    divider: '#e2e8f0',
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h1: { fontSize: '1.125rem', fontWeight: 700, lineHeight: 1.3 },
    h2: { fontSize: '1rem', fontWeight: 700, lineHeight: 1.4 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.5 },
    body2: { fontSize: '0.8125rem', lineHeight: 1.5 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  spacing: 8,
  shape: {
    borderRadius: 12,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#f8fafc',
          color: '#0f172a',
        },
        'button:focus-visible, a:focus-visible, input:focus-visible, textarea:focus-visible, [tabindex]:focus-visible':
          {
            outline: '3px solid #2563eb',
            outlineOffset: '2px',
          },
      },
    },
    MuiCard: {
      defaultProps: {
        variant: 'outlined',
      },
      styleOverrides: {
        root: {
          borderColor: '#e2e8f0',
          boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        fullWidth: true,
        size: 'small',
      },
    },
  },
});
