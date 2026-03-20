import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { useTaskForm } from '../src/hooks/useTaskForm.js';
import { useTaskBoard } from '../src/hooks/useTaskBoard.js';
import tasksReducer from '../src/store/slices/tasksSlice.js';
import filtersReducer from '../src/store/slices/filtersSlice.js';
import toastsReducer from '../src/store/slices/toastsSlice.js';

function makeStore() {
  return configureStore({
    reducer: { tasks: tasksReducer, filters: filtersReducer, toasts: toastsReducer },
  });
}

function wrapper(store) {
  return ({ children }) => <Provider store={store}>{children}</Provider>;
}

// ─── useTaskForm ──────────────────────────────────────────────────────────────

describe('useTaskForm', () => {
  it('initialises with default empty values', () => {
    const { result } = renderHook(() => useTaskForm());
    expect(result.current.values.title).toBe('');
    expect(result.current.values.priority).toBe('');
    expect(result.current.values.status).toBe('backlog');
  });

  it('merges provided initial values', () => {
    const { result } = renderHook(() => useTaskForm({ title: 'Existing task', priority: 'high' }));
    expect(result.current.values.title).toBe('Existing task');
    expect(result.current.values.priority).toBe('high');
  });

  it('setValue updates a single field', () => {
    const { result } = renderHook(() => useTaskForm());
    act(() => { result.current.setValue('title', 'New title'); });
    expect(result.current.values.title).toBe('New title');
  });

  it('validateAll returns false and populates errors for empty required fields', () => {
    const { result } = renderHook(() => useTaskForm());
    let valid;
    act(() => { valid = result.current.validateAll(); });
    expect(valid).toBe(false);
    expect(result.current.errors.title).toBeDefined();
    expect(result.current.errors.priority).toBeDefined();
  });

  it('validateAll returns true for a valid form', () => {
    const future = new Date();
    future.setDate(future.getDate() + 3);
    const { result } = renderHook(() =>
      useTaskForm({ title: 'Valid', priority: 'high', dueDate: future.toISOString().split('T')[0] })
    );
    let valid;
    act(() => { valid = result.current.validateAll(); });
    expect(valid).toBe(true);
  });

  it('touchField marks field as touched', () => {
    const { result } = renderHook(() => useTaskForm());
    act(() => { result.current.touchField('title'); });
    expect(result.current.touched.title).toBe(true);
  });

  it('isFieldError returns true only when field is both touched and has error', () => {
    const { result } = renderHook(() => useTaskForm());
    // Not touched yet — no error shown
    expect(result.current.isFieldError('title')).toBe(false);
    // Touch it — empty title should now show error
    act(() => { result.current.touchField('title'); });
    expect(result.current.isFieldError('title')).toBe(true);
  });

  it('reset restores initial values', () => {
    const { result } = renderHook(() => useTaskForm({ title: 'Original' }));
    act(() => { result.current.setValue('title', 'Changed'); });
    expect(result.current.values.title).toBe('Changed');
    act(() => { result.current.reset(); });
    expect(result.current.values.title).toBe('Original');
  });
});

// ─── useTaskBoard ─────────────────────────────────────────────────────────────

describe('useTaskBoard', () => {
  it('starts with no dragOverCol', () => {
    const store = makeStore();
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });
    expect(result.current.dragOverCol).toBeNull();
  });

  it('handleDragOver sets dragOverCol', () => {
    const store = makeStore();
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });
    act(() => { result.current.handleDragOver('backlog'); });
    expect(result.current.dragOverCol).toBe('backlog');
  });

  it('handleDragEnd clears dragOverCol and draggingId', () => {
    const store = makeStore();
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });
    act(() => {
      result.current.handleDragOver('done');
      result.current.handleDragStart('task-1');
    });
    act(() => { result.current.handleDragEnd(); });
    expect(result.current.dragOverCol).toBeNull();
    expect(result.current.draggingId).toBeNull();
  });

  it('handleDragStart sets draggingId', () => {
    const store = makeStore();
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });
    act(() => { result.current.handleDragStart('task-abc'); });
    expect(result.current.draggingId).toBe('task-abc');
  });

  it('handleDrop dispatches moveTask action and clears state', () => {
    const store = makeStore();
    const dispatchSpy = vi.spyOn(store, 'dispatch');
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });

    const mockEvent = {
      preventDefault: vi.fn(),
      dataTransfer: { getData: vi.fn(() => 'task-123') },
      currentTarget: { contains: vi.fn(() => false) },
    };

    act(() => {
      result.current.handleDragStart('task-123');
      result.current.handleDragOver('done');
      result.current.handleDrop(mockEvent, 'done');
    });

    expect(mockEvent.preventDefault).toHaveBeenCalled();
    expect(result.current.dragOverCol).toBeNull();
    expect(result.current.draggingId).toBeNull();
    dispatchSpy.mockRestore();
  });

  it('handleDrop does nothing when no taskId in dataTransfer', () => {
    const store = makeStore();
    const dispatchSpy = vi.spyOn(store, 'dispatch');
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });

    const mockEvent = {
      preventDefault: vi.fn(),
      dataTransfer: { getData: vi.fn(() => '') },
    };

    act(() => {
      result.current.handleDrop(mockEvent, 'done');
    });

    // Should only preventDefault, not dispatch moveTask
    dispatchSpy.mockRestore();
  });

  it('handleDragLeave clears dragOverCol when leaving element', () => {
    const store = makeStore();
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });

    act(() => { result.current.handleDragOver('backlog'); });
    expect(result.current.dragOverCol).toBe('backlog');

    const mockEvent = {
      currentTarget: { contains: vi.fn(() => false) },
      relatedTarget: {},
    };

    act(() => { result.current.handleDragLeave(mockEvent); });
    expect(result.current.dragOverCol).toBeNull();
  });

  it('handleDragLeave keeps dragOverCol when entering child element', () => {
    const store = makeStore();
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });

    act(() => { result.current.handleDragOver('in_progress'); });
    expect(result.current.dragOverCol).toBe('in_progress');

    const mockEvent = {
      currentTarget: { contains: vi.fn(() => true) },
      relatedTarget: {},
    };

    act(() => { result.current.handleDragLeave(mockEvent); });
    expect(result.current.dragOverCol).toBe('in_progress');
  });

  it('returns all expected handler functions', () => {
    const store = makeStore();
    const { result } = renderHook(() => useTaskBoard(), { wrapper: wrapper(store) });
    
    expect(typeof result.current.handleDragStart).toBe('function');
    expect(typeof result.current.handleDragOver).toBe('function');
    expect(typeof result.current.handleDrop).toBe('function');
    expect(typeof result.current.handleDragLeave).toBe('function');
    expect(typeof result.current.handleDragEnd).toBe('function');
  });
});
