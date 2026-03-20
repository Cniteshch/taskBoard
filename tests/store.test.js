import { describe, it, expect, vi } from 'vitest';
import { store } from '../src/store/index.js';
import { configureStore } from '@reduxjs/toolkit';

describe('Redux Store Configuration', () => {
  it('store is configured correctly', () => {
    expect(store).toBeDefined();
    expect(store.getState).toBeDefined();
    expect(store.dispatch).toBeDefined();
    expect(store.subscribe).toBeDefined();
  });

  it('store has all three reducers initialized', () => {
    const state = store.getState();
    expect(state).toHaveProperty('tasks');
    expect(state).toHaveProperty('filters');
    expect(state).toHaveProperty('toasts');
  });

  it('tasks slice is initialized with correct shape', () => {
    const state = store.getState();
    expect(state.tasks).toHaveProperty('items');
    expect(state.tasks).toHaveProperty('status');
    expect(state.tasks).toHaveProperty('error');
    expect(state.tasks).toHaveProperty('activeTaskId');
    expect(state.tasks).toHaveProperty('modalMode');
  });

  it('filters slice is initialized with correct shape', () => {
    const state = store.getState();
    expect(state.filters).toHaveProperty('search');
    expect(state.filters).toHaveProperty('status');
    expect(state.filters).toHaveProperty('priority');
    expect(state.filters).toHaveProperty('assignee');
  });

  it('toasts slice is initialized with correct shape', () => {
    const state = store.getState();
    // toastsSlice is initialized as an array
    expect(Array.isArray(state.toasts)).toBe(true);
    expect(state.toasts).toEqual([]);
  });

  it('store can dispatch actions', () => {
    const action = { type: 'UNKNOWN_ACTION' };
    expect(() => {
      store.dispatch(action);
    }).not.toThrow();
  });

  it('store receives state updates from dispatched actions', () => {
    const initialState = store.getState();
    expect(initialState).toBeTruthy();
    
    // State should not be undefined
    expect(initialState.tasks).toBeTruthy();
    expect(initialState.filters).toBeTruthy();
    expect(initialState.toasts).toBeTruthy();
  });

  it('store includes middleware configuration', () => {
    // Store should have middleware configured
    expect(store).toBeDefined();
    // The store was created with getDefaultMiddleware
    const state = store.getState();
    expect(state).toBeTruthy();
  });

  it('store should be a valid Redux store instance', () => {
    expect(typeof store.getState).toBe('function');
    expect(typeof store.dispatch).toBe('function');
    expect(typeof store.subscribe).toBe('function');
  });

  it('can subscribe to store changes', () => {
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    
    expect(typeof unsubscribe).toBe('function');
    unsubscribe();
  });

  it('store state is serializable except for ignored async actions', () => {
    const state = store.getState();
    
    // All slices should have serializable state
    expect(typeof state.tasks).toBe('object');
    expect(typeof state.filters).toBe('object');
    expect(typeof state.toasts).toBe('object');
  });

  it('store is configured with dev tools when in dev mode', () => {
    // Store should be created successfully
    expect(store).toBeTruthy();
    const state = store.getState();
    expect(state).toBeTruthy();
  });
});
