import { createSelector } from '@reduxjs/toolkit';
import { selectSettings } from '@/store/settingsSlice';
import type { RootState } from '@/store';
import type { GroupedCall } from '../types';
import { isFailedStatus, statusGroupOf } from '../utils/formatMetrics';
import { inspectorEntitySelectors } from './inspectorSlice';

const BASE_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export const selectInspectorState = (state: RootState) => state.inspector;
export const selectFilters = (state: RootState) => state.inspector.filters;
export const selectSelectedId = (state: RootState) => state.inspector.selectedId;
export const selectDetailOpen = (state: RootState) => state.inspector.detailOpen;
export const selectActiveTab = (state: RootState) => state.inspector.activeTab;
export const selectInspectorStatus = (state: RootState) => state.inspector.status;
export const selectErrorMessage = (state: RootState) => state.inspector.errorMessage;
export const selectInspectedHost = (state: RootState) => state.inspector.inspectedHost;
export const selectHiddenDomains = (state: RootState) => state.inspector.filters.hiddenDomains;

export const selectAllCalls = inspectorEntitySelectors.selectAll;
export const selectTotalCallCount = inspectorEntitySelectors.selectTotal;

export const selectFilteredCalls = createSelector(
  [selectAllCalls, selectFilters, selectSettings, selectInspectedHost],
  (calls, filters, settings, inspectedHost) => {
    const needle = filters.query.trim().toLowerCase();
    const hiddenSet = new Set(filters.hiddenDomains);
    const methodSet = new Set(filters.methods);
    const statusSet = new Set(filters.statusGroups);

    return calls.filter((call) => {
      if (settings.apiOnly && !['xhr', 'fetch'].includes(call.resourceType)) {
        return false;
      }
      if (filters.failedOnly && !isFailedStatus(call.status)) {
        return false;
      }
      if (filters.thisSiteOnly && inspectedHost && call.host.toLowerCase() !== inspectedHost.toLowerCase()) {
        return false;
      }
      if (call.host && hiddenSet.has(call.host.toLowerCase())) {
        return false;
      }
      if (methodSet.size > 0 && !methodSet.has(call.method.toUpperCase())) {
        return false;
      }
      if (statusSet.size > 0) {
        const group = statusGroupOf(call.status);
        if (group === '1xx' || !statusSet.has(group)) return false;
      }
      if (needle) {
        const haystack = `${call.method} ${call.url} ${call.status} ${call.statusText}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });
  },
);

/**
 * Groups repeated identical calls (same method, URL, and status) into one row with a count badge,
 * keeping the newest call as the representative entry in newest-first order.
 */
export const selectGroupedCalls = createSelector([selectFilteredCalls], (calls): GroupedCall[] => {
  const groups = new Map<string, GroupedCall>();

  for (const call of calls) {
    const key = `${call.method.toUpperCase()}|${call.url}|${call.status}`;
    const existing = groups.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      groups.set(key, { call, count: 1 });
    }
  }

  return Array.from(groups.values());
});

export const selectVisibleIds = createSelector([selectGroupedCalls], (groups) =>
  groups.map((g) => g.call.id),
);

export const selectSelectedCall = createSelector(
  [
    (state: RootState) => state.inspector.entities,
    selectSelectedId,
  ],
  (entities, selectedId) => (selectedId ? entities[selectedId] : undefined),
);

export const selectHasActiveFilters = createSelector([selectFilters], (filters) => {
  return (
    filters.query.trim().length > 0 ||
    filters.methods.length > 0 ||
    filters.statusGroups.length > 0 ||
    filters.failedOnly ||
    filters.thisSiteOnly ||
    filters.hiddenDomains.length > 0
  );
});

export const selectAvailableMethods = createSelector([selectAllCalls], (calls) => {
  const set = new Set<string>(BASE_METHODS);
  for (const call of calls) {
    if (call.method) set.add(call.method.toUpperCase());
  }
  return Array.from(set);
});

