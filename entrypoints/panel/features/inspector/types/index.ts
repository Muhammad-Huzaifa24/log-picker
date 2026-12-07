export type { CapturedCall, HeaderMap, ReportFormat, Settings } from '@/shared/types';

export type StatusGroup = '2xx' | '3xx' | '4xx' | '5xx' | 'err';

export type DetailTabId = 'slack' | 'markdown' | 'url' | 'request' | 'response';

export type InspectorStatus = 'loading' | 'ready' | 'error';

export interface FilterState {
  query: string;
  methods: string[];
  statusGroups: StatusGroup[];
  failedOnly: boolean;
  thisSiteOnly: boolean;
  hiddenDomains: string[];
}

export interface GroupedCall {
  /** Representative (newest) call in the group. */
  call: import('@/shared/types').CapturedCall;
  /** Number of identical calls (same method, URL, status) in the filtered list. */
  count: number;
}

