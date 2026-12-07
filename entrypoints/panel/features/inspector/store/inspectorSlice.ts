import { createEntityAdapter, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  CapturedCall,
  DetailTabId,
  FilterState,
  InspectorStatus,
  StatusGroup,
} from '../types';

/** Response bodies can be large, so keep memory bounded. */
export const MAX_CALLS = 300;

const adapter = createEntityAdapter<CapturedCall>({
  sortComparer: (a, b) => b.startedAt.localeCompare(a.startedAt),
});

export interface InspectorState extends ReturnType<typeof adapter.getInitialState> {
  selectedId: string | null;
  /** Controls push-navigation detail view on compact panels. */
  detailOpen: boolean;
  activeTab: DetailTabId;
  status: InspectorStatus;
  errorMessage: string | null;
  inspectedHost: string | null;
  filters: FilterState;
}

const initialFilters: FilterState = {
  query: '',
  methods: [],
  statusGroups: [],
  failedOnly: false,
  thisSiteOnly: false,
  hiddenDomains: [],
};

const initialState: InspectorState = adapter.getInitialState({
  selectedId: null,
  detailOpen: false,
  activeTab: 'markdown',
  status: 'loading',
  errorMessage: null,
  inspectedHost: null,
  filters: initialFilters,
});

function trimOverflow(state: InspectorState) {
  if (state.ids.length > MAX_CALLS) {
    adapter.removeMany(state, state.ids.slice(MAX_CALLS));
  }
}

function toggleInArray<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

const inspectorSlice = createSlice({
  name: 'inspector',
  initialState,
  reducers: {
    captureStarted(state) {
      state.status = 'loading';
      state.errorMessage = null;
    },
    callsLoaded(state, action: PayloadAction<CapturedCall[]>) {
      adapter.upsertMany(state, action.payload);
      trimOverflow(state);
      state.status = 'ready';
      state.errorMessage = null;
    },
    captureFailed(state, action: PayloadAction<string>) {
      state.status = 'error';
      state.errorMessage = action.payload;
    },
    callAdded(state, action: PayloadAction<CapturedCall>) {
      adapter.upsertOne(state, action.payload);
      trimOverflow(state);
      if (state.status === 'loading') {
        state.status = 'ready';
      }
    },
    callSelected(state, action: PayloadAction<{ id: string | null; openDetail?: boolean }>) {
      state.selectedId = action.payload.id;
      if (action.payload.openDetail !== undefined) {
        state.detailOpen = action.payload.openDetail && action.payload.id !== null;
      } else if (action.payload.id === null) {
        state.detailOpen = false;
      }
    },
    detailClosed(state) {
      state.detailOpen = false;
    },
    activeTabSet(state, action: PayloadAction<DetailTabId>) {
      state.activeTab = action.payload;
    },
    callsCleared(state) {
      adapter.removeAll(state);
      state.selectedId = null;
      state.detailOpen = false;
    },
    inspectedHostSet(state, action: PayloadAction<string | null>) {
      state.inspectedHost = action.payload;
    },
    querySet(state, action: PayloadAction<string>) {
      state.filters.query = action.payload;
    },
    methodToggled(state, action: PayloadAction<string>) {
      state.filters.methods = toggleInArray(state.filters.methods, action.payload);
    },
    methodsCleared(state) {
      state.filters.methods = [];
    },
    statusGroupToggled(state, action: PayloadAction<StatusGroup>) {
      state.filters.statusGroups = toggleInArray(state.filters.statusGroups, action.payload);
    },
    statusGroupsCleared(state) {
      state.filters.statusGroups = [];
    },
    failedOnlySet(state, action: PayloadAction<boolean>) {
      state.filters.failedOnly = action.payload;
    },
    thisSiteOnlySet(state, action: PayloadAction<boolean>) {
      state.filters.thisSiteOnly = action.payload;
    },
    domainHidden(state, action: PayloadAction<string>) {
      const domain = action.payload.trim().toLowerCase();
      if (domain && !state.filters.hiddenDomains.includes(domain)) {
        state.filters.hiddenDomains.push(domain);
      }
    },
    domainRestored(state, action: PayloadAction<string>) {
      const domain = action.payload.trim().toLowerCase();
      state.filters.hiddenDomains = state.filters.hiddenDomains.filter((d) => d !== domain);
    },
    allDomainsRestored(state) {
      state.filters.hiddenDomains = [];
    },
    filtersReset(state) {
      state.filters = initialFilters;
    },
  },
});

export const {
  captureStarted,
  callsLoaded,
  captureFailed,
  callAdded,
  callSelected,
  detailClosed,
  activeTabSet,
  callsCleared,
  inspectedHostSet,
  querySet,
  methodToggled,
  methodsCleared,
  statusGroupToggled,
  statusGroupsCleared,
  failedOnlySet,
  thisSiteOnlySet,
  domainHidden,
  domainRestored,
  allDomainsRestored,
  filtersReset,
} = inspectorSlice.actions;

export const inspectorReducer = inspectorSlice.reducer;

export const inspectorEntitySelectors = adapter.getSelectors(
  (state: { inspector: InspectorState }) => state.inspector,
);

