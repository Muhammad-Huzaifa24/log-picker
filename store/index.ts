import { combineReducers, configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { settingsItem } from '@/shared/storage';
import { inspectorReducer } from '@/entrypoints/panel/features/inspector/store/inspectorSlice';
import {
  apiOnlySet,
  includeHeadersSet,
  redactSet,
  reportFormatSet,
  selectSettings,
  settingsReducer,
} from './settingsSlice';

const rootReducer = combineReducers({
  inspector: inspectorReducer,
  settings: settingsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

// Persist toggles whenever the user changes them (settingsHydrated never writes back).
const listener = createListenerMiddleware();
listener.startListening({
  matcher: isAnyOf(includeHeadersSet, redactSet, apiOnlySet, reportFormatSet),
  effect: async (_action, api) => {
    try {
      await settingsItem.setValue(selectSettings(api.getState() as RootState));
    } catch (error) {
      console.error('[API Copy] Could not save settings', error);
    }
  },
});

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefault) => getDefault().prepend(listener.middleware),
});

export type AppDispatch = typeof store.dispatch;
