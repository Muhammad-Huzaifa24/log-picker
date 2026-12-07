import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { DEFAULT_SETTINGS, type ReportFormat, type Settings } from '@/shared/types';

const settingsSlice = createSlice({
  name: 'settings',
  initialState: DEFAULT_SETTINGS,
  reducers: {
    /** Dispatched once with whatever was saved in extension storage. */
    settingsHydrated: (_state, action: PayloadAction<Settings>) => ({
      ...DEFAULT_SETTINGS,
      ...action.payload,
    }),
    includeHeadersSet(state, action: PayloadAction<boolean>) {
      state.includeHeaders = action.payload;
    },
    redactSet(state, action: PayloadAction<boolean>) {
      state.redact = action.payload;
    },
    apiOnlySet(state, action: PayloadAction<boolean>) {
      state.apiOnly = action.payload;
    },
    reportFormatSet(state, action: PayloadAction<ReportFormat>) {
      state.reportFormat = action.payload;
    },
  },
});

export const { settingsHydrated, includeHeadersSet, redactSet, apiOnlySet, reportFormatSet } =
  settingsSlice.actions;
export const settingsReducer = settingsSlice.reducer;
export const selectSettings = (state: { settings: Settings }) => state.settings;
