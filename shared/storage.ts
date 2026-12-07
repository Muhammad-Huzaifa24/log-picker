import { storage } from '#imports';
import { DEFAULT_SETTINGS, type Settings } from './types';

/** Persisted toggles. The panel is recreated per DevTools session, so we keep these in extension storage. */
export const settingsItem = storage.defineItem<Settings>('local:settings', {
  fallback: DEFAULT_SETTINGS,
});

export async function loadSettings(): Promise<Settings> {
  const saved = await settingsItem.getValue();
  return { ...DEFAULT_SETTINGS, ...saved };
}
