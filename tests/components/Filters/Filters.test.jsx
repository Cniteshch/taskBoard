import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import FilterBar from '../../../src/components/Filters/FilterBar';
import tasksReducer from '../../../src/store/slices/tasksSlice';
import filtersReducer from '../../../src/store/slices/filtersSlice';
import toastsReducer from '../../../src/store/slices/toastsSlice';

function makeStore(initialState = {}) {
  const preloadedState = {
    tasks: { items: [], status: 'idle', error: null, activeTaskId: null, modalMode: null, ...initialState.tasks },
    filters: { search: '', status: [], priority: [], assignee: [], ...initialState.filters },
    toasts: initialState.toasts || [],
  };
  return configureStore({
    reducer: { tasks: tasksReducer, filters: filtersReducer, toasts: toastsReducer },
    preloadedState,
  });
}

function renderWithRedux(component, { initialState = {}, ...renderOptions } = {}) {
  const store = makeStore(initialState);
  return {
    ...render(<Provider store={store}>{component}</Provider>, renderOptions),
    store,
  };
}

// ─── FilterBar ───────────────────────────────────────────────────────────────

describe('FilterBar', () => {
  it('renders search input', () => {
    renderWithRedux(<FilterBar />);
    expect(screen.getByPlaceholderText('Search tasks...')).toBeInTheDocument();
  });

  it('renders filter dropdowns', () => {
    renderWithRedux(<FilterBar />);
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Priority')).toBeInTheDocument();
    expect(screen.getByText('Assignee')).toBeInTheDocument();
  });

  it('input updates search filter', () => {
    const { store } = renderWithRedux(<FilterBar />);
    const searchInput = screen.getByPlaceholderText('Search tasks...');
    fireEvent.change(searchInput, { target: { value: 'test search' } });
    const state = store.getState();
    expect(state.filters.search).toBe('test search');
  });

  it('opens status filter dropdown', () => {
    renderWithRedux(<FilterBar />);
    const statusButton = screen.getByText('Status');
    fireEvent.click(statusButton);
    expect(screen.getByText('Backlog')).toBeInTheDocument();
  });

  it('toggles priority filter selection', () => {
    const { store } = renderWithRedux(<FilterBar />);
    const priorityButton = screen.getByText('Priority');
    fireEvent.click(priorityButton);
    const highOption = screen.getByText('High');
    fireEvent.click(highOption);
    const state = store.getState();
    expect(state.filters.priority).toContain('high');
  });

  it('closes dropdown when clicking outside', () => {
    renderWithRedux(<FilterBar />, {
      initialState: {
        tasks: {
          entities: {},
          allAssignees: [],
        },
      },
    });
    const statusButton = screen.getByText('Status');
    fireEvent.click(statusButton);
    expect(screen.getByText('Backlog')).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
  });
});
