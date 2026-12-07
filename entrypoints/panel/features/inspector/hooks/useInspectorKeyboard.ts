import { useEffect } from 'react';
import type { ListImperativeAPI } from 'react-window';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  callSelected,
  detailClosed,
  selectDetailOpen,
  selectSelectedId,
  selectVisibleIds,
} from '../store';

interface KeyboardOptions {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  listRef: React.RefObject<ListImperativeAPI | null>;
  isSplitMode: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function useInspectorKeyboard({
  searchInputRef,
  listRef,
  isSplitMode,
}: KeyboardOptions) {
  const dispatch = useAppDispatch();
  const visibleIds = useAppSelector(selectVisibleIds);
  const selectedId = useAppSelector(selectSelectedId);
  const detailOpen = useAppSelector(selectDetailOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const editing = isEditableTarget(e.target);

      if (e.key === '/' && !editing) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === 'Escape') {
        if (editing && e.target instanceof HTMLElement) {
          e.target.blur();
          return;
        }
        if (!isSplitMode && detailOpen) {
          e.preventDefault();
          dispatch(detailClosed());
        }
        return;
      }

      if (editing) return;
      if (visibleIds.length === 0) return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const currentIndex = selectedId ? visibleIds.indexOf(selectedId) : -1;
        const nextIndex =
          e.key === 'ArrowDown'
            ? currentIndex < visibleIds.length - 1
              ? currentIndex + 1
              : 0
            : currentIndex > 0
              ? currentIndex - 1
              : visibleIds.length - 1;

        const nextId = visibleIds[nextIndex];
        if (!nextId) return;
        dispatch(callSelected({ id: nextId }));
        listRef.current?.scrollToRow({ index: nextIndex, align: 'smart' });
        return;
      }

      if (e.key === 'Enter' && selectedId && !isSplitMode && !detailOpen) {
        e.preventDefault();
        dispatch(callSelected({ id: selectedId, openDetail: true }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailOpen, dispatch, isSplitMode, listRef, searchInputRef, selectedId, visibleIds]);
}

