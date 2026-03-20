// tests/toasts.test.js
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import toastsReducer, { addToast, removeToast, showToast } from '../src/store/slices/toastsSlice.js';

describe('toastsSlice reducers', () => {
  it('addToast appends a toast to state', () => {
    const state = toastsReducer([], addToast({ id: 'a1', message: 'Hello', type: 'default' }));
    expect(state).toHaveLength(1);
    expect(state[0].message).toBe('Hello');
    expect(state[0].type).toBe('default');
  });

  it('addToast can accumulate multiple toasts', () => {
    let state = [];
    state = toastsReducer(state, addToast({ id: 'a1', message: 'First', type: 'default' }));
    state = toastsReducer(state, addToast({ id: 'a2', message: 'Second', type: 'success' }));
    expect(state).toHaveLength(2);
  });

  it('removeToast removes only the matching toast', () => {
    const initial = [
      { id: 'a1', message: 'First', type: 'default' },
      { id: 'a2', message: 'Second', type: 'success' },
    ];
    const state = toastsReducer(initial, removeToast('a1'));
    expect(state).toHaveLength(1);
    expect(state[0].id).toBe('a2');
  });

  it('removeToast is a no-op when id not found', () => {
    const initial = [{ id: 'a1', message: 'Hi', type: 'default' }];
    const state = toastsReducer(initial, removeToast('nonexistent'));
    expect(state).toHaveLength(1);
  });
});

describe('showToast thunk', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('dispatches addToast immediately', () => {
    const dispatch = vi.fn();
    showToast('Task saved', 'success')(dispatch);
    expect(dispatch).toHaveBeenCalledOnce();
    const [action] = dispatch.mock.calls[0];
    expect(action.payload.message).toBe('Task saved');
    expect(action.payload.type).toBe('success');
    expect(action.payload.id).toBeDefined();
  });

  it('dispatches removeToast after the duration', () => {
    const dispatch = vi.fn();
    showToast('Bye', 'default', 2000)(dispatch);
    expect(dispatch).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2000);
    expect(dispatch).toHaveBeenCalledTimes(2);
    const [removeAction] = dispatch.mock.calls[1];
    expect(removeAction.payload).toBeDefined(); // the id
  });

  it('defaults to "default" type', () => {
    const dispatch = vi.fn();
    showToast('Simple message')(dispatch);
    const [action] = dispatch.mock.calls[0];
    expect(action.payload.type).toBe('default');
  });
});
